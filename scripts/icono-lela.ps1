# Unico arranque visible: icono Panaderia Lela del Escritorio.
# Si la caja ya esta abierta: solo sube datos. No apaga el servidor.
# Si la caja esta cerrada: ciclo completo (actualizar y encender).
$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = '0'
$env:GCM_GUI_PROMPT = '0'

. (Join-Path $Root 'scripts\git-silencio.ps1')
$null = Save-LelaPushToken

function Test-CajaAbierta {
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { return $true }
  } catch { }
  return $false
}

function Test-CajaColgada {
  if (Test-CajaAbierta) { return $false }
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

function Ensure-IniciarTodo {
  $iniciar = Join-Path $Root 'scripts\iniciar-todo.ps1'
  if (Test-Path $iniciar) { return $iniciar }
  try {
    $u = 'https://raw.githubusercontent.com/Rangulo160503/Lela/main/scripts/iniciar-todo.ps1'
    New-Item -ItemType Directory -Force -Path (Split-Path $iniciar) | Out-Null
    Invoke-WebRequest -Uri $u -OutFile $iniciar -UseBasicParsing
  } catch { }
  return $iniciar
}

$crear = Join-Path $Root 'scripts\crear-acceso-lela.ps1'
if (Test-Path $crear) {
  $env:LELA_INSTALL_STARTUP = '1'
  try {
    & powershell -NoProfile -ExecutionPolicy Bypass -File $crear
  } catch { }
}

if (Test-CajaColgada) {
  $stop = Join-Path $Root 'scripts\stop-lela.ps1'
  if (Test-Path $stop) {
    & powershell -NoProfile -ExecutionPolicy Bypass -File $stop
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

$iniciar = Ensure-IniciarTodo
if (Test-Path $iniciar) {
  & powershell -NoProfile -ExecutionPolicy Bypass -File $iniciar
}
Open-VentanaLela
if (Test-CajaAbierta) { exit 0 }
exit 1
