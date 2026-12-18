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

function New-LelaShortcut([string]$LnkPath, [string]$Exe, [string]$Ico) {
  try {
    $dir = Split-Path -Parent $LnkPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $shell = New-Object -ComObject WScript.Shell
    $lnk = $shell.CreateShortcut($LnkPath)
    $lnk.TargetPath = $Exe
    $lnk.Arguments = '"' + $Root + '"'
    $lnk.WorkingDirectory = $Root
    $lnk.WindowStyle = 1
    $lnk.Description = 'Panaderia Lela'
    if (Test-Path $Ico) { $lnk.IconLocation = "$Ico,0" }
    $lnk.Save()
    Write-Step "Acceso: $LnkPath"
    return $true
  } catch {
    Write-Step ("No se pudo crear acceso: " + $_.Exception.Message)
    return $false
  }
}

function Install-Shortcuts([string]$Exe) {
  $ico = Join-Path $Root 'desktop\icon.ico'
  if (-not (Test-Path $ico)) { $ico = Join-Path $Root 'desktop\icon.png' }

  $targets = New-Object System.Collections.Generic.List[string]

  # Escritorio real (OneDrive / redirigido)
  $desk = [Environment]::GetFolderPath('Desktop')
  if ($desk) { [void]$targets.Add((Join-Path $desk 'Panaderia Lela.lnk')) }

  # Escritorio de todos los usuarios (si hay permiso)
  $common = [Environment]::GetFolderPath('CommonDesktopDirectory')
  if ($common) { [void]$targets.Add((Join-Path $common 'Panaderia Lela.lnk')) }

  # Junto a Reiniciar.bat (siempre visible en la carpeta del programa)
  [void]$targets.Add((Join-Path $Root 'Panaderia Lela.lnk'))

  # USERPROFILE\Desktop por si SpecialFolder apunta mal
  $legacy = Join-Path $env:USERPROFILE 'Desktop\Panaderia Lela.lnk'
  if ($targets -notcontains $legacy) { [void]$targets.Add($legacy) }

  $ok = $false
  foreach ($p in ($targets | Select-Object -Unique)) {
    if (New-LelaShortcut -LnkPath $p -Exe $Exe -Ico $ico) { $ok = $true }
  }
  return $ok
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
$null = Install-Shortcuts -Exe $exe

try {
  Start-Process -FilePath $exe -ArgumentList "`"$Root`"" -WorkingDirectory $Root
  Write-Step 'Ventana Panaderia Lela abierta.'
  exit 0
} catch {
  Write-Step ('No se abrio la ventana: ' + $_.Exception.Message)
  exit 4
}
