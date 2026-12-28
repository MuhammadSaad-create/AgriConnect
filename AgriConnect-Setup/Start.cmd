@echo off
setlocal
cd /d "%~dp0"
if not exist "..\backend\package-lock.json" goto wrong
if not exist "..\frontend\package-lock.json" goto wrong
if not exist "..\frontend\src\pages\transporter\DeliveryHistory.jsx" echo Warning: File 154 missing. Please check you picked the final copy.
docker info >nul 2>&1 || goto engine
set "ACDIR=%LOCALAPPDATA%\AgriConnectWinLocal"
set "ACENV=%ACDIR%\docker.env"
if not exist "%ACDIR%" mkdir "%ACDIR%"
if not exist "%ACENV%" powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $r=[Security.Cryptography.RandomNumberGenerator]::Create(); function New-Key { $b=New-Object byte[] 32; $r.GetBytes($b); [BitConverter]::ToString($b).Replace('-','') }; Set-Content -LiteralPath $env:ACENV -Encoding ASCII -Value @(('AC_DB_PASSWORD='+(New-Key)),('AC_JWT_SECRET='+(New-Key))); $r.Dispose()"
if not exist "%ACENV%" goto failed
echo Building AgriConnect. Keep Docker Desktop running.
set COMPOSE_PARALLEL_LIMIT=1
docker compose --env-file "%ACENV%" -f compose.yaml up --build -d --wait --wait-timeout 240
if errorlevel 1 goto failed
docker compose --env-file "%ACENV%" -f compose.yaml exec -T backend node --input-type=module < admin.mjs
if errorlevel 1 goto failed
powershell.exe -NoProfile -Command "for($i=0;$i -lt 15;$i++){try{if((Invoke-RestMethod 'http://127.0.0.1:8080/api/health' -TimeoutSec 3).success){exit 0}}catch{}; Start-Sleep 2};exit 1"
if errorlevel 1 goto failed
echo Save the generated password privately before closing. Existing admin passwords are unchanged.
echo AgriConnect is available at http://localhost:8080
start "" "http://localhost:8080"
pause
exit /b 0
:wrong
echo Move AgriConnect-Setup beside backend and frontend. Check both contain package-lock.json.
pause
exit /b 1
:engine
echo Open Docker Desktop and wait for Engine running, then try again.
pause
exit /b 1
:failed
echo Startup failed. Check the first error above.
docker compose --env-file "%ACENV%" -f compose.yaml logs --tail 12 backend frontend
pause
exit /b 1
