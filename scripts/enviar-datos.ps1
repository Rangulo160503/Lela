# Foto de la BD + commit + push. Lo llama Reiniciar / la tarea diaria.
# No modifica la BD de caja. Si falla el push, no tumba el arranque.
param(
  [switch]$NoPush,
  [switch]$Auto
)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

. (Join-Path $PSScriptRoot 'git-silencio.ps1')
Set-LelaGitSilentConfig -RepoRoot $Root
$null = Save-LelaPushToken

function Git-Run([string[]]$GitArgs, [string]$Mode = 'anon') {
  return Invoke-LelaGit -GitArgs $GitArgs -Mode $Mode -RepoRoot $Root
}

$node = Join-Path $Root 'runtime\node.exe'
if (-not (Test-Path $node)) {
  $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($cmd) { $node = $cmd.Source } else { $node = '' }
}
if (-not $node) {
  Write-Host '  (sin Node todavia; se enviaran datos mas adelante)'
  exit 0
}

$sqliteOk = Join-Path $Root 'node_modules\better-sqlite3\package.json'
if (-not (Test-Path $sqliteOk)) {
  Write-Host '  (faltan dependencias; se enviaran datos mas adelante)'
  exit 0
}

Write-Host '  Guardando foto de ventas e inventario...'
& $node (Join-Path $Root 'scripts\snapshot-datos.mjs')
if ($LASTEXITCODE -eq 2) {
  Write-Host '  (aun no hay base de caja; se omite el envio)'
  exit 0
}
if ($LASTEXITCODE -ne 0) {
  Write-Host '  AVISO: no se pudo fotografiar la base.'
  exit 1
}

if (-not (Test-Path (Join-Path $Root '.git'))) {
  Write-Host '  AVISO: carpeta sin git; no se enviaron datos.'
  exit 1
}

$null = Git-Run @('add', '--', 'data/satelite/panaderia-lela.sqlite', 'data/satelite/meta.json', 'data/satelite/README.txt')

$prev = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$dirty = & git status --porcelain -- data/satelite
$ErrorActionPreference = $prev
if (-not $dirty) {
  Write-Host '  Datos ya estaban al dia.'
} else {
  $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm'
  $code = Git-Run @(
    '-c', 'user.name=Panaderia Lela',
    '-c', 'user.email=lela-datos@local',
    'commit', '-m', "Datos panaderia $stamp"
  )
  if ($code -ne 0) {
    Write-Host '  AVISO: no se pudo guardar el envio en git.'
    exit 1
  }
}

if ($NoPush) { exit 0 }

Write-Host '  Subiendo datos a GitHub...'
$null = Git-Run @('fetch', 'origin', 'main')
$rebase = Git-Run @('pull', '--rebase', 'origin', 'main')
if ($rebase -ne 0) {
  Write-Host '  AVISO: no se pudo alinear con GitHub antes de subir.'
}

$code = Git-Run @('push', 'origin', 'HEAD:main') 'push'
if ($code -ne 0) {
  Write-Host '  AVISO: no se pudieron subir los datos. La caja puede seguir.'
  exit 1
}
Write-Host '  Datos subidos.'
exit 0
