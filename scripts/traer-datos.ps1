# PC de analisis: pull del repo y deja lista la copia en data/satelite/
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

function Git-Run([string[]]$GitArgs) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $out = & git @GitArgs 2>&1
  $code = $LASTEXITCODE
  $ErrorActionPreference = $prev
  foreach ($line in $out) { Write-Host ("  " + $line) }
  return $code
}

Write-Host '  Pull desde GitHub...'
$code = Git-Run @('pull', '--rebase', 'origin', 'main')
if ($code -ne 0) {
  throw 'git pull fallo. Si hay cambios locales sin commit, guardalos o dilos.'
}

$db = Join-Path $Root 'data\satelite\panaderia-lela.sqlite'
$meta = Join-Path $Root 'data\satelite\meta.json'
if (-not (Test-Path $db)) {
  throw 'Todavia no hay data/satelite/panaderia-lela.sqlite. En la panaderia corre Reiniciar.bat.'
}

Write-Host "  Copia lista: $db"
if (Test-Path $meta) {
  Write-Host '  meta.json:'
  Get-Content $meta | ForEach-Object { Write-Host "    $_" }
}
