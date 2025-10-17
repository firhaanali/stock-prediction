@echo off
echo.
echo ====================================
echo   StockVision Backend Restart Tool
echo ====================================
echo.

echo [1/3] Killing all Python processes...
taskkill /F /IM python.exe /T >nul 2>&1
taskkill /F /IM pythonw.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Checking port 5001...
netstat -ano | findstr :5001 >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Port 5001 is still occupied. Force killing...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5001') do (
        taskkill /F /PID %%a >nul 2>&1
    )
    timeout /t 1 /nobreak >nul
) else (
    echo Port 5001 is free!
)

echo [3/3] Starting Flask backend...
echo.
echo ====================================
echo   Backend is starting...
echo ====================================
echo.

cd /d "%~dp0"
python app.py

pause
