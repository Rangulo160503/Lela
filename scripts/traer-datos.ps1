# PC de analisis: pull del repo y deja lista la copia en data/satelite/
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

. (Join-Path $PSScriptRoot 'git-silencio.ps1')
Set-LelaGitSilentConfig -RepoRoot $Root

function Git-Run([string[]]$GitArgs) {
  return Invoke-LelaGit -GitArgs $GitArgs -Mode 'anon' -RepoRoot $Root
}

Write-Host '  Pull desde GitHub...'
$code = Git-Run @('pull', '--rebase', 'origin', 'main')
if ($code -ne 0) {
  throw 'git pull fallo. Si hay cambios locales sin commit, guardalos o dilos.'
}

$db = Join-Path $Root 'data\satelite\panaderia-lela.sqlite'
$meta = Join-Path $Root 'data\satelite\meta.json'
if (-not (Test-Path $db)) {
  throw 'Todavia no hay data/satelite/panaderia-lela.sqlite. En la panaderia toca el icono Panaderia Lela.'
}

Write-Host "  Copia lista: $db"
if (Test-Path $meta) {
  Write-Host '  meta.json:'
  Get-Content $meta | ForEach-Object { Write-Host "    $_" }
}
