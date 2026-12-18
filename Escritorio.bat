@echo off
setlocal
cd /d "%~dp0"
title Panaderia Lela
echo.
echo  Panaderia Lela — ventana de escritorio
echo  (logo propio; no aparece como Electron)
echo.

where npm >nul 2>&1
if errorlevel 1 (
  echo  No se encontro npm. Ejecuta Reiniciar.bat una vez y vuelve a intentar.
  pause
  exit /b 1
)

if not exist "node_modules\electron" (
  echo  Instalando dependencias ^(solo la primera vez^)...
  call npm.cmd install
  if errorlevel 1 (
    echo  Fallo npm install.
    pause
    exit /b 1
  )
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\abrir-escritorio-lela.ps1"
set "ERR=%ERRORLEVEL%"
if not "%ERR%"=="0" (
  echo.
  echo  Hubo un error ^(codigo %ERR%^).
  pause
)
endlocal
exit /b %ERR%
