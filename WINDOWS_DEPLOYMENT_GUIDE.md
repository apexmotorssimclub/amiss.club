# 🚀 Руководство по развертыванию AMSC на Windows Server

## 📋 Обзор архитектуры

Проект состоит из:
- **Backend API (Python FastAPI)** - порт 8000
- **Frontend (Next.js)** - порт 3000  
- **База данных SQLite** - локальные файлы
- **JSON данные AC/ACC** - папки с результатами

## 🛠 Требования к системе

### Windows Server требования:
- Windows Server 2019/2022 или Windows 10/11
- Минимум 4GB RAM, рекомендуется 8GB+
- 50GB свободного места на диске
- Интернет соединение для установки зависимостей

### Необходимое ПО:
1. **Python 3.9+** (рекомендуется 3.11)
2. **Node.js 18+** (рекомендуется LTS версия)
3. **Git** (для клонирования репозитория)

## 📦 Установка зависимостей

### 1. Установка Python
```bash
# Скачать с https://www.python.org/downloads/
# Во время установки обязательно поставить галочку "Add Python to PATH"
python --version
pip --version
```

### 2. Установка Node.js
```bash
# Скачать с https://nodejs.org/
# Выбрать LTS версию
node --version
npm --version
```

### 3. Установка Git
```bash
# Скачать с https://git-scm.com/download/win
git --version
```

## 📁 Развертывание проекта

### 1. Клонирование репозитория
```bash
# В PowerShell или Command Prompt
cd C:\
git clone <your-repository-url> amsc-project
cd amsc-project
```

### 2. Настройка Backend (Python FastAPI)
```bash
# Создание виртуального окружения
python -m venv venv

# Активация окружения
venv\Scripts\activate

# Установка зависимостей
pip install -r requirements.txt

# Дополнительные зависимости для Windows
pip install python-multipart aiofiles
```

### 3. Настройка Frontend (Next.js)
```bash
cd DB_front_3.0
npm install
npm run build
```

### 4. Подготовка данных
```bash
# Убедиться что папки ac_result содержат JSON файлы
# Запустить импорт данных
cd ..
python ac_data_importer.py
```

## 🚀 Запуск сервисов

### Вариант 1: Ручной запуск (для тестирования)

#### Backend:
```bash
# В первом терминале
cd C:\amsc-project
venv\Scripts\activate
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

#### Frontend:
```bash
# Во втором терминале
cd C:\amsc-project\DB_front_3.0
npm run dev
```

### Вариант 2: Автоматический запуск (рекомендуется)

Создадим Windows Service или используем PM2:

#### Установка PM2 (Process Manager):
```bash
npm install -g pm2
npm install -g pm2-windows-service

# Установка PM2 как Windows Service
pm2-service-install
```

#### Создание конфигурации PM2:
```json
{
  "apps": [
    {
      "name": "amsc-backend",
      "script": "C:\\amsc-project\\venv\\Scripts\\python.exe",
      "args": ["-m", "uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"],
      "cwd": "C:\\amsc-project",
      "instances": 1,
      "autorestart": true,
      "watch": false,
      "max_memory_restart": "1G",
      "env": {
        "NODE_ENV": "production"
      }
    },
    {
      "name": "amsc-frontend",
      "script": "npm",
      "args": ["start"],
      "cwd": "C:\\amsc-project\\DB_front_3.0",
      "instances": 1,
      "autorestart": true,
      "watch": false,
      "max_memory_restart": "1G",
      "env": {
        "NODE_ENV": "production",
        "PORT": "3000"
      }
    }
  ]
}
```

#### Запуск через PM2:
```bash
# Сохранить конфигурацию как ecosystem.config.js
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 🌐 Настройка сети и доступа

### 1. Открытие портов в Windows Firewall
```powershell
# Открыть PowerShell как администратор
New-NetFirewallRule -DisplayName "AMSC Backend" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
New-NetFirewallRule -DisplayName "AMSC Frontend" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

### 2. Настройка IIS (опционально)
Если нужно использовать IIS как reverse proxy:
- Установить IIS с модулем URL Rewrite
- Настроить проксирование на localhost:3000

## 📊 Мониторинг и логи

### PM2 команды:
```bash
pm2 status          # Статус всех процессов
pm2 logs            # Просмотр логов
pm2 restart all     # Перезапуск всех процессов
pm2 stop all        # Остановка всех процессов
pm2 delete all      # Удаление всех процессов
```

### Логи приложений:
- Backend логи: `pm2 logs amsc-backend`
- Frontend логи: `pm2 logs amsc-frontend`
- Системные логи: Event Viewer

## 🔧 Обслуживание

### Обновление данных:
```bash
# Остановить backend
pm2 stop amsc-backend

# Запустить импорт новых данных
cd C:\amsc-project
venv\Scripts\activate
python ac_data_importer.py

# Запустить backend
pm2 start amsc-backend
```

### Резервное копирование:
```bash
# Создать backup базы данных
copy ac_results.db ac_results_backup_%date%.db

# Создать backup конфигурации
xcopy /E /I C:\amsc-project C:\backup\amsc-%date%
```

## 🚨 Устранение проблем

### Частые проблемы:

1. **Порт уже занят**
```bash
netstat -ano | findstr :8000
taskkill /F /PID <PID>
```

2. **Python модули не найдены**
```bash
# Убедиться что виртуальное окружение активно
venv\Scripts\activate
pip list
```

3. **Node.js ошибки**
```bash
# Очистить кэш npm
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

4. **База данных заблокирована**
```bash
# Остановить все процессы использующие БД
pm2 stop all
# Проверить блокировку файла
```

## 📞 Поддержка

При возникновении проблем:
1. Проверить логи PM2: `pm2 logs`
2. Проверить статус процессов: `pm2 status`
3. Проверить доступность портов: `netstat -an | findstr :8000`
4. Проверить Event Viewer для системных ошибок

## 🔄 Автоматическое обновление

Создать задачу в Task Scheduler для автоматического обновления данных:
- Запуск: `C:\amsc-project\venv\Scripts\python.exe`
- Аргументы: `ac_data_importer.py`
- Рабочая папка: `C:\amsc-project`
- Расписание: каждые 15 минут

---

**🏁 После успешного развертывания:**
- Frontend доступен по адресу: `http://server-ip:3000`
- Backend API доступен по адресу: `http://server-ip:8000`
- Документация API: `http://server-ip:8000/docs`
