@echo off
setlocal
cd /d "%~dp0"
if not exist .venv\Scripts\pythonw.exe (
  echo Primeira execucao: execute INSTALAR_WINDOWS.bat.
  pause
  exit /b 1
)
.venv\Scripts\python.exe -c "import webview" >nul 2>nul
if errorlevel 1 (
  echo Dependencias ausentes. Execute INSTALAR_WINDOWS.bat.
  pause
  exit /b 1
)
.venv\Scripts\python.exe desktop.py
if errorlevel 1 (
  echo Falha ao abrir CAIN. Verifique se WebView2 esta instalado e a porta 8765 livre.
  pause
  exit /b 1
)
