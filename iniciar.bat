@echo off
cd /d "%~dp0"
echo Iniciando CASTLE Maps...
start "" "http://localhost:5173"
npm run dev
pause
