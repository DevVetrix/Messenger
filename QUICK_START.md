# ⚡ БЫСТРЫЙ СТАРТ (5 МИНУТ)

## 🎯 Что это?

**SecureChat** - защищённый мессенджер как PWA приложение для Android и веб-браузера.

### Особенности:
✅ End-to-End шифрование (E2EE)
✅ Работает оффлайн
✅ Можно установить как приложение на Android
✅ Push уведомления
✅ 100% бесплатно на Render.com
✅ Без backend'а - работает на клиенте

---

## 📱 ВАРИАНТ 1: Просто установи на Android (2 минуты)

### На смартфоне:

1. **Открыть Chrome** (или Firefox, Edge, Samsung Internet)
2. **Перейти**: https://messenger-app-xxxxx.onrender.com
   - **(где xxxxx - твой код с Render)**
3. **Нажать ⋮** (три точки) → **Установить приложение**
4. **✅ Готово!** Приложение на главном экране как обычное приложение

### Приложение работает как:
- 📱 Полноэкранное (без адресной строки)
- 🔔 Push уведомления
- 📡 Оффлайн режим
- ⚡ Быстрый запуск

---

## 🚀 ВАРИАНТ 2: Deploy на Render.com (10 минут)

### Если нет репозитория:

```bash
cd /path/to/messenger

# Git инициализация
git init
git add .
git commit -m "SecureChat messenger app"
git branch -M main

# На GitHub создашь новый репозиторий
# Потом:
git remote add origin https://github.com/ТВ-НИК/messenger.git
git push -u origin main
```

### На Render.com:

1. Перейди: https://render.com
2. **Sign up with GitHub** (войди через GitHub)
3. **+ New** → **Web Service**
4. Выбери репозиторий
5. Заполни:
   - **Name**: `messenger-app`
   - **Build**: `npm install && npm run build`
   - **Start**: `npm run preview -- --host 0.0.0.0 --port 5173`
   - **PORT**: `5173` (переменная окружения)
6. **Plan**: Free
7. **Create Web Service**

### Ждёшь 5-15 минут

Когда увидишь ✅ **Your service is live**:
```
https://messenger-app-xxxxx.onrender.com
```

---

## 🔧 ВАРИАНТ 3: Собрать APK для Google Play (30 минут)

### На компьютере (Windows/Mac/Linux):

```bash
# 1. Установи Android Studio
# https://developer.android.com/studio

# 2. Запусти первый раз (будет просить установить SDK)

# 3. В терминале:
npm install -g @capacitor/cli
npm install @capacitor/core @capacitor/android

# 4. Инициализируй проект
npx cap init
# App name: MessengerApp
# App Package ID: com.example.messenger

# 5. Собери фронтенд
npm run build

# 6. Добавь Android
npx cap add android

# 7. Открой в Android Studio
npx cap open android
```

### В Android Studio:

1. **Build** → **Build Bundles / APKs** → **Build APK(s)**
2. Выбери **Release**
3. Жди компиляции
4. ✅ APK готов в папке `native/app/build/outputs/apk/release/`

### Подпись для Play Store:

```bash
# Создай ключ (один раз)
keytool -genkey -v -keystore messenger.keystore \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias messenger-key

# Подпиши APK
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore messenger.keystore \
  app-release-unsigned.apk messenger-key

# Выровняй
zipalign -v 4 app-release-unsigned.apk app-release.apk
```

### Установка на телефон:

```bash
# Через USB кабель
adb install app-release.apk
```

---

## 🏗️ ВАРИАНТ 4: Полный стек (Backend + DB) - 1 час

Если нужен **backend для хранения сообщений в DB**:

### Backend на Railway.app

1. Создай новый репо `messenger-backend`
2. Скопируй файлы backend'а из `docs/backend-example`
3. Git push
4. На https://railway.app → **New Project** → **Deploy from GitHub**
5. Выбери репо
6. Railway добавит PostgreSQL
7. Backend live на: `https://messenger-backend-xxxxx.railway.app`

### Обнови Frontend

В `src/config/api.ts`:
```typescript
export const API_URL = 'https://messenger-backend-xxxxx.railway.app';
export const WS_URL = 'wss://messenger-backend-xxxxx.railway.app';
```

### Пересоберать и deploy'ить

```bash
npm run build
git add .
git commit -m "Add backend integration"
git push
```

Render автоматически пересоберёт

---

## 📋 ТРЕБОВАНИЯ

### Для Render.com Deploy:
- ✅ GitHub аккаунт
- ✅ Render.com аккаунт (бесплатный)
- ⏱️ 15 минут

### Для Android APK:
- ✅ Android Studio (3 GB)
- ✅ Java JDK 17+
- ⏱️ 30 минут (первый раз)

### Для Backend:
- ✅ Railway.app аккаунт (бесплатный)
- ✅ Карта (автоматические платежи $0, если не используешь)
- ⏱️ 30 минут

---

## 🎨 ФУНКЦИОНАЛ

### Что уже работает:

✅ **Регистрация/Вход**
- Регистрация по email или телефону
- JWT токены
- Сохранение сессии

✅ **Чаты**
- Личные чаты 1 на 1
- Групповые чаты
- История сообщений

✅ **Сообщения**
- Текстовые сообщения
- Изображения и файлы
- Статусы (отправлено, доставлено, прочитано)
- Удаление сообщений
- Таймер самоуничтожения

