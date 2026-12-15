@echo off
rem Updates the app code, rebuilds the engine, and runs the server. Keeps it running if it stops.
cd /d "%~dp0.."
:loop
git pull --ff-only origin main
call npm ci --no-audit --no-fund
node tools/build-engine.mjs
node --import ./server/register.mjs server/index.mjs
echo Server stopped, restarting in 10 seconds...
timeout /t 10 /nobreak >nul
goto loop
