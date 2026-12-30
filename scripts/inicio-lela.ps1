# Unico boton de la carpeta (ZIP / reinstalacion).
# 1) Recrea el icono del Escritorio
# 2) Corre el ciclo completo
# 3) Deja el icono del Escritorio como inicio y fin
$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

$analysisMark = Join-Path $env:LOCALAPPDATA 'PanaderiaLela\solo-ventana.txt'
if (Test-Path $analysisMark) {
  Write-Host '  Esta PC es de analisis. No se corre el ciclo de panaderia.'
  Write-Host '  Para traer datos: scripts\traer-datos.ps1'
  exit 0
}

Write-Host ''
Write-Host '  ========================================'
Write-Host '   Panaderia Lela — Inicio'
Write-Host '  ========================================'
Write-Host '  Datos vivos: no se tocan (%LOCALAPPDATA%\PanaderiaLela\data)'
Write-Host ''

Write-Host '  Cerrando procesos colgados de un arranque anterior...'
$stop = Join-Path $Root 'scripts\stop-lela.ps1'
if (Test-Path $stop) {
  & powershell -NoProfile -ExecutionPolicy Bypass -File $stop
} else {
  Write-Host '  AVISO: falta scripts\stop-lela.ps1'
}

. (Join-Path $Root 'scripts\git-silencio.ps1')
$null = Save-LelaPushToken


$env:LELA_INSTALL_STARTUP = '1'
$crear = Join-Path $Root 'scripts\crear-acceso-lela.ps1'
if (Test-Path $crear) {
  Write-Host '  Actualizando icono Panaderia Lela del Escritorio...'
  & powershell -NoProfile -ExecutionPolicy Bypass -File $crear
} else {
  Write-Host '  AVISO: falta scripts\crear-acceso-lela.ps1'
}

$icono = Join-Path $Root 'scripts\icono-lela.ps1'
if (-not (Test-Path $icono)) {
  Write-Host '  ERROR: falta scripts\icono-lela.ps1'
  exit 1
}

Write-Host '  Arrancando ciclo...'
& powershell -NoProfile -ExecutionPolicy Bypass -File $icono
$code = $LASTEXITCODE

# El icono del Escritorio queda como unico punto de inicio diario.
if (Test-Path $crear) {
  & powershell -NoProfile -ExecutionPolicy Bypass -File $crear
}

try {
  $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 3
  if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) {
    Write-Host '  Caja abierta. Desde ahora use el icono Panaderia Lela del Escritorio.'
    exit 0
  }
} catch { }

Write-Host '  No respondio la caja. Revise el texto de arriba.'
if ($null -eq $code) { $code = 1 }
exit $code