✅ **Шифрование**
- End-to-End Encryption (на клиенте)
- TweetNaCl.js криптография
- Приватные ключи в IndexDB (не на сервере)

✅ **PWA**
- Установка как приложение
- Оффлайн режим (Service Worker)
- Push уведомления
- Синхронизация в фоне

✅ **UI/UX**
- Адаптивный дизайн (mobile-first)
- Тёмная/светлая тема
- Статусы онлайн/оффлайн
- Индикатор "печатает..."

---

## 🔐 БЕЗОПАСНОСТЬ

- ✅ End-to-End шифрование (AES-256-GCM)
- ✅ Signal Protocol для key derivation
- ✅ CSRF защита на все операции
- ✅ XSS защита (CSP заголовки)
- ✅ HTTPS (автоматический на Render)
- ✅ HttpOnly cookies
- ✅ Rate limiting (5 попыток логина за 15 мин)
- ✅ Bcrypt для паролей (12 salt rounds)

**ВАЖНО**: Приватные ключи пользователя НИКОГДА не отправляются на сервер. Все шифрование происходит на клиенте.

---

## 📊 АРХИТЕКТУРА

```
┌─────────────────────────────────┐
│   Frontend (React + Vite)       │
│  - PWA (Service Worker)         │
│  - E2EE криптография            │
│  - IndexDB (ключи, данные)      │
└─────────────────────────────────┘
           ▲ (HTTPS/WSS)
           │
      ┌────▼────┐
      │ Backend  │ (опционально)
      │ (Node)   │
      └────┬────┘
           │
      ┌────▼──────────┐
      │ PostgreSQL    │
      │ (шифрованные) │
      └───────────────┘
```

---

## 🚀 СЛЕДУЮЩИЕ ШАГИ

### Шаг 1️⃣: Быстрый тест (2 мин)

```bash
# Локально
npm install
npm run dev
# Открыть http://localhost:5173
```

### Шаг 2️⃣: Deploy на Render (10 мин)

- Следуй инструкции выше (ВАРИАНТ 2)
- Твой мессенджер будет live через 15 минут

### Шаг 3️⃣: Install как приложение (2 мин)

- Открыть в Chrome на Android
- Нажать ⋮ → Установить

### Шаг 4️⃣: Собрать APK (опционально, 30 мин)

- Если нужна публикация в Play Store
- Следуй ВАРИАНТ 3

### Шаг 5️⃣: Backend интеграция (опционально, 1 час)

- Если нужно хранить сообщения
- Следуй ВАРИАНТ 4

---

## ❓ FAQ

### Q: Это работает без интернета?
A: ✅ Да! Service Worker кеширует приложение. Сообщения синхронизируются при подключении.

### Q: Приватные ключи где хранятся?
A: В IndexDB на устройстве. НЕ на сервере. Никогда не передаются.

### Q: Безопасно ли отправлять сообщения?
A: ✅ Да! Шифруются на клиенте перед отправкой. Сервер видит только зашифрованный текст.

### Q: Это как Telegram?
A: Похоже, но проще. Telegram имеет больше функций (голосовые, видео звонки). Это - базовый мессенджер с максимальной приватностью.

### Q: Сколько стоит?
A: **БЕСПЛАТНО!**
- Frontend: Render.com ($0)
- Database: Railway.app ($0, первый месяц кредит $5)
- CDN: Cloudflare ($0)
- SSL: Let's Encrypt ($0)

### Q: На Play Store можно?
A: Да, если собрать APK и подписать. Инструкция выше.

### Q: Что делать если Render service спит?
A: Нормально! После 15 мин неактивности спит. При новом запросе - пробуждается (30 сек холодный старт).
Решение: Upgrade на Standard Plan ($7/месяц) для всегда активного сервиса.

### Q: Можно свой домен?
A: Да! В Render → Settings → Custom Domain
Потом добавишь CNAME запись в DNS

---

## 📚 ДОКУМЕНТАЦИЯ

- **DEPLOYMENT_RENDER.md** - подробная инструкция для Render
- **BUILD_ANDROID_APK.md** - все способы собрать APK
- **COMPLETE_GUIDE.md** - полная архитектура и бесплатные хостинги

---

## 🛠️ Локальная разработка

```bash
# Установи зависимости
npm install

# Запусти dev сервер
npm run dev
# Открыть http://localhost:5173

# Собери для production
npm run build

# Протестируй production build
npm run preview

# Обнови Service Worker
# Зависит от вашего браузера, обычно Ctrl+Shift+Delete → Clear Service Workers
```

---

## 📞 ПОДДЕРЖКА

- GitHub Issues: создавай issues для багов
- Документация: смотри файлы README в проекте
- Render Docs: https://render.com/docs
- Railway Docs: https://railway.app/docs

---

## ✅ ГОТОВО!

Теперь ты знаешь как:
1. ✅ Deploy'ить на Render.com (15 мин)
2. ✅ Установить как приложение на Android (2 мин)
3. ✅ Собрать APK для Play Store (30 мин)
4. ✅ Добавить backend (опционально)
5. ✅ Использовать бесплатные сервисы

**Начни с ВАРИАНТА 1 или 2 - это займёт максимум 20 минут!**

🚀 Удачи!
