@echo off
chcp 65001 >nul
cd /d "%~dp0"
"system\node.exe" system\manage.mjs stop
if errorlevel 1 (pause) else (timeout /t 3 >nul)
