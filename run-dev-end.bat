@echo off
setlocal EnableExtensions

cd /d "%~dp0"

set "COMPOSE=docker compose --env-file .env -f infra/compose/docker-compose.yml"

echo Stopping Bub Bots local stack...
echo.

docker info >nul 2>&1
if errorlevel 1 (
	echo - Docker Desktop is not running, so Bub Bots is already stopped.
	exit /b 0
)

if not exist ".env" (
	echo [ERROR] .env is missing; cannot target the Bub Bots Compose stack.
	exit /b 1
)

rem "down" WITHOUT -v: containers are removed, data volumes (database, computers) are kept.
%COMPOSE% down
if errorlevel 1 (
	echo [ERROR] docker compose down reported an error.
	exit /b 1
)

echo.
echo Bub Bots stop request completed. Data volumes were kept.
rem Never add -v here, and never kill PIDs on web/API ports: that would hit Docker Desktop itself.
exit /b 0