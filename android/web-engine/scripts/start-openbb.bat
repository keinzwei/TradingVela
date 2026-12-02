@echo off
title TradingVela v1.2 — OpenBB Multi-Source Data Server
echo ============================================================
echo   TradingVela v1.2 — Starting OpenBB Platform API Server
echo   Endpoint: http://127.0.0.1:6900
echo ============================================================
echo.

where openbb-api >nul 2>nul
if %ERRORLEVEL%==0 (
  echo [INFO] Launching official OpenBB Platform API (openbb-api)...
  openbb-api --host 127.0.0.1 --port 6900
  goto :end
)

where python >nul 2>nul
if %ERRORLEVEL%==0 (
  echo [INFO] Launching TradingVela OpenBB Python Bridge...
  python "%~dp0openbb_bridge.py" --host 127.0.0.1 --port 6900
  goto :end
)

echo [ERROR] Neither openbb-api nor Python was found in PATH.
echo Please install Python 3.10+ and run: pip install openbb
pause

:end
