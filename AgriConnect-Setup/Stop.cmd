@echo off
cd /d "%~dp0"
docker compose --env-file "%LOCALAPPDATA%\AgriConnectWinLocal\docker.env" -f compose.yaml stop
pause
