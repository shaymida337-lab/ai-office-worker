@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
where python >nul 2>nul || (echo Python not found. Run Setup.bat first. & pause & exit /b 1)
if not exist social.db python publisher.py init
python publisher.py serve --open
pause
