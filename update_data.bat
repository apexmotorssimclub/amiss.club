@echo off
echo ================================================
echo      AMSC - Обновление данных
echo ================================================
echo.

echo [1/3] Активация Python окружения...
call venv\Scripts\activate.bat

echo [2/3] Остановка Backend для безопасного обновления БД...
taskkill /f /im python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [3/3] Запуск импорта данных...
if exist "ac_result" (
    python ac_data_importer.py
    if %errorLevel% equ 0 (
        echo Данные успешно обновлены!
    ) else (
        echo ОШИБКА: Не удалось обновить данные!
    )
) else (
    echo ОШИБКА: Папка ac_result не найдена!
)

echo.
echo ================================================
echo        Обновление данных завершено!
echo ================================================
echo.
echo Для перезапуска сервисов используйте:
echo   start_services.bat
echo.
pause
