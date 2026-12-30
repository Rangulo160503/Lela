# Git sin ventanas de GitHub. Lo cargan Reiniciar / envio / actualizacion.
# Repo publico: fetch no pide login. Push usa token local o wincred. Nunca GCM.

$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = '0'
$env:GCM_GUI_PROMPT = '0'
$env:GCM_CREDENTIAL_STORE = 'wincredman'
$ask = Join-Path $PSScriptRoot 'git-askpass-noop.cmd'
if (Test-Path $ask) {
  $env:GIT_ASKPASS = $ask
  $env:SSH_ASKPASS = $ask
}

function Get-LelaPushTokenPath {
  return (Join-Path $env:LOCALAPPDATA 'PanaderiaLela\github-push.txt')
}

function Read-LelaTokenFromFile([string]$Path) {
  if (-not $Path -or -not (Test-Path -LiteralPath $Path)) { return '' }
  $raw = Get-Content -LiteralPath $Path -Raw -ErrorAction SilentlyContinue
  if (-not $raw) { return '' }
  $raw = $raw.Trim().TrimStart([char]0xFEFF)
  if ($raw -match '(github_pat_[A-Za-z0-9_]+|ghp_[A-Za-z0-9]+|gho_[A-Za-z0-9]+|ghu_[A-Za-z0-9]+)') {
    return $Matches[1]
  }
  $line = ($raw -split '\r?\n' | Where-Object { $_.Trim() } | Select-Object -First 1)
  if ($line) { return $line.Trim().Trim('"').Trim("'") }
  return ''
}

function Get-LelaDocumentsTokenCandidates {
  $dirs = @()
  try { $dirs += [Environment]::GetFolderPath('MyDocuments') } catch { }
  if ($env:USERPROFILE) {
    $dirs += (Join-Path $env:USERPROFILE 'Documents')
    $dirs += (Join-Path $env:USERPROFILE 'OneDrive\Documents')
  }
  $dirs = @($dirs | Where-Object { $_ } | Select-Object -Unique)
  $files = @()
  foreach ($dir in $dirs) {
    $files += (Join-Path $dir 'token.txt')
  }
  return $files
}

function Save-LelaPushToken {
  $destDir = Join-Path $env:LOCALAPPDATA 'PanaderiaLela'
  $dest = Get-LelaPushTokenPath
  New-Item -ItemType Directory -Force -Path $destDir | Out-Null

  $token = ''
  foreach ($src in Get-LelaDocumentsTokenCandidates) {
    $token = Read-LelaTokenFromFile $src
    if ($token) { break }
  }
  if (-not $token) {
    $token = Read-LelaTokenFromFile $dest
  }
  if (-not $token) {
    Write-Host '  No hay token.txt en Documentos. El envio a GitHub puede fallar.'
    return $false
  }

  Set-Content -LiteralPath $dest -Value $token -Encoding ascii -NoNewline
  Write-Host '  Clave de envio guardada en esta PC.'
  return $true
}

function Get-LelaPushToken {
  $token = Read-LelaTokenFromFile (Get-LelaPushTokenPath)
  if ($token) { return $token }
  foreach ($src in Get-LelaDocumentsTokenCandidates) {
    $token = Read-LelaTokenFromFile $src
    if ($token) { return $token }
  }
  return ''
}

function Set-LelaGitSilentConfig {
  param([string]$RepoRoot)
  if (-not $RepoRoot) { return }
  if (-not (Test-Path (Join-Path $RepoRoot '.git'))) { return }
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  Push-Location $RepoRoot
  try {
    # No dejar credential.interactive=never en el repo: eso rompe un git pull manual.
    # El silencio del personal lo ponen las variables de entorno y git -c en cada comando.
    & git config --local --unset-all credential.helper 2>$null | Out-Null
    & git config --local --unset credential.interactive 2>$null | Out-Null
    & git config --local --unset credential.guiPrompt 2>$null | Out-Null
    & git config --local --unset-all http.https://github.com/.extraheader 2>$null | Out-Null
  } finally {
    Pop-Location
    $ErrorActionPreference = $prev
  }
}

function Stop-LelaGitPrompt {
  Get-Process -Name 'git-credential-manager','git-credential-manager-core' -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
}

function Hide-LelaGitSecret([string]$Text) {
  if (-not $Text) { return $Text }
  $Text = $Text -replace 'github_pat_[A-Za-z0-9_]+', '***'
  $Text = $Text -replace 'ghp_[A-Za-z0-9]+', '***'
  $Text = $Text -replace 'gho_[A-Za-z0-9]+', '***'
  $Text = $Text -replace 'AUTHORIZATION: basic [A-Za-z0-9+/=]+', 'AUTHORIZATION: basic ***'
  $Text = $Text -replace 'Authorization: basic [A-Za-z0-9+/=]+', 'Authorization: basic ***'
  return $Text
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
    $token = Get-LelaPushToken
    if ($token) {
      $pair = 'x-access-token:' + $token
      $b64 = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($pair))
      $prefix += @('-c', 'credential.helper=', '-c', "http.extraHeader=AUTHORIZATION: basic $b64")
      if ($TimeoutSec -lt 90) { $TimeoutSec = 90 }
    } else {
      $prefix += @('-c', 'credential.helper=', '-c', 'credential.helper=wincred')
    }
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
    $text = Hide-LelaGitSecret "$line"
    if (-not $text) { continue }
    if ($text -match '^(hint|warning):') { continue }
    Write-Host ("  git: " + $text)
  }
  return $code
}
