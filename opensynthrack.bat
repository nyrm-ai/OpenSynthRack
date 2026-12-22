@echo off
setlocal
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer and make sure node is on PATH. 1>&2
  exit /b 1
)
node "%~dp0opensynthrack.cjs" %*
exit /b %errorlevel%
