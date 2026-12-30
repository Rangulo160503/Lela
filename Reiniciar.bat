@echo off
setlocal
cd /d "%~dp0"
REM Personal 0 tecnico: nunca abrir ventana de login GitHub
set "GIT_TERMINAL_PROMPT=0"
set "GCM_INTERACTIVE=0"
set "GCM_GUI_PROMPT=0"
title Panaderia Lela - Reiniciar
echo.
echo  Reiniciando Panaderia Lela...
echo  Un solo paso: sube datos, baja actualizacion y enciende la caja.
echo.

REM Apaga servidor/tunel sin pausa (si no hay nada, sigue)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-lela.ps1"
echo.

REM NO pisar iniciar-todo.ps1 desde GitHub: borra la logica local (escritorio/logo).
REM La actualizacion de codigo la hace git pull dentro de iniciar-todo.ps1.
if not exist "%~dp0scripts\iniciar-todo.ps1" (
  echo  Falta scripts\iniciar-todo.ps1 — descargando copia base...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $u='https://raw.githubusercontent.com/Rangulo160503/Lela/main/scripts/iniciar-todo.ps1'; $o='%~dp0scripts\iniciar-todo.ps1'; New-Item -ItemType Directory -Force -Path (Split-Path $o) | Out-Null; Invoke-WebRequest -Uri $u -OutFile $o -UseBasicParsing } catch { Write-Host '  (no se pudo descargar iniciar-todo.ps1)' }"
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\iniciar-todo.ps1"
set "ERR=%ERRORLEVEL%"
echo.
if not "%ERR%"=="0" (
  echo  Hubo un error ^(codigo %ERR%^). Revisa el mensaje de arriba.
  pause
)
endlocal
exit /b %ERR%
