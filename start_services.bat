@echo off
echo ================================================
echo         AMSC - Запуск сервисов
echo ================================================
echo.

echo [1/4] Активация Python окружения...
call venv\Scripts\activate.bat

echo [2/4] Запуск Backend API (порт 8000)...
start "AMSC Backend" cmd /c "venv\Scripts\python.exe -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload"

echo [3/4] Ожидание запуска Backend...
timeout /t 5 /nobreak >nul

echo [4/4] Запуск Frontend (порт 3000)...
cd DB_front_3.0
start "AMSC Frontend" cmd /c "npm run dev"

echo.
echo ================================================
echo           Сервисы запущены!
echo ================================================
echo.
echo Backend:  http://localhost:8000 (FastAPI)
echo Frontend: http://localhost:3000 (Next.js)
echo API Docs: http://localhost:8000/docs
echo.
echo Для остановки закройте окна терминалов или используйте:
echo   stop_services.bat
echo.
echo Нажмите любую клавишу для выхода...
pause >nul
