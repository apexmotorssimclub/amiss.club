# 🐳 Docker развертывание AMSC на Windows Server

## 🚀 Быстрый старт

### 1. Установка Docker Desktop на Windows Server
```bash
# Скачать и установить Docker Desktop for Windows
# https://www.docker.com/products/docker-desktop/

# Или установить Docker Engine через PowerShell (для Server Core)
Install-Module -Name DockerMsftProvider -Repository PSGallery -Force
Install-Package -Name docker -ProviderName DockerMsftProvider
Restart-Computer -Force
```

### 2. Клонирование проекта
```bash
git clone <your-repository> amsc-project
cd amsc-project
```

### 3. Подготовка данных
```bash
# Убедиться что папка ac_result содержит JSON файлы AC/ACC
# Создать базу данных (если её нет)
mkdir data
```

### 4. Запуск через Docker Compose
```bash
# Сборка и запуск всех сервисов
docker-compose up -d --build

# Просмотр логов
docker-compose logs -f

# Проверка статуса
docker-compose ps
```

## 📋 Доступ к приложению

После запуска:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000  
- **API Documentation**: http://localhost:8000/docs

## 🛠 Управление сервисами

### Основные команды:
```bash
# Запуск сервисов
docker-compose up -d

# Остановка сервисов
docker-compose down

# Перестройка и запуск
docker-compose up -d --build

# Просмотр логов
docker-compose logs -f [service-name]

# Перезапуск конкретного сервиса
docker-compose restart backend
docker-compose restart frontend
```

### Обновление данных:
```bash
# Остановить backend
docker-compose stop backend

# Запустить импорт данных
docker-compose exec backend python ac_data_importer.py

# Запустить backend
docker-compose start backend
```

## 🔧 Конфигурация

### Переменные окружения
Создайте файл `.env`:
```env
# Backend
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000

# Frontend  
FRONTEND_PORT=3000
NEXT_PUBLIC_AC_API_BASE=http://localhost:8000

# Production settings
NODE_ENV=production
PYTHONUNBUFFERED=1
```

### Volumes (постоянные данные)
- `./ac_result` → `/app/ac_result` (JSON файлы AC/ACC)
- `./ac_results.db` → `/app/ac_results.db` (база данных SQLite)
- `./data` → `/app/data` (дополнительные данные)

## 🌐 Production развертывание

### С Nginx (рекомендуется)
```bash
# Запуск с Nginx reverse proxy
docker-compose --profile production up -d
```

### Настройка портов
В `docker-compose.yml` измените порты:
```yaml
services:
  frontend:
    ports:
      - "80:3000"  # HTTP
  backend:
    ports:
      - "8080:8000"  # API
```

## 🔒 Безопасность

### Firewall правила:
```powershell
# Открыть только необходимые порты
New-NetFirewallRule -DisplayName "AMSC HTTP" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
New-NetFirewallRule -DisplayName "AMSC API" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
```

### SSL/HTTPS (опционально):
1. Получить SSL сертификаты
2. Поместить в папку `./ssl/`
3. Раскомментировать HTTPS блок в `nginx.conf`
4. Перезапустить: `docker-compose restart nginx`

## 📊 Мониторинг

### Проверка здоровья сервисов:
```bash
# Статус контейнеров
docker-compose ps

# Использование ресурсов
docker stats

# Логи ошибок
docker-compose logs --tail=50 backend
docker-compose logs --tail=50 frontend
```

### Автоматическое обновление данных:
Создать задачу в Task Scheduler:
```bash
# Программа: docker-compose
# Аргументы: exec backend python ac_data_importer.py  
# Рабочая папка: C:\amsc-project
# Расписание: каждые 15 минут
```

## 🚨 Устранение проблем

### Частые проблемы:

1. **Контейнер не запускается**
```bash
docker-compose logs backend
docker-compose logs frontend
```

2. **Порты заняты**
```bash
# Найти процесс
netstat -ano | findstr :3000
# Остановить процесс
taskkill /F /PID <PID>
```

3. **База данных заблокирована**
```bash
docker-compose down
docker-compose up -d
```

4. **Проблемы с сетью**
```bash
docker network ls
docker network prune
```

## 💾 Резервное копирование

### Автоматический backup:
```bash
# Создать скрипт backup.bat
docker-compose exec backend cp ac_results.db /app/data/backup_$(date +%Y%m%d_%H%M%S).db
```

### Восстановление:
```bash
# Остановить сервисы
docker-compose down

# Восстановить БД
copy backup_20240101_120000.db ac_results.db

# Запустить сервисы  
docker-compose up -d
```

## 🔄 Обновление приложения

```bash
# Получить последние изменения
git pull origin main

# Пересобрать и запустить
docker-compose down
docker-compose up -d --build

# Проверить статус
docker-compose ps
```

---

## ✅ Преимущества Docker развертывания:

- ✅ **Простая установка** - только Docker нужен
- ✅ **Изолированная среда** - не влияет на систему  
- ✅ **Легкое масштабирование** - можно запустить несколько экземпляров
- ✅ **Автоматический перезапуск** - при сбоях и перезагрузке сервера
- ✅ **Простое обновление** - одна команда
- ✅ **Откат изменений** - быстро вернуться к предыдущей версии

**🎯 Результат: Полностью рабочий AMSC портал доступен по адресу http://server-ip:3000**
