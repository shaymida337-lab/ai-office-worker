@echo off
REM One command: run.bat   (first time: also edit groups.csv; copy groups.sample.csv)
cd /d "%~dp0"
set PYTHONUTF8=1
if not exist social.db python publisher.py init
if exist groups.csv python publisher.py import groups.csv
python publisher.py probe
python publisher.py run
python publisher.py assist
