# 📁 Копирование проекта AMSC на Windows Server

## 🎯 Способы передачи проекта

### **Способ 1: Git (рекомендуется)**
Самый простой и правильный способ.

#### На Windows Server:
```bash
# 1. Установить Git (если не установлен)
# Скачать с: https://git-scm.com/download/win

# 2. Открыть PowerShell или Command Prompt
# 3. Перейти в нужную папку
cd C:\

# 4. Клонировать репозиторий
git clone https://github.com/your-username/amsc-project.git
cd amsc-project

# 5. Готово! Проект скопирован
```

### **Способ 2: ZIP архив**
Если Git недоступен.

#### На вашем компьютере:
```bash
# 1. Создать ZIP архив проекта
# Исключить ненужные файлы: node_modules, .git, venv, __pycache__

# 2. Загрузить на файлообменник (Google Drive, Dropbox, etc.)
# Или отправить по email (если размер < 25MB)
```

#### На Windows Server:
```bash
# 1. Скачать ZIP файл
# 2. Распаковать в C:\amsc-project\
# 3. Готово!
```

### **Способ 3: Remote Desktop + копирование**
Если есть RDP доступ.

```bash
# 1. Подключиться к серверу через Remote Desktop
# 2. Скопировать папку проекта через буфер обмена
# 3. Или использовать общие папки RDP
```

### **Способ 4: FTP/SFTP**
Для продвинутых пользователей.

```bash
# Использовать FileZilla, WinSCP или аналоги
# Загрузить всю папку проекта на сервер
```

### **Способ 5: Network Share (SMB)**
Если сервер в локальной сети.

```bash
# 1. Настроить общую папку на сервере
# 2. Скопировать проект через сетевую папку
# \\server-ip\shared\amsc-project
```

---

## 📋 **Подготовка проекта перед копированием**

### **Что НЕ нужно копировать:**
```bash
# Эти папки/файлы можно исключить для экономии места:
node_modules/          # Будет создано через npm install
.git/                  # Если не используете Git на сервере
venv/                  # Python виртуальное окружение
__pycache__/           # Python кэш
.next/                 # Next.js build кэш
.DS_Store             # MacOS файлы
Thumbs.db             # Windows кэш
*.log                 # Лог файлы
```

### **Что ОБЯЗАТЕЛЬНО копировать:**
```bash
✅ app.py                    # Backend код
✅ ac_data_importer.py       # Импорт данных
✅ requirements.txt          # Python зависимости
✅ DB_front_3.0/             # Frontend код
✅ docker-compose.yml        # Docker конфигурация
✅ Dockerfile.*              # Docker образы
✅ *.bat                     # Скрипты запуска
✅ *.md                      # Документация
✅ ac_result/                # JSON данные (если есть)
✅ ac_results.db             # База данных (если есть)
```

---

## 🚀 **Пошаговая инструкция (Git способ)**

### **1. Создание репозитория (одноразово)**
Если у вас еще нет Git репозитория:

```bash
# На вашем компьютере
cd /path/to/your/amsc-project

# Инициализация Git
git init
git add .
git commit -m "Initial AMSC project"

# Создать репозиторий на GitHub/GitLab
# Связать с удаленным репозиторием
git remote add origin https://github.com/your-username/amsc-project.git
git push -u origin main
```

### **2. Копирование на сервер**
```bash
# На Windows Server
cd C:\
git clone https://github.com/your-username/amsc-project.git
cd amsc-project
```

### **3. Проверка файлов**
```bash
# Убедиться что все файлы на месте
dir
dir DB_front_3.0
```

---

## 🔄 **Обновление проекта в будущем**

### **Через Git (рекомендуется):**
```bash
# На Windows Server
cd C:\amsc-project
git pull origin main

# Перезапуск сервисов
docker-compose down
docker-compose up -d --build
```

### **Через ZIP архив:**
```bash
# 1. Остановить сервисы
docker-compose down

# 2. Заменить файлы новой версией
# 3. Запустить сервисы
docker-compose up -d --build
```

---

## 🛠 **Альтернативные инструменты**

### **GUI инструменты для Windows:**
- **WinSCP** - SFTP/FTP клиент
- **FileZilla** - FTP клиент  
- **GitHub Desktop** - GUI для Git
- **TortoiseGit** - Git интеграция в Explorer

### **Командная строка:**
- **PowerShell** - встроенный в Windows
- **Git Bash** - устанавливается с Git
- **Windows Terminal** - современный терминал

---

## 🚨 **Частые проблемы**

### **1. "Git не найден"**
```bash
# Установить Git: https://git-scm.com/download/win
# Перезапустить PowerShell после установки
```

### **2. "Доступ запрещен"**
```bash
# Запустить PowerShell от имени администратора
# Или изменить папку назначения: cd D:\
```

### **3. "Файлы слишком большие"**
```bash
# Исключить ненужные папки:
# - node_modules (150MB+)
# - .git (если большой)
# - ac_result (если очень много JSON)
```

### **4. "Медленная загрузка"**
```bash
# Git: использовать --depth 1 для shallow clone
git clone --depth 1 https://github.com/your-username/amsc-project.git

# ZIP: использовать архиватор с максимальным сжатием
```

---

## ✅ **Итоговая структура на сервере**

После копирования у вас должно быть:
```
C:\amsc-project\
├── app.py
├── ac_data_importer.py
├── requirements.txt
├── docker-compose.yml
├── docker-start.bat
├── DB_front_3.0\
│   ├── package.json
│   ├── Dockerfile
│   └── app\
├── ac_result\          # JSON данные
├── ac_results.db       # База данных
└── README.md
```

**🎯 После копирования запускаете: `docker-start.bat` и всё работает!** 🚗✨
