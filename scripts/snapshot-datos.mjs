/**
 * Foto consistente de la BD viva (AppData) hacia data/satelite/.
 * Usa backup API: no copiar el .sqlite a mano con WAL activo.
 * No toca la BD de caja.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DB_NAME = 'panaderia-lela.sqlite'
const OUT_DIR = path.join(ROOT, 'data', 'satelite')
const OUT_DB = path.join(OUT_DIR, DB_NAME)
const OUT_META = path.join(OUT_DIR, 'meta.json')

function resolveLiveDb() {
  if (process.env.LELA_DATA_DIR) {
    return path.join(process.env.LELA_DATA_DIR, DB_NAME)
  }
  const appdata = path.join(
    process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
    'PanaderiaLela',
    'data',
    DB_NAME,
  )
  if (fs.existsSync(appdata)) return appdata
  const legacy = path.join(ROOT, 'data', DB_NAME)
  if (fs.existsSync(legacy)) return legacy
  return appdata
}

function countSafe(db, sql) {
  try {
    const row = db.prepare(sql).get()
    return Number(row?.n) || 0
  } catch {
    return 0
  }
}

const live = resolveLiveDb()
if (!fs.existsSync(live)) {
  console.error('No hay BD viva en', live)
  process.exit(2)
}

fs.mkdirSync(OUT_DIR, { recursive: true })
const tmp = path.join(OUT_DIR, `snapshot-${process.pid}.sqlite`)
if (fs.existsSync(tmp)) fs.unlinkSync(tmp)

const src = new Database(live, { readonly: true, fileMustExist: true })
try {
  await src.backup(tmp)
} finally {
  src.close()
}

if (fs.existsSync(OUT_DB)) fs.unlinkSync(OUT_DB)
fs.renameSync(tmp, OUT_DB)

const snap = new Database(OUT_DB, { readonly: true, fileMustExist: true })
const meta = {
  exportedAt: new Date().toISOString(),
  host: os.hostname(),
  source: live,
  bytes: fs.statSync(OUT_DB).size,
  productsActive: countSafe(snap, `SELECT COUNT(*) AS n FROM products WHERE active = 1`),
  sales: countSafe(snap, `SELECT COUNT(*) AS n FROM sales`),
  shifts: countSafe(snap, `SELECT COUNT(*) AS n FROM shifts`),
}
snap.close()
fs.writeFileSync(OUT_META, JSON.stringify(meta, null, 2) + '\n')

console.log('Snapshot OK')
console.log('  origen:', live)
console.log('  destino:', OUT_DB)
console.log('  ventas:', meta.sales, ' productos:', meta.productsActive)
