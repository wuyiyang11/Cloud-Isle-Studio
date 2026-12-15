@echo off
chcp 65001 >nul
cd /d "%~dp0"
"system\node.exe" system\manage.mjs start
if errorlevel 1 pause
