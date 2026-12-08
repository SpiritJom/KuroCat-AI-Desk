$ErrorActionPreference = 'Stop'

Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js not found in PATH. Please install Node.js 18+ (22.5+ recommended for OpenCode SQLite sync)."
  exit 1
}

Write-Host "Starting KuroCat AI Desk on http://127.0.0.1:4455 ..." -ForegroundColor Cyan
& node (Join-Path $PSScriptRoot 'server.js') @args
