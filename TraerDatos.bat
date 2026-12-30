@echo off
setlocal
cd /d "%~dp0"
title Panaderia Lela - Traer datos
echo.
echo  Trayendo datos desde GitHub...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\traer-datos.ps1"
set "ERR=%ERRORLEVEL%"
echo.
if not "%ERR%"=="0" (
  echo  Hubo un error ^(codigo %ERR%^).
  pause
) else (
  echo  Listo para analizar data\satelite\
  pause
)
endlocal
exit /b %ERR%
