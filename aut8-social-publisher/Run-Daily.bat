@echo off
cd /d "%~dp0"
set PYTHONUTF8=1
if not exist logs mkdir logs
python publisher.py run >> logs\run.log 2>&1
