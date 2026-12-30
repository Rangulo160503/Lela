# Esta PC de analisis: el icono solo abre la ventana, no corre Reiniciar.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$markDir = Join-Path $env:LOCALAPPDATA 'PanaderiaLela'
New-Item -ItemType Directory -Force -Path $markDir | Out-Null
Set-Content -Path (Join-Path $markDir 'solo-ventana.txt') -Value 'analisis' -Encoding ascii
$Exe = Join-Path $Root 'node_modules\electron\dist\PanaderiaLela.exe'
$Ico = Join-Path $Root 'desktop\icon.ico'
if (-not (Test-Path $Exe)) { exit 0 }
$desk = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
foreach ($p in @(
  (Join-Path $desk 'Panaderia Lela.lnk'),
  (Join-Path $Root 'Panaderia Lela.lnk')
)) {
  $lnk = $shell.CreateShortcut($p)
  $lnk.TargetPath = $Exe
  $lnk.Arguments = '"' + $Root + '"'
  $lnk.WorkingDirectory = $Root
  $lnk.WindowStyle = 1
  $lnk.Description = 'Panaderia Lela'
  if (Test-Path $Ico) { $lnk.IconLocation = "$Ico,0" }
  $lnk.Save()
}
