@echo off
setlocal EnableExtensions

cd /d "%~dp0"

set "COMPOSE=docker compose --env-file .env -f infra/compose/docker-compose.yml"

where docker >nul 2>&1
if errorlevel 1 (
	echo [ERROR] Docker is not on PATH. Install Docker Desktop and reopen this window.
	pause
	exit /b 1
)

echo Running preflight checks...

docker info >nul 2>&1
if errorlevel 1 (
	echo [ERROR] Docker Desktop is not running. Start it, wait for "Engine running", then rerun.
	pause
	exit /b 1
)

if not exist "infra\compose\docker-compose.yml" (
	echo [ERROR] infra\compose\docker-compose.yml is missing. Run this script from the repository root.
	pause
	exit /b 1
)

if not exist ".env" (
	echo [ERROR] .env is missing. Do not recreate it by hand; restore it from backup.
	pause
	exit /b 1
)

findstr /b /c:"SANDBOX_SUPERVISOR_TOKEN=" .env | findstr /r /c:"=..*" >nul 2>&1
if errorlevel 1 (
	echo [ERROR] SANDBOX_SUPERVISOR_TOKEN is empty in .env; the supervisor will not start.
	pause
	exit /b 1
)

findstr /b /c:"OPENROUTER_API_KEY=" .env | findstr /r /c:"=..*" >nul 2>&1
if errorlevel 1 (
	echo [INFO] No deployment-wide model key; connect a model in Bub Bots onboarding or settings.
) else (
	echo [OK] Deployment-wide OpenRouter key present.
)

set "HOST_API_PORT=3301"
set "HOST_WEB_PORT=3300"
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
	if /i "%%~A"=="BUBBOTS_MAIN_API_PORT" if not "%%~B"=="" set "HOST_API_PORT=%%~B"
	if /i "%%~A"=="BUBBOTS_MAIN_WEB_PORT" if not "%%~B"=="" set "HOST_WEB_PORT=%%~B"
	if /i "%%~A"=="BUBBOTS_API_PORT" if not "%%~B"=="" set "HOST_API_PORT=%%~B"
	if /i "%%~A"=="BUBBOTS_WEB_PORT" if not "%%~B"=="" set "HOST_WEB_PORT=%%~B"
)

rem Warn only if something OTHER than Bub Bots already holds the ports.
%COMPOSE% ps -q --status running api 2>nul | findstr . >nul 2>&1
if errorlevel 1 (
	for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%HOST_API_PORT% " ^| findstr "LISTENING"') do (
		echo [WARN] Port %HOST_API_PORT% is already in use by PID %%a. Bub Bots API needs it.
	)
)
%COMPOSE% ps -q --status running web 2>nul | findstr . >nul 2>&1
if errorlevel 1 (
	for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%HOST_WEB_PORT% " ^| findstr "LISTENING"') do (
		echo [WARN] Port %HOST_WEB_PORT% is already in use by PID %%a. Bub Bots web needs it.
	)
)

set "START_TIME=%TIME%"
echo Starting Bub Bots local stack at: %START_TIME%
echo.

echo [1/2] Starting containers (postgres, computer, data-init, migrate, supervisor, api, worker, web)...
%COMPOSE% up -d --wait
if errorlevel 1 (
	echo [ERROR] Stack did not become healthy. Showing status and recent API logs:
	%COMPOSE% ps -a
	%COMPOSE% logs --tail 40 api
	pause
	exit /b 1
)

echo [2/2] Checking API health...
set "HEALTH_OK=0"
for /L %%i in (1,1,30) do (
	curl.exe -s http://127.0.0.1:%HOST_API_PORT%/internal/health | findstr /c:"\"ok\":true" >nul 2>&1
	if not errorlevel 1 (
		set "HEALTH_OK=1"
		goto :health_done
	)
	rem ping delay works when stdin is redirected; timeout.exe does not
	ping -n 3 127.0.0.1 >nul
)

:health_done
if "%HEALTH_OK%"=="0" (
	echo [WARN] /internal/health did not report ok:true within ~60 seconds.
) else (
	echo [OK] API healthy.
)
curl.exe -s http://127.0.0.1:%HOST_API_PORT%/internal/health | findstr /c:"\"sandbox\":\"docker\"" >nul 2>&1
if errorlevel 1 (
	echo [WARN] Health does not report sandbox "docker"; check SANDBOX_PROVIDER and the supervisor.
)

echo.
echo Bub Bots started at %START_TIME%.
echo - Web app: http://127.0.0.1:%HOST_WEB_PORT%
echo - API health: http://127.0.0.1:%HOST_API_PORT%/internal/health
echo - Logs: %COMPOSE% logs -f api worker
echo.
echo To stop: run-dev-end.bat  ^|  To restart: run-dev-restart.bat
echo.

ping -n 3 127.0.0.1 >nul
exit /b 0