@echo off
setlocal
cd /d "%~dp0"

:MENU
cls
echo Choose an option:
echo ==========================
echo 1. Setup Server
echo 2. Start Server
echo 3. Exit
set "choice="
set /p "choice=Enter your choice: "

if "%choice%"=="1" goto SETUP_SERVER
if "%choice%"=="2" goto START_SERVER
if "%choice%"=="3" exit /b 0
goto MENU

:SETUP_SERVER
cls
echo ==========================
echo Setup Server
echo ==========================
where node >nul 2>&1 || (
    echo Node.js was not found. Install Node.js 24 or later and try again.
    goto FAILED
)
for /f %%v in ('node -p "process.versions.node.split('.')[0]"') do set "NODE_MAJOR=%%v"
echo Node.js version: & node --version
if %NODE_MAJOR% LSS 24 echo Warning: Node.js 24 or later is required.
echo.
echo npm version: & call npm --version
echo.
pause
cls
echo Installing...
call npm install || goto FAILED
echo.
echo Building...
call npm run build || goto FAILED
echo.

if exist ".env" (
    echo .env already exists. Skipping copy.
) else (
    if not exist ".env.template" (
        echo .env.template not found. Please check the setup.
        goto FAILED
    )
    echo .env does not exist. Copying .env.template to .env...
    copy ".env.template" ".env" >nul || goto FAILED
    echo .env.template copied to .env successfully.
)

echo.
echo Server setup completed.
pause
goto MENU

:START_SERVER
if not exist "dist\main.js" (
    echo The server has not been built yet. Run Setup Server first.
    pause
    goto MENU
)
start "Xenia Web Services" cmd /k "npm run start"
exit /b 0

:FAILED
echo.
echo Setup failed. See the errors above.
pause
goto MENU
