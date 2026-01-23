@echo off
title ASHRAYE AUTO-SYNC WATCHER
color 0A

echo =====================================================
echo   ASHRAYE LIVE SYNC IS ACTIVE
echo   (Checking for changes every 60 seconds...)
echo =====================================================

:loop
:: 1. Check for changes quietly
git add .
git diff-index --quiet HEAD

:: 2. If ErrorLevel is 1, it means there are changes
if %errorlevel% neq 0 (
    echo.
    echo [DETECTED] Changes found at %time%
    echo [ACTION] Pushing to GitHub...
    
    :: Commit and Push
    git commit -m "Auto-save: %date% %time%"
    git push origin main
    
    echo [SUCCESS] Code secured in cloud.
    echo -----------------------------------------------------
)

:: 3. Wait for 60 seconds
timeout /t 60 /nobreak >nul
goto loop
