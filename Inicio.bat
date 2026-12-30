@echo off
cd /d "%~dp0"
title Panaderia Lela - Inicio
echo.
echo   Panaderia Lela
echo   Este es el unico boton de la carpeta.
echo   Actualiza el icono del Escritorio y arranca el ciclo.
echo   No borra las ventas: estan en AppData.
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\inicio-lela.ps1"
echo.
pause
