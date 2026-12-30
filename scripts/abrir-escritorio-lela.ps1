# Abre / prepara Panaderia Lela como app propia (logo en Escritorio + carpeta del programa).
# Lo llama Reiniciar / iniciar-todo. No depende de descargas de GitHub.
$ErrorActionPreference = 'Continue'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Write-Step([string]$msg) { Write-Host "  $msg" }

function Resolve-NpmCmd {
  $cmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $cmd = Get-Command npm -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}

function Ensure-ElectronBinary {
  $electronExe = Join-Path $Root 'node_modules\electron\dist\electron.exe'
  $installJs = Join-Path $Root 'node_modules\electron\install.js'
  if (Test-Path $electronExe) { return $true }
  if (-not (Test-Path (Join-Path $Root 'node_modules\electron'))) {
    $npm = Resolve-NpmCmd
    if (-not $npm) {
      Write-Step 'Sin npm: no se puede instalar Electron.'
      return $false
    }
    Write-Step 'Instalando Electron (uso diario / escritorio)...'
    & $npm install electron png-to-ico rcedit --save --ignore-scripts
  }
  if ((Test-Path $installJs) -and -not (Test-Path $electronExe)) {
    Write-Step 'Descargando binario Electron (npm install uso --ignore-scripts)...'
    $node = Join-Path $Root 'runtime\node.exe'
    if (-not (Test-Path $node)) {
      $n = Get-Command node.exe -ErrorAction SilentlyContinue
      if ($n) { $node = $n.Source } else { $node = 'node' }
    }
    & $node $installJs
  }
  return (Test-Path $electronExe)
}

function Ensure-Brand {
  $brand = Join-Path $Root 'scripts\brand-desktop.mjs'
  $exe = Join-Path $Root 'node_modules\electron\dist\PanaderiaLela.exe'
  if (-not (Test-Path $brand)) {
    Write-Step 'Falta scripts/brand-desktop.mjs'
    return $false
  }
  $npm = Resolve-NpmCmd
  if ($npm) {
    & $npm run desktop:brand --prefix $Root
  } else {
    $node = 'node'
    & $node $brand
  }
  return (Test-Path $exe)
}

function Install-Shortcuts {
  $crear = Join-Path $Root 'scripts\crear-acceso-lela.ps1'
  if (-not (Test-Path $crear)) {
    Write-Step 'Falta scripts\crear-acceso-lela.ps1'
    return $false
  }
  try {
    & powershell -NoProfile -ExecutionPolicy Bypass -File $crear
    return $true
  } catch {
    Write-Step ('No se pudo crear icono: ' + $_.Exception.Message)
    return $false
  }
}

Write-Step 'Preparando app de escritorio Panaderia Lela...'
if (-not (Ensure-ElectronBinary)) {
  Write-Step 'No hay Electron; se omite ventana de escritorio.'
  exit 2
}
if (-not (Ensure-Brand)) {
  Write-Step 'No se pudo marcar PanaderiaLela.exe'
  exit 3
}

$exe = Join-Path $Root 'node_modules\electron\dist\PanaderiaLela.exe'
$null = Install-Shortcuts

try {
  $env:LELA_FROM_CYCLE = '1'
  Start-Process -FilePath $exe -ArgumentList "`"$Root`"" -WorkingDirectory $Root
  Write-Step 'Ventana Panaderia Lela abierta.'
  exit 0
} catch {
  Write-Step ('No se abrio la ventana: ' + $_.Exception.Message)
  exit 4
}
