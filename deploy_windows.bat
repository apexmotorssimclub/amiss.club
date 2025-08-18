@echo off
echo ================================================
echo      AMSC - Windows Deployment Script
echo ================================================
echo.

REM Проверка прав администратора
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Запустите скрипт от имени администратора!
    pause
    exit /b 1
)

echo [1/8] Проверка системных требований...
python --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Python не установлен! Скачайте с https://www.python.org/
    pause
    exit /b 1
)

node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Node.js не установлен! Скачайте с https://nodejs.org/
    pause
    exit /b 1
)

echo [2/8] Создание виртуального окружения Python...
if not exist "venv" (
    python -m venv venv
)

echo [3/8] Активация окружения и установка зависимостей...
call venv\Scripts\activate.bat
pip install --upgrade pip
pip install -r requirements.txt
pip install python-multipart aiofiles

echo [4/8] Установка зависимостей Frontend...
cd DB_front_3.0
call npm install
if %errorLevel% neq 0 (
    echo ERROR: Ошибка установки npm пакетов!
    pause
    exit /b 1
)

echo [5/8] Сборка Frontend...
call npm run build
if %errorLevel% neq 0 (
    echo ERROR: Ошибка сборки Frontend!
    pause
    exit /b 1
)

cd ..

echo [6/8] Импорт данных в базу...
if exist "ac_result" (
    python ac_data_importer.py
    if %errorLevel% neq 0 (
        echo WARNING: Ошибка импорта данных, но продолжаем...
    )
) else (
    echo WARNING: Папка ac_result не найдена, пропускаем импорт данных
)

echo [7/8] Установка PM2 для управления процессами...
call npm install -g pm2 >nul 2>&1

echo [8/8] Настройка Windows Firewall...
netsh advfirewall firewall add rule name="AMSC Backend" dir=in action=allow protocol=TCP localport=8000 >nul 2>&1
netsh advfirewall firewall add rule name="AMSC Frontend" dir=in action=allow protocol=TCP localport=3000 >nul 2>&1

echo.
echo ================================================
echo          Развертывание завершено!
echo ================================================
echo.
echo Для запуска сервисов используйте:
echo   start_services.bat
echo.
echo Доступ к приложению:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo.
pause
