# Run once in PowerShell (as your user). Creates a daily Task Scheduler job at 09:30.
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$py  = (Get-Command python).Source
$act = New-ScheduledTaskAction -Execute $py -Argument "`"$dir\publisher.py`" run" -WorkingDirectory $dir
$trg = New-ScheduledTaskTrigger -Daily -At 9:30am
Register-ScheduledTask -TaskName "AUT8 Social Publisher" -Action $act -Trigger $trg -Description "Generate + publish/queue social posts" -Force
# Equivalent: schtasks /Create /SC DAILY /ST 09:30 /TN "AUT8 Social Publisher" /TR "python \"%CD%\publisher.py\" run"
