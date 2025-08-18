@echo off
echo ================================================
echo    AMSC - Подготовка к копированию на сервер
echo ================================================
echo.

set PROJECT_NAME=amsc-project-ready
set CURRENT_DIR=%cd%

echo [1/5] Создание папки для копирования...
if exist "%PROJECT_NAME%" rmdir /s /q "%PROJECT_NAME%"
mkdir "%PROJECT_NAME%"

echo [2/5] Копирование основных файлов...
copy "app.py" "%PROJECT_NAME%\" >nul
copy "ac_data_importer.py" "%PROJECT_NAME%\" >nul
copy "requirements.txt" "%PROJECT_NAME%\" >nul
copy "ac_database_schema.sql" "%PROJECT_NAME%\" >nul
copy "docker-compose.yml" "%PROJECT_NAME%\" >nul
copy "Dockerfile.backend" "%PROJECT_NAME%\" >nul
copy "nginx.conf" "%PROJECT_NAME%\" >nul
copy "*.bat" "%PROJECT_NAME%\" >nul
copy "*.md" "%PROJECT_NAME%\" >nul

echo [3/5] Копирование Frontend...
xcopy /E /I "DB_front_3.0" "%PROJECT_NAME%\DB_front_3.0" /EXCLUDE:exclude_list.txt >nul 2>&1

echo [4/5] Копирование данных (если есть)...
if exist "ac_result" (
    xcopy /E /I "ac_result" "%PROJECT_NAME%\ac_result" >nul
    echo Данные AC/ACC скопированы
) else (
    echo Папка ac_result не найдена - создаем пустую
    mkdir "%PROJECT_NAME%\ac_result"
)

if exist "ac_results.db" (
    copy "ac_results.db" "%PROJECT_NAME%\" >nul
    echo База данных скопирована
) else (
    echo База данных не найдена - будет создана на сервере
)

echo [5/5] Создание архива...
powershell -command "Compress-Archive -Path '%PROJECT_NAME%\*' -DestinationPath '%PROJECT_NAME%.zip' -Force"

if exist "%PROJECT_NAME%.zip" (
    echo.
    echo ================================================
    echo         Подготовка завершена!
    echo ================================================
    echo.
    echo Создан архив: %PROJECT_NAME%.zip
    echo Размер архива:
    dir "%PROJECT_NAME%.zip" | find ".zip"
    echo.
    echo Теперь можете:
    echo 1. Загрузить %PROJECT_NAME%.zip на файлообменник
    echo 2. Скачать на Windows Server
    echo 3. Распаковать в C:\amsc-project\
    echo 4. Запустить docker-start.bat
    echo.
) else (
    echo ERROR: Не удалось создать архив!
)

echo Нажмите любую клавишу для выхода...
pause >nul
