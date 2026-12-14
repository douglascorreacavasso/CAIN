@echo off
setlocal
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  echo Execute INICIAR_WINDOWS.bat primeiro.
  pause
  exit /b 1
)
.venv\Scripts\python.exe desktop.py --self-test
pause
