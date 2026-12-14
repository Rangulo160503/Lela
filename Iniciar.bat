@echo off
REM Compatibilidad: el boton unico es Reiniciar.bat
cd /d "%~dp0"
call "%~dp0Reiniciar.bat"
exit /b %ERRORLEVEL%
