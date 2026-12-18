/**
 * Genera icon.ico y marca PanaderiaLela.exe (sin nombre "Electron").
 * Idempotente: solo reescribe si falta el exe o cambia el icono/versión.
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const PRODUCT = 'Panadería Lela'
const EXE_NAME = 'PanaderiaLela.exe'
const VERSION = '1.0.0'

const pngPath = path.join(ROOT, 'desktop', 'icon.png')
const icoPath = path.join(ROOT, 'desktop', 'icon.ico')
const stampPath = path.join(ROOT, 'desktop', '.brand-stamp')
const electronDist = path.join(ROOT, 'node_modules', 'electron', 'dist')
const electronExe = path.join(electronDist, 'electron.exe')
const brandedExe = path.join(electronDist, EXE_NAME)

function hashFile(p) {
  return createHash('sha1').update(fs.readFileSync(p)).digest('hex')
}

async function ensureIco() {
  if (fs.existsSync(icoPath) && fs.existsSync(pngPath)) {
    const stamp = fs.existsSync(stampPath) ? fs.readFileSync(stampPath, 'utf8') : ''
    if (stamp.includes(`png:${hashFile(pngPath)}`) && stamp.includes('ico:ok')) return
  }
  const pngToIco = (await import('png-to-ico')).default
  const buf = await pngToIco(pngPath)
  fs.writeFileSync(icoPath, buf)
}

async function brandExe() {
  if (!fs.existsSync(electronExe)) {
    throw new Error('Falta node_modules/electron/dist/electron.exe (npm install)')
  }

  const pngHash = hashFile(pngPath)
  const stampPrev = fs.existsSync(stampPath)
    ? fs.readFileSync(stampPath, 'utf8')
    : ''
  if (
    fs.existsSync(brandedExe) &&
    stampPrev.includes(`png:${pngHash}`) &&
    stampPrev.includes('branded:ok')
  ) {
    console.log(`Ya marcado: ${brandedExe}`)
    return false
  }

  const tmp = path.join(electronDist, `PanaderiaLela.branding-${process.pid}.exe`)
  try {
    fs.copyFileSync(electronExe, tmp)
    const { rcedit } = await import('rcedit')
    await rcedit(tmp, {
      icon: icoPath,
      'file-version': VERSION,
      'product-version': VERSION,
      'version-string': {
        CompanyName: PRODUCT,
        FileDescription: PRODUCT,
        ProductName: PRODUCT,
        InternalName: 'PanaderiaLela',
        OriginalFilename: EXE_NAME,
        LegalCopyright: `© ${new Date().getFullYear()} ${PRODUCT}`,
      },
    })
    try {
      fs.copyFileSync(tmp, brandedExe)
    } catch (err) {
      if (err && err.code === 'EBUSY' && fs.existsSync(brandedExe)) {
        console.warn(
          'PanaderiaLela.exe en uso; se mantiene la copia actual (cierra la app y vuelve a marcar).',
        )
        return false
      }
      throw err
    }
  } finally {
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
    } catch (_) {}
  }
  return true
}

await ensureIco()
const brandedNow = await brandExe()

const stamp = [
  `png:${hashFile(pngPath)}`,
  'ico:ok',
  `exe:${EXE_NAME}`,
  brandedNow ? 'branded:ok' : fs.existsSync(brandedExe) ? 'branded:ok' : 'branded:pending',
  `at:${new Date().toISOString()}`,
].join('\n')
fs.writeFileSync(stampPath, stamp)

console.log(`Listo: ${brandedExe}`)
console.log(`Icono: ${icoPath}`)
