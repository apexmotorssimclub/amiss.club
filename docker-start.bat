@echo off
echo ================================================
echo       AMSC - Docker запуск
echo ================================================
echo.

echo Проверка Docker...
docker --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Docker не установлен!
    echo Скачайте Docker Desktop: https://www.docker.com/products/docker-desktop/
    pause
    exit /b 1
)

echo [1/3] Остановка существующих контейнеров...
docker-compose down >nul 2>&1

echo [2/3] Сборка и запуск сервисов...
docker-compose up -d --build

if %errorLevel% neq 0 (
    echo ERROR: Ошибка запуска сервисов!
    docker-compose logs
    pause
    exit /b 1
)

echo [3/3] Проверка статуса сервисов...
timeout /t 5 /nobreak >nul
docker-compose ps

echo.
echo ================================================
echo           Сервисы запущены!
echo ================================================
echo.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
echo Для просмотра логов: docker-compose logs -f
echo Для остановки:      docker-compose down
echo.
pause
