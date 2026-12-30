/**
 * Shell de escritorio — misma app en http://127.0.0.1:3000/
 * Marca propia: Panadería Lela (no “Electron”).
 */
const { app, BrowserWindow, Menu, shell, dialog } = require('electron')
const path = require('path')
const fs = require('fs')
const http = require('http')
const { spawn } = require('child_process')

const ROOT = path.join(__dirname, '..')
const PORT = Number(process.env.PORT || 3000)
const ANALYSIS_MARK = path.join(
  process.env.LOCALAPPDATA || '',
  'PanaderiaLela',
  'solo-ventana.txt',
)
const APP_URL = `http://127.0.0.1:${PORT}/`
const ICON = path.join(
  __dirname,
  fs.existsSync(path.join(__dirname, 'icon.ico')) ? 'icon.ico' : 'icon.png',
)
const APP_ID = 'com.panaderialela.desktop'
const PRODUCT = 'Panadería Lela'

app.setName(PRODUCT)
try {
  process.title = PRODUCT
} catch (_) {}

let mainWindow = null
let serverChild = null
let startedServer = false

function pingServer() {
  return new Promise((resolve) => {
    const req = http.get(APP_URL, (res) => {
      res.resume()
      resolve(res.statusCode && res.statusCode < 500)
    })
    req.on('error', () => resolve(false))
    req.setTimeout(1500, () => {
      try {
        req.destroy()
      } catch (_) {}
      resolve(false)
    })
  })
}

async function waitForServer(ms) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    if (await pingServer()) return true
    await new Promise((r) => setTimeout(r, 400))
  }
  return false
}

function cleanEnv() {
  const env = { ...process.env, PORT: String(PORT), HOST: '0.0.0.0' }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.ELECTRON_NO_ATTACH_CONSOLE
  delete env.ELECTRON_NO_ASAR
  return env
}

function resolveNodeBin() {
  const portable = path.join(ROOT, 'runtime', 'node.exe')
  try {
    if (require('fs').existsSync(portable)) return portable
  } catch (_) {}
  if (process.env.npm_node_execpath) return process.env.npm_node_execpath
  return process.platform === 'win32' ? 'node.exe' : 'node'
}

function startServerIfNeeded() {
  return pingServer().then((up) => {
    if (up) {
      startedServer = false
      return true
    }
    /* Node del sistema + tsx — evita spawn EINVAL de npm.cmd bajo Electron/Win */
    const nodeBin = resolveNodeBin()
    const tsxCli = path.join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs')
    const entry = path.join(ROOT, 'server', 'src', 'index.ts')
    serverChild = spawn(nodeBin, [tsxCli, entry], {
      cwd: ROOT,
      env: cleanEnv(),
      stdio: 'ignore',
      windowsHide: true,
      shell: false,
    })
    startedServer = true
    serverChild.on('error', (err) => {
      console.error('No se pudo arrancar el servidor:', err.message)
    })
    serverChild.on('exit', () => {
      serverChild = null
    })
    return waitForServer(45000)
  })
}

function createWindow() {
  if (!mainWindow) {
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 860,
      minWidth: 900,
      minHeight: 640,
      title: PRODUCT,
      icon: ICON,
      autoHideMenuBar: true,
      backgroundColor: '#F7F1E8',
      show: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      },
    })

    mainWindow.setMenuBarVisibility(false)
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      shell.openExternal(url)
      return { action: 'deny' }
    })

    mainWindow.on('closed', () => {
      mainWindow = null
    })
  }

  mainWindow.setTitle(PRODUCT)
  mainWindow.show()
  return mainWindow.loadURL(APP_URL)
}

function showSplash() {
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
    return
  }
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 640,
    title: PRODUCT,
    icon: ICON,
    autoHideMenuBar: true,
    backgroundColor: '#F7F1E8',
    show: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  })
  mainWindow.setMenuBarVisibility(false)
  mainWindow.on('closed', () => {
    mainWindow = null
  })
  const html =
    '<!doctype html><html><body style="margin:0;background:#F7F1E8;color:#5C4033;font-family:Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1 style="font-weight:600">Panadería Lela</h1><p>Abriendo la caja…</p></div></body></html>'
  mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
}

function isAnalysisWindowOnly() {
  try {
    return fs.existsSync(ANALYSIS_MARK)
  } catch (_) {
    return false
  }
}

function startDesktopCycle() {
  const crear = path.join(ROOT, 'scripts', 'crear-acceso-lela.ps1')
  const vbs = path.join(ROOT, 'scripts', 'abrir-ciclo-lela.vbs')
  const icono = path.join(ROOT, 'scripts', 'icono-lela.ps1')
  try {
    if (fs.existsSync(crear)) {
      spawn(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', crear],
        { cwd: ROOT, windowsHide: true, stdio: 'ignore', detached: true },
      ).unref()
    }
  } catch (_) {}
  if (fs.existsSync(vbs)) {
    spawn('wscript.exe', [vbs], {
      cwd: ROOT,
      windowsHide: true,
      stdio: 'ignore',
      detached: true,
    }).unref()
    return
  }
  if (fs.existsSync(icono)) {
    spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', icono],
      { cwd: ROOT, windowsHide: true, stdio: 'ignore', detached: true },
    ).unref()
  }
}

async function boot() {
  Menu.setApplicationMenu(null)
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_ID)
  }

  showSplash()
  let ready = await startServerIfNeeded()
  if (!ready) {
    ready = await waitForServer(20000)
  }
  if (!ready) {
    console.error('No respondió el servidor en', APP_URL)
    try {
      dialog.showErrorBox(
        PRODUCT,
        'No se pudo abrir la caja. Vuelva a tocar el icono Panadería Lela.',
      )
    } catch (_) {}
    app.quit()
    return
  }
  await createWindow()
}

const fromCycle = process.env.LELA_FROM_CYCLE === '1'
const launchCycle =
  process.platform === 'win32' && !fromCycle && !isAnalysisWindowOnly()

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
      return
    }
    boot().catch((err) => {
      console.error(err)
    })
  })

  app.whenReady().then(() => {
    const start = launchCycle
      ? Promise.resolve()
          .then(() => {
            showSplash()
            startDesktopCycle()
            return waitForServer(90000)
          })
          .then(() => boot())
      : boot()
    return start.catch((err) => {
      console.error(err)
      app.quit()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('before-quit', () => {
    if (startedServer && serverChild && !serverChild.killed) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', String(serverChild.pid), '/T', '/F'], {
            windowsHide: true,
          })
        } else {
          serverChild.kill('SIGTERM')
        }
      } catch (_) {}
    }
    if (process.platform === 'win32' && !isAnalysisWindowOnly()) {
      try {
        spawn('powershell.exe', [
          '-NoProfile',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          path.join(ROOT, 'scripts', 'stop-lela.ps1'),
        ], { cwd: ROOT, windowsHide: true, stdio: 'ignore' })
      } catch (_) {}
    }
  })
}
