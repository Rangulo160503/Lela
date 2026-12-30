@echo off
setlocal
cd /d "%~dp0"
REM Uso interno / tarea 21:00. En panaderia el boton es Reiniciar.bat
set "GIT_TERMINAL_PROMPT=0"
set "GCM_INTERACTIVE=0"
set "GCM_GUI_PROMPT=0"
title Panaderia Lela - Enviar datos
if /I "%~1"=="/auto" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\enviar-datos.ps1" -Auto
  exit /b %ERRORLEVEL%
)
echo.
echo  En panaderia usa Reiniciar.bat (sube datos, actualiza y enciende).
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\enviar-datos.ps1"
set "ERR=%ERRORLEVEL%"
echo.
if not "%ERR%"=="0" pause
endlocal
exit /b %ERR%
