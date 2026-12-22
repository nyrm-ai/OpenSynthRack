@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 goto python
py -3 serve.py --open
goto finished
:python
python serve.py --open
:finished
if not errorlevel 1 exit /b 0
echo The local session could not start. Check Python 3 and port 8765.
echo You can also open PLAY.html in Chrome to use the studio offline.
pause
exit /b 1
