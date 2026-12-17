@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe python -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto fail
echo Mo trinh duyet tai http://127.0.0.1:8000 sau khi server khoi dong.
.venv\Scripts\python.exe main.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Kiem tra Python 3.13 va ket noi Internet.
pause
exit /b 1
