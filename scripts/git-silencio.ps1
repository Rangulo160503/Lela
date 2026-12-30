# Git sin ventanas de GitHub. Lo cargan Reiniciar / envio / actualizacion.
# Repo publico: fetch no pide login. Push usa credenciales ya guardadas en Windows (wincred), nunca GCM.

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = '0'
$env:GCM_GUI_PROMPT = '0'
$env:GCM_CREDENTIAL_STORE = 'wincredman'
$ask = Join-Path $PSScriptRoot 'git-askpass-noop.cmd'
if (Test-Path $ask) {
  $env:GIT_ASKPASS = $ask
  $env:SSH_ASKPASS = $ask
}

function Set-LelaGitSilentConfig {
  param([string]$RepoRoot)
  if (-not $RepoRoot) { return }
  if (-not (Test-Path (Join-Path $RepoRoot '.git'))) { return }
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  Push-Location $RepoRoot
  try {
    # Local: vaciar helper (anula GCM del sistema) y usar solo el almacen de Windows.
    # PowerShell se come el argumento vacio; cmd.exe si lo pasa a git.
    & git config --local --unset-all credential.helper 2>$null | Out-Null
    cmd.exe /c 'git config --local --add credential.helper ""' | Out-Null
    cmd.exe /c 'git config --local --add credential.helper wincred' | Out-Null
    & git config --local credential.interactive 'never' | Out-Null
    & git config --local credential.guiPrompt 'false' | Out-Null
  } finally {
    Pop-Location
    $ErrorActionPreference = $prev
  }
}

function Stop-LelaGitPrompt {
  Get-Process -Name 'git-credential-manager','git-credential-manager-core' -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
}

function Invoke-LelaGit {
  param(
    [Parameter(Mandatory = $true)][string[]]$GitArgs,
    [ValidateSet('anon', 'push')]
    [string]$Mode = 'anon',
    [int]$TimeoutSec = 45,
    [string]$RepoRoot = ''
  )

  $prefix = @('-c', 'credential.interactive=never', '-c', 'credential.guiPrompt=false')
  if ($Mode -eq 'push') {
    $prefix += @('-c', 'credential.helper=', '-c', 'credential.helper=wincred')
  } else {
    # Repo publico: no invocar GCM (esa es la ventana de GitHub).
    $prefix += @('-c', 'credential.helper=')
  }
  $all = $prefix + $GitArgs

  $wd = if ($RepoRoot) { $RepoRoot } else { (Get-Location).Path }
  $watch = Start-Job -ScriptBlock {
    param($sec)
    Start-Sleep -Seconds $sec
    Get-Process -Name 'git-credential-manager','git-credential-manager-core' -ErrorAction SilentlyContinue |
      Stop-Process -Force -ErrorAction SilentlyContinue
  } -ArgumentList $TimeoutSec

  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  Push-Location $wd
  try {
    $output = & git @all 2>&1
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
    $ErrorActionPreference = $prev
    Stop-Job $watch -ErrorAction SilentlyContinue
    Remove-Job $watch -Force -ErrorAction SilentlyContinue
    Stop-LelaGitPrompt
  }

  if ($null -eq $code) { $code = 1 }
  foreach ($line in $output) {
    $text = "$line"
    if (-not $text) { continue }
    if ($text -match '^(hint|warning):') { continue }
    Write-Host ("  git: " + $text)
  }
  return $code
}
