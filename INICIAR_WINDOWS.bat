@echo off
setlocal
cd /d "%~dp0"
title CAIN Lab - Iniciar
if not exist lab.html goto incompleto
if not exist desktop.py goto incompleto
if not exist .venv\Scripts\python.exe goto instalar
.venv\Scripts\python.exe -c "import webview" >nul 2>nul
if errorlevel 1 goto instalar
goto iniciar
:instalar
echo Preparando o aplicativo local pela primeira vez...
call "%~dp0INSTALAR_WINDOWS.bat" /quiet
if errorlevel 1 goto erro
:iniciar
echo Abrindo CAIN v0.6.10 - modo desktop nativo...
.venv\Scripts\python.exe desktop.py
if errorlevel 1 goto erro
exit /b 0
:incompleto
echo Pacote incompleto. Extraia todos os arquivos do ZIP antes de iniciar.
pause
exit /b 1
:erro
echo Nao foi possivel iniciar CAIN. Veja o erro acima.
echo Execute DIAGNOSTICO_WINDOWS.bat. Consulte %%LOCALAPPDATA%%\CAIN_Lab\startup.log.
pause
exit /b 1
