@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" goto setup
if not exist "dist\index.html" goto setup
".venv\Scripts\python.exe" launch.py
if errorlevel 1 pause
exit /b
:setup
echo Follow the setup section of README.md first.
pause
