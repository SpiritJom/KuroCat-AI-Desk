@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Error: Node.js not found in PATH. Please install Node.js 18+ ^(22.5+ recommended for OpenCode SQLite sync^).
  exit /b 1
)
echo Starting KuroCat AI Desk on http://127.0.0.1:4455 ...
node server.js %*
endlocal
