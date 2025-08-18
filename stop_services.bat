@echo off
echo ================================================
echo        AMSC - Остановка сервисов
echo ================================================
echo.

echo [1/3] Остановка процессов Python (uvicorn)...
taskkill /f /im python.exe >nul 2>&1
taskkill /f /im uvicorn.exe >nul 2>&1

echo [2/3] Остановка процессов Node.js...
taskkill /f /im node.exe >nul 2>&1

echo [3/3] Закрытие окон терминалов...
taskkill /f /fi "WindowTitle eq AMSC Backend*" >nul 2>&1
taskkill /f /fi "WindowTitle eq AMSC Frontend*" >nul 2>&1

echo.
echo ================================================
echo          Все сервисы остановлены!
echo ================================================
echo.
pause
