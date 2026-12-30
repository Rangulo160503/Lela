# Cierra restos de Panaderia Lela: servidor, tunel, ventana y ciclos colgados.
# No toca la base de caja en AppData.
$ErrorActionPreference = 'SilentlyContinue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $Root

$exclude = New-Object 'System.Collections.Generic.HashSet[int]'
[void]$exclude.Add([int]$PID)
try {
  $self = Get-CimInstance Win32_Process -Filter "ProcessId=$PID"
  if ($self -and $self.ParentProcessId) { [void]$exclude.Add([int]$self.ParentProcessId) }
} catch { }

function Stop-LelaPid([int]$ProcessId, [string]$Why) {
  if ($ProcessId -le 0) { return }
  if ($exclude.Contains($ProcessId)) { return }
  Write-Host ("  stop PID $ProcessId ($Why)")
  & taskkill.exe /F /T /PID $ProcessId 2>$null | Out-Null
  Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
}

Get-CimInstance Win32_Process |
  Where-Object {
    $_.CommandLine -and (
      $_.CommandLine -match 'cloudflared' -or
      $_.CommandLine -match 'trycloudflare' -or
      $_.CommandLine -match 'server[/\\]src[/\\]index' -or
      $_.CommandLine -match 'tsx.*index' -or
      $_.CommandLine -match 'iniciar-todo\.ps1' -or
      $_.CommandLine -match 'icono-lela\.ps1' -or
      $_.CommandLine -match 'enviar-datos\.ps1' -or
      $_.CommandLine -match 'inicio-lela\.ps1' -or
      $_.CommandLine -match 'PanaderiaLela\.exe' -or
      $_.CommandLine -match 'desktop[/\\]main\.cjs'
    )
  } |
  ForEach-Object { Stop-LelaPid -ProcessId ([int]$_.ProcessId) -Why 'ciclo' }

Get-Process -Name 'PanaderiaLela' -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-LelaPid -ProcessId ([int]$_.Id) -Why $_.ProcessName }

Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-LelaPid -ProcessId ([int]$_.OwningProcess) -Why 'puerto 3000' }

Remove-Item -Force (Join-Path $Root 'tunel.pid'), (Join-Path $Root 'tunel-log.txt') -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
Write-Host '  procesos anteriores cerrados'
