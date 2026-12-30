# Icono "Panaderia Lela" en Escritorio + Inicio de Windows.
# El personal solo ve el logo; no abre archivos .bat.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
# PC de analisis: no retarget al ciclo (evita reset/push de esta laptop).
$analysisMark = Join-Path $env:LOCALAPPDATA 'PanaderiaLela\solo-ventana.txt'
if (Test-Path $analysisMark) { exit 0 }
$Vbs = Join-Path $Root 'scripts\abrir-ciclo-lela.vbs'
$Ico = Join-Path $Root 'desktop\icon.ico'
if (-not (Test-Path $Ico)) { $Ico = Join-Path $Root 'desktop\icon.png' }
$Wscript = Join-Path $env:SystemRoot 'System32\wscript.exe'

if (-not (Test-Path $Vbs)) {
  Write-Host '  Falta scripts\abrir-ciclo-lela.vbs'
  exit 1
}

function New-LelaShortcut([string]$LnkPath) {
  $dir = Split-Path -Parent $LnkPath
  if ($dir -and -not (Test-Path $dir)) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
  }
  $shell = New-Object -ComObject WScript.Shell
  $lnk = $shell.CreateShortcut($LnkPath)
  $lnk.TargetPath = $Wscript
  $lnk.Arguments = '"' + $Vbs + '"'
  $lnk.WorkingDirectory = $Root
  $lnk.WindowStyle = 1
  $lnk.Description = 'Panaderia Lela'
  if (Test-Path $Ico) { $lnk.IconLocation = "$Ico,0" }
  $lnk.Save()
  Write-Host "  Acceso creado: $LnkPath"
}

$paths = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Panaderia Lela.lnk'),
  (Join-Path $Root 'Panaderia Lela.lnk'),
  (Join-Path $env:USERPROFILE 'Desktop\Panaderia Lela.lnk')
)
# Inicio de Windows: solo en la PC de caja (Reiniciar pone LELA_INSTALL_STARTUP=1)
if ($env:LELA_INSTALL_STARTUP -eq '1') {
  $paths += (Join-Path ([Environment]::GetFolderPath('Startup')) 'Panaderia Lela.lnk')
}
$common = [Environment]::GetFolderPath('CommonDesktopDirectory')
if ($common) { $paths += (Join-Path $common 'Panaderia Lela.lnk') }

foreach ($p in ($paths | Select-Object -Unique)) {
  try { New-LelaShortcut $p } catch {
    Write-Host ("  (omitido) " + $p + " - " + $_.Exception.Message)
  }
}
