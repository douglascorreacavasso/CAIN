@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -m venv .venv
) else (
  python -m venv .venv
)
if errorlevel 1 goto erro
.venv\Scripts\python.exe -m pip install -r requirements-desktop.txt
if errorlevel 1 goto erro
echo Instalacao concluida. Execute INICIAR_WINDOWS.bat.
if /i not "%~1"=="/quiet" pause
exit /b 0
:erro
echo Falha na instalacao. Verifique Python 3.10+ e a conexao para baixar dependencias.
if /i not "%~1"=="/quiet" pause
exit /b 1
