@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22.12 or newer and npm, then run StudyFlow again.
  pause
  exit /b 1
)
for /f "delims=" %%V in ('node -p "require('./package.json').version"') do set "VERSION=%%V"
where npm >nul 2>&1
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm enabled.
  pause
  exit /b 1
)
set "ACTION=%~1"
if "%ACTION%"=="" set "ACTION=desktop"
if "%ACTION%"=="install" goto install
if "%ACTION%"=="desktop" goto desktop
if not exist node_modules (
  echo First launch: installing StudyFlow dependencies...
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
if "%ACTION%"=="dev" goto dev
if "%ACTION%"=="check" goto check
if "%ACTION%"=="build" goto build
if "%ACTION%"=="package" goto package
echo StudyFlow %VERSION% helper
echo Usage: studyflow.bat [install^|desktop^|dev^|check^|build^|package]
echo Default: desktop - builds and opens Electron, no second server required.
pause
exit /b 1
:install
call npm ci --no-audit --no-fund
if errorlevel 1 goto failed
exit /b 0
:desktop
call npm start
if errorlevel 1 goto failed
exit /b 0
:dev
call npm run dev
if errorlevel 1 goto failed
exit /b 0
:check
call npm run typecheck
if errorlevel 1 goto failed
exit /b 0
:build
call npm run build
if errorlevel 1 goto failed
exit /b 0
:package
call npm run dist:win
if errorlevel 1 goto failed
exit /b 0
:failed
echo.
echo StudyFlow could not complete this command. Please read the error above.
pause
exit /b 1
