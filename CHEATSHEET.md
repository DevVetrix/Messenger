# 🚀 ШПАРГАЛКА - БЫСТРЫЕ КОМАНДЫ

## ⚡ САМЫЕ ВАЖНЫЕ КОМАНДЫ

### Локальная разработка
```bash
npm install                    # Установить зависимости
npm run dev                    # Запустить dev сервер (localhost:5173)
npm run build                  # Собрать для production
npm run preview               # Проверить production версию
```

### Deploy на Render.com (САМЫЙ БЫСТРЫЙ)
```bash
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/твой-ник/messenger.git
git push -u origin main

# На Render.com:
# New Web Service → GitHub → выбираешь репо → Deploy
```

### PWA на Android (2 МИНУТЫ)
```
1. Chrome на смартфоне → https://messenger-app-xxxxx.onrender.com
2. ⋮ меню → Установить приложение
3. ✅ Готово!
```

### APK через Capacitor (30 МИНУТ)
```bash
npm install -g @capacitor/cli
npm install @capacitor/core @capacitor/android
npx cap init                   # App name: MessengerApp, ID: com.example.messenger
npm run build
npx cap add android
npx cap open android
# Android Studio: Build → Build APK(s) → Release
```

---

## 📱 QUICK LINKS

| Документ | Время | Что это |
|----------|-------|--------|
| **QUICK_START.md** | 5 мин | ⭐ Начни отсюда |
| **DEPLOYMENT_RENDER.md** | 15 мин | Deploy инструкция |
| **BUILD_ANDROID_APK.md** | 30 мин | Сборка APK |
| **BACKEND_SETUP.md** | 1 час | Node.js backend |
| **COMPLETE_GUIDE.md** | 2+ часа | Полная архитектура |
| **INSTALLATION_SUMMARY.md** | 30 мин | Полная инструкция |
| **README.md** | 10 мин | Обзор проекта |

---

## 🔑 КЛЮЧЕВЫЕ ПЕРЕМЕННЫЕ ОКРУЖЕНИЯ

### Для Render.com
```
PORT=5173
NODE_ENV=production
VITE_API_URL=https://твой-backend.railway.app
```

### Для Railway.app Backend
```
DATABASE_URL=postgresql://...
JWT_SECRET=твой_секретный_ключ_256_символов
JWT_REFRESH_SECRET=твой_refresh_ключ
CORS_ORIGIN=https://messenger-app-xxxxx.onrender.com
NODE_ENV=production
PORT=3001
```

---

## 📁 ВАЖНЫЕ ФАЙЛЫ

| Файл | Для чего | Менять? |
|------|----------|--------|
| `vite.config.ts` | Конфиг сборки | ✅ Уже готов |
| `package.json` | Зависимости | ✅ Уже готов |
| `index.html` | HTML | ✅ Обновить title |
| `public/manifest.json` | PWA манифест | ✅ Изменить название |
| `src/App.tsx` | Главный компонент | ✅ Основной код |
| `src/components/` | React компоненты | ✅ Кастомизировать |
| `tailwind.config.js` | Стили | ✅ Изменить цвета |

---

## 🐛 ЧАСТЫЕ ОШИБКИ И РЕШЕНИЯ

### ❌ "No open ports detected" (Render)
```bash
# Fix: Обнови Start Command
PORT=5173 npm run preview -- --host 0.0.0.0
# Или в vite.config.ts:
server: { host: '0.0.0.0', port: 5173 }
```

### ❌ "PWA не устанавливается"
```bash
# Fix:
npm run build
# Затем Ctrl+Shift+Delete → Clear cookies and site data
```

### ❌ "Service Worker не регистрируется"
```bash
# Fix: Убедись что файл public/sw.js скопирован
npm run build  # Проверь что sw.js в dist/
```

### ❌ "APK не собирается"
```bash
# Fix:
npm run build
npx cap sync
# Android Studio: File → Invalidate Caches → Restart
```

### ❌ "Build timeout на Render"
```bash
# Fix в package.json:
"build": "npm ci --omit=dev && vite build"
# Используй npm ci вместо npm install
```

