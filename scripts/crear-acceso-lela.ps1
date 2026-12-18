# Crea accesos "Panaderia Lela" (Escritorio real + carpeta del programa).
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Exe = Join-Path $Root 'node_modules\electron\dist\PanaderiaLela.exe'
$Ico = Join-Path $Root 'desktop\icon.ico'
if (-not (Test-Path $Ico)) { $Ico = Join-Path $Root 'desktop\icon.png' }

if (-not (Test-Path $Exe)) {
  Write-Host '  Falta PanaderiaLela.exe. Ejecuta: npm run desktop:brand'
  exit 1
}

function New-LelaShortcut([string]$LnkPath) {
  $dir = Split-Path -Parent $LnkPath
  if ($dir -and -not (Test-Path $dir)) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
  }
  $shell = New-Object -ComObject WScript.Shell
  $lnk = $shell.CreateShortcut($LnkPath)
  $lnk.TargetPath = $Exe
  $lnk.Arguments = '"' + $Root + '"'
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
$common = [Environment]::GetFolderPath('CommonDesktopDirectory')
if ($common) { $paths += (Join-Path $common 'Panaderia Lela.lnk') }

foreach ($p in ($paths | Select-Object -Unique)) {
  try { New-LelaShortcut $p } catch {
    Write-Host ("  (omitido) " + $p + " — " + $_.Exception.Message)
  }
}
