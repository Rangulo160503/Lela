/**
 * Lanza PanaderiaLela.exe (marca propia) apuntando al proyecto.
 */
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

const ROOT = path.join(__dirname, '..')
const branded = path.join(
  ROOT,
  'node_modules',
  'electron',
  'dist',
  'PanaderiaLela.exe',
)
const fallback = path.join(
  ROOT,
  'node_modules',
  'electron',
  'dist',
  'electron.exe',
)
const exe = fs.existsSync(branded) ? branded : fallback

const child = spawn(exe, [ROOT], {
  cwd: ROOT,
  stdio: 'inherit',
  windowsHide: false,
  env: { ...process.env, LELA_FROM_CYCLE: '1' },
})

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code == null ? 0 : code)
})