---

## ✅ ЧЕК-ЛИСТ ПЕРЕД DEPLOY

- [ ] `npm run build` успешно
- [ ] `dist/index.html` существует
- [ ] `public/sw.js` скопирован
- [ ] `public/manifest.json` скопирован
- [ ] Git репо готов
- [ ] GitHub аккаунт готов
- [ ] Render.com аккаунт готов
- [ ] Переменные окружения установлены

---

## 🌐 БЕСПЛАТНЫЕ СЕРВИСЫ (2024)

| Сервис | Что | Лимит | $$ |
|--------|-----|-------|-----|
| **Render Frontend** | React hosting | 512 MB, спит | $0 |
| **Railway Backend** | Node.js | $5 кредит | $0 |
| **Railway PostgreSQL** | Database | В кредите | $0 |
| **Cloudflare R2** | File storage | 15 GB/месяц | $0 |
| **Supabase** | PostgreSQL alt | 500 MB | $0 |
| **Firebase** | No-SQL DB | 5 GB | $0 |

---

## 🔐 БЕЗОПАСНОСТЬ - УРОВЕНЬ TELEGRAM

✅ End-to-End Encryption (E2EE)  
✅ Signal Protocol  
✅ AES-256-GCM  
✅ X25519 key exchange  
✅ HTTPS/WSS  
✅ JWT tokens  
✅ Bcrypt passwords (12 rounds)  
✅ CSP заголовки  
✅ CSRF protection  

---

## 📊 АРХИТЕКТУРА В 1 ЛИНИИ

```
Frontend (React PWA) ←→ Render.com ←→ Backend (Node) ←→ PostgreSQL
         ↓ шифрует                            ↓ хранит
    IndexedDB (ключи)                    Зашифрованные данные
```

---

## 🎯 3 СПОСОБА УСТАНОВИТЬ НА ANDROID

### Способ 1: PWA (РЕКОМЕНДУЕТСЯ)
- Время: 2 минуты
- Сложность: ⭐ Очень просто
- Chrome → ⋮ → Установить

### Способ 2: Capacitor APK
- Время: 30 минут
- Сложность: ⭐⭐⭐ Средне
- Требует Android Studio
- Можно на Play Store

### Способ 3: Cordova APK
- Время: 20 минут
- Сложность: ⭐⭐ Просто
- Быстрее чем Capacitor

---

## 🚀 ЗАПУСК ЗА 30 СЕКУНД

```bash
# Копируй и запусти
npm run build && npm run preview

# Открыть в браузере
http://localhost:5173

# Готово! 🎉
```

---

## 📞 HELP - БЫСТРЫЕ ССЫЛКИ

- **Render Error**: см. DEPLOYMENT_RENDER.md
- **APK Error**: см. BUILD_ANDROID_APK.md
- **Backend Error**: см. BACKEND_SETUP.md
- **General Help**: см. COMPLETE_GUIDE.md

---

## 💡 СОВЕТЫ

1. **Начни с PWA** - это самый быстрый способ
2. **Потом APK** - когда захочешь на Play Store
3. **Потом Backend** - когда нужно хранить сообщения
4. **Потом базу** - PostgreSQL для real-time

---

## 🎊 В ИТОГЕ ПОЛУЧИШЬ

✅ Живой мессенджер на интернете  
✅ Приложение на Android  
✅ End-to-End шифрование  
✅ Оффлайн режим  
✅ Push уведомления  
✅ $0 в месяц  

---

## 🔗 ВАЖНЫЕ ССЫЛКИ

- Render.com: https://render.com
- Railway.app: https://railway.app
- GitHub: https://github.com
- Android Studio: https://developer.android.com/studio
- Signal Protocol: https://signal.org/docs
- Web Crypto: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API

---

**Готов? НАЧНИ ПРЯМО СЕЙЧАС! 🚀**

```bash
npm run build
npm run preview
# Открыть http://localhost:5173
```

**Или deploy на Render за 15 минут! ⚡**
