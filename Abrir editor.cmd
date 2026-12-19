@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\express\package.json" (
  call npm.cmd ci --no-fund --no-audit --ignore-scripts
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
node editor\servidor.js --abrir
if errorlevel 1 pause
