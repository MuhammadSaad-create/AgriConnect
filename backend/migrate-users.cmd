@echo off
setlocal
cd /d "%~dp0"
if not exist "package.json" goto wrongfolder
if not exist ".env" goto wrongfolder
if not exist "src\users\entities\user.entity.ts" goto wrongfolder
if not exist "node_modules\.bin\typeorm.cmd" goto wrongfolder
findstr /C:"class User" "src\users\entities\user.entity.ts" >nul
if errorlevel 1 (
  echo Save File 11 user.entity.ts first. No migration has run.
  exit /b 1
)
echo Building AgriConnect...
call npm run build
if errorlevel 1 exit /b 1
set "DS=dist\database\data-source.js"
if not exist "%DS%" set "DS=dist\src\database\data-source.js"
if not exist "%DS%" (
  echo Compiled data source missing. Inspect dist and tsconfig.build.json.
  exit /b 1
)
echo Applying the users migration using the backend database configuration...
call node_modules\.bin\typeorm.cmd migration:run -d "%DS%"
if errorlevel 1 exit /b 1
call node_modules\.bin\typeorm.cmd migration:show -d "%DS%"
if errorlevel 1 exit /b 1
exit /b 0

:wrongfolder
echo Place this script next to backend package.json, .env, node_modules and src.
exit /b 1
