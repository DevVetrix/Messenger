# 🔐 SecureChat - Защищённый Мессенджер PWA

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![React](https://img.shields.io/badge/React-19.2-blue)
![Vite](https://img.shields.io/badge/Vite-7.2-purple)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)

## 🎯 Обзор

**SecureChat** - это полнофункциональный защищённый мессенджер, работающий как **Progressive Web Application (PWA)** с возможностью установки на Android как нативное приложение.

### Главные особенности:

🔐 **End-to-End Encryption (E2EE)**
- Шифрование на уровне Signal Protocol
- Приватные ключи хранятся только на устройстве
- AES-256-GCM для сообщений
- Серверная сторона не видит содержимое

📱 **Progressive Web App (PWA)**
- Установка как приложение на Android
- Работает как нативное приложение (полноэкранно)
- Оффлайн режим (Service Worker)
- Push уведомления
- Синхронизация в фоне

💬 **Полный функционал мессенджера**
- Личные чаты (1 на 1) с E2EE
- Групповые чаты
- Отправка текста, изображений, файлов
- Статусы сообщений (отправлено, доставлено, прочитано)
- Удаление сообщений
- Самоуничтожающиеся сообщения
- Поиск пользователей

🌐 **100% бесплатный хостинг**
- Frontend: Render.com ($0)
- Database: Railway.app или Supabase ($0)
- SSL: Let's Encrypt ($0)

---

## 🚀 БЫСТРЫЙ СТАРТ (5 МИНУТ)

### Способ 1: PWA на Android (2 минуты)

На смартфоне в Chrome:

```
1. Открыть: https://messenger-app-xxxxx.onrender.com
2. Нажать ⋮ → Установить приложение
3. ✅ Готово - приложение на главном экране!
```

### Способ 2: Собрать APK (30 минут)

```bash
npm install -g @capacitor/cli
npm install @capacitor/core @capacitor/android
npx cap init
npm run build
npx cap add android
npx cap open android
# Собери в Android Studio → Build → Build APK(s)
```

### Способ 3: Deploy на Render.com (10 минут)

1. Создай GitHub репо
2. Перейди на https://render.com
3. **New Web Service** → GitHub репо
4. Build: `npm install && npm run build`
5. Start: `npm run preview -- --host 0.0.0.0 --port 5173`
6. Жди 15 минут - готово!

---

## 📊 АРХИТЕКТУРА

### Frontend (React + Vite + PWA)

```
┌─────────────────────────────────────┐
│     React Components                │
│  - AuthForm (Вход/Регистрация)      │
│  - ChatList (Список чатов)          │
│  - MessageView (Сообщения)          │
│  - UserSearch (Поиск)               │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│     State Management (Zustand)      │
│  - Аутентификация                   │
│  - Чаты и сообщения                 │
│  - Криптографические ключи          │
│  - UI состояние (тема, sidebar)     │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│   Криптография (TweetNaCl + WebCrypto) │
│  - X25519 для обмена ключами        │
│  - AES-256-GCM для сообщений        │
│  - Хеширование паролей (Bcrypt)     │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│   Storage (IndexedDB + localStorage) │
│  - Ключи пользователя (IndexDB)     │
│  - Чаты и сообщения (IndexDB)       │
│  - Auth токены (localStorage)       │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│   Service Worker (PWA)              │
│  - Кеширование (Cache First/Network) │
│  - Push уведомления                 │
│  - Оффлайн режим                    │
│  - Фоновая синхронизация            │
└─────────────────────────────────────┘
```

### Backend (опционально - Node.js + Express + PostgreSQL)

```
┌─────────────────────────────────────┐
│   Express.js API                    │
│  - /api/auth (регистрация, вход)    │
│  - /api/messages (отправка, получение) │
│  - /api/chats (создание, получение) │
│  - /api/users (профиль, поиск)      │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│   WebSocket (Socket.io)             │
│  - Real-time сообщения              │
│  - Статусы onlineлайн               │
│  - Уведомления о печати             │
└─────────────────────────────────────┘
           ↓
┌─────────────────────────────────────┐
│   PostgreSQL Database               │
│  - users (профили)                  │
│  - chats (группы)                   │
│  - messages (зашифрованные)         │
│  - keys (публичные ключи)           │
└─────────────────────────────────────┘
```

---

## 🔒 БЕЗОПАСНОСТЬ

### End-to-End Encryption (E2EE)

1. **Генерация ключей**
   - При регистрации: X25519 пара ключей
   - Public key загружается на сервер
   - Private key хранится в IndexDB (не отправляется)

2. **Отправка сообщения**
   - Сообщение шифруется AES-256-GCM
   - Ключ шифрования генерируется случайно
   - Ключ шифрования шифруется public key получателя
   - На сервер отправляется только зашифрованный текст

3. **Получение сообщения**
   - Получатель использует свой private key
   - Расшифровывает ключ сообщения
   - Расшифровывает сообщение
   - Сервер НЕ видит содержимое

### HTTP Security

```javascript
// Content Security Policy (CSP)
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self' 'wasm-unsafe-eval';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  connect-src 'self' ws: wss:;
">

// X-Frame-Options (Clickjacking protection)
X-Frame-Options: DENY

// X-XSS-Protection
X-XSS-Protection: 1; mode=block

// X-Content-Type-Options
X-Content-Type-Options: nosniff
```

### Password Security

- Bcrypt с 12 salt rounds
- Никогда не передаются в plain text
- HTTPS обязателен (Render автоматически)

### Token Security

- JWT с коротким lifetime (15 минут)
- Refresh tokens для долгосрочной сессии
- HttpOnly cookies (автоматически на Render)

### Защита от атак

| Атака | Защита |
|-------|--------|
| **SQL Injection** | ORM Prisma + параметризованные запросы |
| **XSS** | CSP заголовки + DOMPurify + HTML экранирование |
| **CSRF** | CSRF токены на все POST/PUT/DELETE |
| **MITM** | HTTPS + WSS (Render автоматически) |
| **Brute Force** | Rate limiting (5 попыток за 15 мин) |
| **Path Traversal** | Валидация всех path параметров |

---

## 📁 СТРУКТУРА ПРОЕКТА

```
messenger/
├── README.md                          # Этот файл
├── QUICK_START.md                    # Быстрый старт
├── DEPLOYMENT_RENDER.md              # Инструкция Render
├── BUILD_ANDROID_APK.md              # Сборка APK
├── COMPLETE_GUIDE.md                 # Полная архитектура
│
├── package.json                      # Зависимости
├── vite.config.ts                    # Конфигурация Vite
├── tsconfig.json                     # TypeScript конфиг
├── tailwind.config.js                # Tailwind CSS
│
├── public/
│   ├── manifest.json                 # PWA манифест
│   ├── sw.js                         # Service Worker
│   └── icons/                        # Иконки приложения
│
├── src/
│   ├── main.tsx                      # Entry point
│   ├── App.tsx                       # Главный компонент
│   ├── App.css                       # Глобальные стили
│   │
│   ├── components/
│   │   ├── AuthForm.tsx              # Форма входа/регистрации
│   │   ├── ChatList.tsx              # Список чатов
│   │   ├── MessageView.tsx           # Просмотр сообщений
│   │   ├── MessageInput.tsx          # Ввод сообщений
│   │   ├── UserSearch.tsx            # Поиск пользователей
│   │   └── ...
│   │
│   ├── api/
│   │   ├── client.ts                 # API клиент (axios)
│   │   └── types.ts                  # Типы API
│   │
│   ├── crypto/
│   │   ├── e2ee.ts                   # End-to-End Encryption
│   │   └── keys.ts                   # Управление ключами
│   │
│   ├── store/
│   │   └── useAppStore.ts            # Zustand store
│   │
│   ├── services/
│   │   ├── storage.ts                # IndexedDB операции
│   │   └── websocket.ts              # Socket.io клиент
│   │
│   ├── types/
│   │   └── index.ts                  # TypeScript типы
│   │
│   └── utils/
│       ├── validators.ts             # Валидация
│       └── formatters.ts             # Форматирование
│
├── dist/                             # Собранное приложение
│   ├── index.html                    # HTML (сборка)
│   ├── style-xxxxx.css               # CSS (сборка)
│   └── index-xxxxx.js                # JS (сборка)
│
└── render.yaml                       # Конфиг для Render
```

---

## 🛠️ ТЕХНОЛОГИЧЕСКИЙ СТЕК

### Frontend

| Технология | Версия | Назначение |
|------------|--------|-----------|
| **React** | 19.2 | UI библиотека |
| **Vite** | 7.2 | Сборщик |
| **TypeScript** | 5.9 | Типы |
| **Tailwind CSS** | 4.1 | Стили |
| **Zustand** | 5.0 | State management |
| **Axios** | 1.13 | HTTP клиент |
| **Socket.io** | 4.8 | WebSocket |
| **TweetNaCl** | 1.0 | Криптография |
| **libsignal** | 2.0 | Signal Protocol |
| **date-fns** | 4.1 | Форматирование дат |
| **Lucide React** | 0.577 | Иконки |

### Backend (опционально)

- Node.js 18+
- Express.js
- PostgreSQL
- Prisma ORM
- Socket.io
- JWT
- Bcryptjs
- libsignal

### PWA

- Service Worker API
- Web Crypto API
- IndexedDB
- Web Manifest
- Push Notifications API

### Deployment

- Render.com (Frontend)
- Railway.app (Backend + Database)
- Docker (опционально)
- Docker Compose (опционально)

---

## 📱 УСТАНОВКА И ИСПОЛЬЗОВАНИЕ

### Локальная разработка

```bash
# Клонирование
git clone https://github.com/твой-ник/messenger.git
cd messenger

# Установка зависимостей
npm install

# Разработка (dev сервер)
npm run dev
# Открыть http://localhost:5173

# Сборка для production
npm run build

# Проверка production версии
npm run preview
# Открыть http://localhost:5173
```

### Deploy на Render.com

1. Создай GitHub репо
2. На Render.com → New Web Service → выбери репо
3. Конфиг автоматически, нажми Deploy
4. Жди 15 минут

### Установка на Android

**Способ 1: PWA (рекомендуется)**
- Открыть в Chrome → ⋮ → Установить

**Способ 2: APK**
- Собрать через Capacitor (инструкция выше)
- Подписать ключом
- Установить через adb или Play Store

---

## 🔑 API ENDPOINTS

### Аутентификация

```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me
POST /api/auth/refresh
```

### Чаты

```
GET /api/chats
POST /api/chats
GET /api/chats/:chatId
PUT /api/chats/:chatId
DELETE /api/chats/:chatId
POST /api/chats/:chatId/members
DELETE /api/chats/:chatId/members/:userId
```

### Сообщения

```
GET /api/chats/:chatId/messages
POST /api/chats/:chatId/messages
PUT /api/messages/:messageId
DELETE /api/messages/:messageId
POST /api/messages/:messageId/read
```

### Пользователи

```
GET /api/users/:userId
PUT /api/users/profile
GET /api/users/search?q=query
GET /api/users/:userId/public-key
POST /api/users/upload-avatar
```

---

## 💾 БАЗА ДАННЫХ СХЕМА

### Users

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE,
  phone VARCHAR UNIQUE,
  password_hash VARCHAR,
  username VARCHAR UNIQUE,
  avatar_url VARCHAR,
  public_key VARCHAR,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  is_online BOOLEAN,
  last_seen TIMESTAMP
);
```

### Chats

```sql
CREATE TABLE chats (
  id UUID PRIMARY KEY,
  name VARCHAR,
  description TEXT,
  avatar_url VARCHAR,
  is_group BOOLEAN,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### Messages

```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  chat_id UUID REFERENCES chats(id),
  sender_id UUID REFERENCES users(id),
  encrypted_content TEXT,        -- только зашифрованный текст
  content_type VARCHAR,           -- text, image, file
  file_url VARCHAR,
  is_deleted BOOLEAN,
  delete_expiry TIMESTAMP,        -- для самоуничтожения
  read_by JSONB,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### Keys

```sql
CREATE TABLE keys (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  public_key VARCHAR UNIQUE,
  created_at TIMESTAMP
);
```

---

## 🧪 ТЕСТИРОВАНИЕ

### Unit тесты

```bash
# Установи Jest
npm install --save-dev jest @testing-library/react

# Запусти тесты
npm test
```

### E2E тесты

```bash
# Установи Playwright
npm install --save-dev @playwright/test

# Запусти E2E
npx playwright test
```

### Manual тестирование

1. Регистрация с 2 аккаунтами
2. Создание чата между ними
3. Отправка сообщений
4. Проверка шифрования в DevTools
5. Оффлайн режим (отключи интернет)
6. Push уведомления

---

## 🐛 РЕШЕНИЕ ПРОБЛЕМ

### Проблема: "No open ports detected" на Render

**Решение**: Обнови Start Command:
```bash
PORT=5173 npm run preview -- --host 0.0.0.0
```

### Проблема: PWA не устанавливается

**Решение**:
1. Проверь DevTools → Application → Manifest (должен загружаться)
2. Убедись Service Worker активен
3. Очисти кеш браузера (Ctrl+Shift+Delete)

### Проблема: "Service Worker registration failed"

**Решение**: Убедись что `/public/sw.js` скопирован в `dist/`
```bash
npm run build
```

### Проблема: APK не устанавливается

**Решение**: Удали старую версию и переподпиши
```bash
adb uninstall com.example.messenger
# (переподпиши и переустанови)
```

---

## 📚 ДОКУМЕНТАЦИЯ

- **QUICK_START.md** - быстрый старт (5 мин)
- **DEPLOYMENT_RENDER.md** - подробно о Render (15 мин)
- **BUILD_ANDROID_APK.md** - сборка APK (30 мин)
- **COMPLETE_GUIDE.md** - полная инструкция + бесплатные хостинги

---

## 🤝 КОНТРИБЬЮТИНГ

Приветствуются Pull Requests! Для больших изменений:

1. Откройте Issue для обсуждения
2. Форкните репозиторий
3. Создайте ветку (`git checkout -b feature/amazing-feature`)
4. Коммитьте изменения (`git commit -m 'Add amazing feature'`)
5. Пушьте в ветку (`git push origin feature/amazing-feature`)
6. Откройте Pull Request

---

## 📄 ЛИЦЕНЗИЯ

MIT License - см. файл LICENSE для деталей

---

## 📞 КОНТАКТЫ И ПОДДЕРЖКА

- **Issues**: GitHub Issues
- **Обсуждения**: GitHub Discussions
- **Email**: contact@example.com

---

## 🎓 ОБРАЗОВАТЕЛЬНЫЕ РЕСУРСЫ

- [Signal Protocol](https://signal.org/docs/)
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [Progressive Web Apps](https://web.dev/progressive-web-apps/)
- [React Best Practices](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

## 🙏 СПАСИБО

Спасибо всем кто использует, тестирует и улучшает этот проект!

---

## 🎉 READY TO USE!

✅ Приложение готово к использованию на production
✅ Deploy за 15 минут на Render.com
✅ Install на Android за 2 клика
✅ 100% бесплатно
✅ Максимальная приватность

**Начни прямо сейчас! 🚀**

```bash
npm run build
# Или deploy на Render.com
```

---

**Made with ❤️ for Privacy and Security**
