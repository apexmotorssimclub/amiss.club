# ✅ Чек-лист развертывания AMSC на Windows Server

## 📋 Подготовка (на вашем компьютере)

### Вариант A: Через Git (рекомендуется)
- [ ] Создать репозиторий на GitHub/GitLab
- [ ] Загрузить проект: `git push origin main`
- [ ] Записать URL репозитория

### Вариант B: Через ZIP архив  
- [ ] Запустить `prepare_for_transfer.bat`
- [ ] Загрузить `amsc-project-ready.zip` на файлообменник
- [ ] Скопировать ссылку для скачивания

---

## 🖥 Установка на Windows Server

### 1. Подготовка сервера
- [ ] Установить Docker Desktop: https://www.docker.com/products/docker-desktop/
- [ ] Перезагрузить сервер после установки
- [ ] Открыть PowerShell от имени администратора

### 2. Копирование проекта

#### Через Git:
```bash
cd C:\
git clone https://github.com/your-username/amsc-project.git
cd amsc-project
```

#### Через ZIP:
```bash
# Скачать amsc-project-ready.zip
# Распаковать в C:\amsc-project\
cd C:\amsc-project
```

### 3. Настройка данных
- [ ] Скопировать JSON файлы AC/ACC в папку `ac_result\`
- [ ] Создать папку `data\` (если её нет)

### 4. Запуск
```bash
# Простой способ
docker-start.bat

# Или через командную строку
docker-compose up -d --build
```

---

## 🌐 Проверка работы

### Проверить доступность:
- [ ] Frontend: http://server-ip:3000
- [ ] Backend: http://server-ip:8000  
- [ ] API Docs: http://server-ip:8000/docs

### Проверить данные:
- [ ] Открыть AC Лидерборд
- [ ] Открыть AC История заездов
- [ ] Проверить фильтры и поиск

---

## 🔧 Настройка сети

### Открыть порты в Firewall:
```powershell
New-NetFirewallRule -DisplayName "AMSC Frontend" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
New-NetFirewallRule -DisplayName "AMSC Backend" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
```

### Для внешнего доступа:
- [ ] Настроить роутер (port forwarding)
- [ ] Или использовать Nginx reverse proxy на порту 80

---

## 📊 Мониторинг и обслуживание

### Ежедневные команды:
```bash
# Статус сервисов
docker-compose ps

# Логи при проблемах  
docker-compose logs -f

# Обновление данных AC/ACC
docker-update-data.bat

# Перезапуск при сбоях
docker-compose restart
```

### Еженедельное обслуживание:
```bash
# Обновление проекта (если через Git)
git pull origin main
docker-compose up -d --build

# Очистка Docker кэша
docker system prune -f
```

---

## 🚨 Решение проблем

### Если сервисы не запускаются:
```bash
docker-compose down
docker-compose up -d --build
docker-compose logs
```

### Если нет доступа извне:
- [ ] Проверить Windows Firewall
- [ ] Проверить антивирус  
- [ ] Проверить роутер/сетевые настройки

### Если данные не обновляются:
```bash
docker-compose exec backend python ac_data_importer.py
```

---

## 📞 Контакты поддержки

При проблемах сохранить логи:
```bash
docker-compose logs > logs.txt
```

И отправить вместе с описанием проблемы.

---

## ✅ Финальная проверка

После успешной установки должно работать:
- ✅ Главная страница AMSC
- ✅ AC Лайв Тайминг  
- ✅ AC Лидерборд с фильтрами
- ✅ AC История заездов
- ✅ ACC разделы
- ✅ Календарь событий
- ✅ Страница "О нас"

**🎯 Результат: Полностью рабочий портал AMSC доступен 24/7!** 🚗✨
