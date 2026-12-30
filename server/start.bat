@echo off
rem Updates the app code, rebuilds the engine, and runs the server. Keeps it running if it stops.
cd /d "%~dp0.."
:loop
rem Pull this branch, then merge the main app (every release) on top of it. A merge that would touch local edits is refused and the old code keeps running.
git -c user.name="LT server" -c user.email="server@localhost" pull --no-rebase --no-edit
git -c user.name="LT server" -c user.email="server@localhost" pull --no-rebase --no-edit origin main
call npm ci --no-audit --no-fund
node tools/build-engine.mjs
node --import ./server/register.mjs server/index.mjs
echo Server stopped, restarting in 10 seconds...
timeout /t 10 /nobreak >nul
goto loop
