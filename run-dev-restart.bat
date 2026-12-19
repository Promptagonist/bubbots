@echo off
setlocal EnableExtensions

cd /d "%~dp0"

echo Restarting Bub Bots local stack...
echo.

call "%~dp0run-dev-end.bat"
if errorlevel 1 (
	echo [ERROR] Failed to stop Bub Bots local stack; aborting restart.
	exit /b 1
)
echo.
echo Waiting briefly before relaunch...
rem ping delay works when stdin is redirected; timeout.exe does not
ping -n 4 127.0.0.1 >nul
echo.
call "%~dp0run-dev.bat"
exit /b %ERRORLEVEL%