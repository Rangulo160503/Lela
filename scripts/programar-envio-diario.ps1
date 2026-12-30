# Tarea diaria 21:00 — usuario actual. Reiniciar la crea/actualiza.
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$bat = Join-Path $Root 'EnviarDatos.bat'
$taskName = 'PanaderiaLela-EnviarDatos'

$action = New-ScheduledTaskAction -Execute $bat -Argument '/auto' -WorkingDirectory $Root
$trigger = New-ScheduledTaskTrigger -Daily -At '21:00'
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Host "  Tarea diaria: $taskName a las 21:00"
