@echo off
echo ================================================
echo      AMSC - Обновление данных
echo ================================================
echo.

echo [1/3] Остановка backend сервиса...
docker-compose stop backend

echo [2/3] Запуск импорта данных...
docker-compose run --rm backend python ac_data_importer.py

if %errorLevel% neq 0 (
    echo ERROR: Ошибка импорта данных!
    pause
    exit /b 1
)

echo [3/3] Запуск backend сервиса...
docker-compose start backend

echo.
echo ================================================
echo         Данные успешно обновлены!
echo ================================================
echo.
pause
