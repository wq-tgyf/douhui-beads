@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Douhui requires Node.js 22 or later. Open index.html to work offline.
  pause
  exit /b 1
)
echo Douhui local mode. Open the URL below in your browser. Press Ctrl+C to stop.
node server.mjs
if errorlevel 1 pause
endlocal
