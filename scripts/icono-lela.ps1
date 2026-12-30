# Lo llama el icono Panaderia Lela.
# Si la caja ya esta abierta: solo sube datos. No apaga el servidor.
# Si la caja esta cerrada: ciclo completo (actualizar y encender).
$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = '0'
$env:GCM_GUI_PROMPT = '0'

function Test-CajaAbierta {
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { return $true }
  } catch { }
  try {
    $listen = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
    if ($listen) { return $true }
  } catch { }
  return $false
}

function Open-VentanaLela {
  $abrir = Join-Path $Root 'scripts\abrir-escritorio-lela.ps1'
  if (Test-Path $abrir) {
    try {
      & powershell -NoProfile -ExecutionPolicy Bypass -File $abrir
    } catch { }
  }
}

if (Test-CajaAbierta) {
  $enviar = Join-Path $Root 'scripts\enviar-datos.ps1'
  if (Test-Path $enviar) {
    try {
      & powershell -NoProfile -ExecutionPolicy Bypass -File $enviar
    } catch { }
  }
  Open-VentanaLela
  exit 0
}

$bat = Join-Path $Root 'Reiniciar.bat'
if (Test-Path $bat) {
  $p = Start-Process -FilePath $bat -WorkingDirectory $Root -Wait -PassThru
  exit $p.ExitCode
}
exit 1
