@echo off
REM ONE-TIME SETUP. Double-click. Free tools only. Safe to re-run.
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
echo [1/5] Python
where python >nul 2>nul || (echo Installing Python via winget (free)... & winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements & echo Close this window and run Setup.bat again so PATH refreshes. & pause & exit /b 0)
echo [2/5] Database + brands
python publisher.py init
if exist groups.csv python publisher.py import groups.csv
echo [3/5] Ollama
where ollama >nul 2>nul || (echo Ollama not found. Install free from https://ollama.com/download then re-run Setup.bat & goto sched)
python -c "import sys,json,urllib.request;sys.exit(0 if json.load(urllib.request.urlopen('http://127.0.0.1:11434/api/tags',timeout=5)).get('models') else 1)" 2>nul || (echo No Ollama model yet - downloading llama3.1:8b ^(free, ~5GB^)... & ollama pull llama3.1:8b)
:sched
echo [4/5] Daily schedule 07:00 (Windows Task Scheduler)
schtasks /Create /SC DAILY /ST 07:00 /TN "AUT8 Social Publisher" /TR "\"%~dp0Run-Daily.bat\"" /F
echo [5/5] Feasibility report
python publisher.py probe
echo.
echo DONE. Next: double-click Dashboard.bat
pause
