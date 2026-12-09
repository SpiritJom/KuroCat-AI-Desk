@echo off
setlocal
cd /d "%~dp0"
if exist "src-tauri\target\release\kurocat-ai-desk.exe" (
  start "" "%~dp0src-tauri\target\release\kurocat-ai-desk.exe"
) else (
  cargo run --release --manifest-path "%~dp0src-tauri\Cargo.toml"
)