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
echo Abrindo o laboratorio local CAIN...
.venv\Scripts\python.exe desktop.py
if errorlevel 1 goto erro
exit /b 0
:incompleto
echo Pacote incompleto. Extraia todos os arquivos do ZIP antes de iniciar.
pause
exit /b 1
:erro
echo Nao foi possivel iniciar CAIN. Veja o erro acima.
echo Verifique Python, WebView2 e se outra instancia esta aberta.
pause
exit /b 1
