@echo off
setlocal enabledelayedexpansion
title Capital Fintech App - Server & Client
cd /d "%~dp0"

echo ========================================================
echo    Capital Fintech - Mobile & Desktop App Launcher
echo ========================================================
echo.

set TAILSCALE_IP=
where tailscale >nul 2>&1
if %ERRORLEVEL% equ 0 (
    for /f "tokens=*" %%i in ('tailscale ip -4 2^>nul') do set TAILSCALE_IP=%%i
)

echo [1] Desktop Local Access:
echo     http://localhost:5173
echo.
echo [2] Mobile Phone Access (Same Wi-Fi):
echo     http://192.168.7.24:5173
echo.
if defined TAILSCALE_IP (
    echo [3] Private Encrypted Tailscale VPN URL:
    echo     http://!TAILSCALE_IP!:5173
    echo.
)

echo --------------------------------------------------------
echo Starting Backend (port 3001) and Vite Frontend (port 5173)...
echo Keep this window open while using the app.
echo --------------------------------------------------------
echo.

call npm.cmd run dev
pause
