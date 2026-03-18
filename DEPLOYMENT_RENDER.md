# 🚀 Развёртывание мессенджера на Render.com

## ШАГ 1: Подготовка (5 минут)

### 1.1 Создай Git репозиторий на GitHub
```bash
git init
git add .
git commit -m "Initial commit: Messenger app"
git branch -M main
git remote add origin https://github.com/ТВОЙ_НИК/messenger.git
git push -u origin main
```

### 1.2 Убедись, что файлы на месте:
- ✅ vite.config.ts (обновлена конфигурация)
- ✅ package.json (с правильными скриптами)
- ✅ src/App.tsx
- ✅ dist/ (скомпилировано)

---

## ШАГ 2: Регистрация на Render.com (3 минуты)

1. Перейди на https://render.com
2. Нажми "Sign up" → выбери "Sign up with GitHub"
3. Авторизируй GitHub аккаунт
4. Разреши доступ к репозиториям

---

## ШАГ 3: Создание Web Service на Render (10 минут)

### 3.1 Создание сервиса
1. На главной странице Render → нажми **"+ New"** → **"Web Service"**
2. Выбери репозиторий с мессенджером
3. Заполни параметры:

| Параметр | Значение |
|----------|----------|
| **Name** | messenger-app |
| **Environment** | Node |
| **Region** | Frankfurt (Europe) или Singapore (Asia) |
| **Branch** | main |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm run preview -- --host 0.0.0.0 --port 5173` |

### 3.2 Переменные окружения
Нажми **"Environment"** и добавь:
```
PORT=5173
NODE_ENV=production
VITE_API_URL=https://твой-домен.onrender.com
```

### 3.3 План и порт
- **Plan**: Free ($0/месяц)
- **Port**: 5173

### 3.4 Нажми "Create Web Service"

---

## ШАГ 4: Мониторинг развёртывания (5-10 минут)

Переди в **"Logs"** и жди сообщения:
```
✓ built in 2.38s
==> Build successful 🎉
==> Deploying...
==> Your service is live at: https://messenger-app-xxxxx.onrender.com
```

**Если ошибка с портом:**
```
No open ports detected on 0.0.0.0
```

**РЕШЕНИЕ:**
1. Перейди в **Settings** → **Build & Deploy**
2. Измени Start Command на:
```bash
PORT=5173 npm run preview -- --host 0.0.0.0
```
3. Нажми **"Manual Deploy"** → **"Deploy latest commit"**

---

## ШАГ 5: Добавь Custom Domain (опционально, бесплатно)

1. В Render → **Settings** → **Custom Domain**
2. Вводи свой домен (если есть): `messenger.tudomainname.com`
3. Добавь DNS CNAME запись:
   - Name: `messenger`
   - Value: `messenger-app-xxxxx.onrender.com`
4. Жди 10-60 минут обновления DNS

---

## ШАГ 6: Настройка Android приложения

### Вариант 1: PWA на Android (РЕКОМЕНДУЕТСЯ - 0€)

#### 6.1 Откройте в Chrome/Firefox на Android:
1. Перейди на `https://messenger-app-xxxxx.onrender.com`
2. Нажми ⋮ (меню) → **"Установить приложение"**
3. Приложение появится на главном экране как полноценное приложение

#### 6.2 Что работает в PWA:
✅ Оффлайн режим (Service Worker)
✅ Push уведомления
✅ Доступ к камере, микрофону
✅ Синхронизация в фоне
✅ Работает как приложение (нет строки адреса)
✅ Установка прямо из браузера

---

### Вариант 2: Компилировать APK через Cordova (15 минут)

#### 2.1 Установи зависимости:
```bash
npm install -g cordova
npm install -g android-sdk
```

#### 2.2 Создай Cordova проект:
```bash
cordova create messenger-apk com.example.messenger MessengerApp
cd messenger-apk
cordova platform add android
```

#### 2.3 Скопируй собранный фронтенд:
```bash
rm -rf www/*
cp -r ../dist/* www/
```

#### 2.4 Собери APK:
```bash
cordova build android --release
```

APK будет в: `platforms/android/app/build/outputs/apk/release/app-release.apk`

#### 2.5 Подпиши APK (jarsigner):
```bash
keytool -genkey -v -keystore messenger.keystore \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias messenger-key

jarsigner -verbose -sigalg MD5withRSA -digestalg SHA1 \
  -keystore messenger.keystore \
  app-release.apk messenger-key
```

#### 2.6 Установи на устройство через Android Studio или adb:
```bash
adb install app-release.apk
```

---

### Вариант 3: Собрать через Capacitor + Android Studio (ЛУЧШИЙ для native)

#### 3.1 Установка Capacitor:
```bash
npm install -g @capacitor/cli
npm install @capacitor/core @capacitor/android @capacitor/ios
```

#### 3.2 Инициализируй Capacitor:
```bash
npx cap init
```

Когда спросит:
```
App name: MessengerApp
App Package ID: com.example.messenger
```

#### 3.3 Скомпилируй фронтенд и добавь Android платформу:
```bash
npm run build
npx cap add android
```

#### 3.4 Открой в Android Studio:
```bash
npx cap open android
```

#### 3.5 В Android Studio:
1. Нажми **Build** → **Build Bundles/APKs** → **Build APK(s)**
2. Выбери Release
3. APK готов в: `android/app/release/app-release.apk`

#### 3.6 Подпиши и установи:
```bash
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore messenger.keystore \
  app-release-unsigned.apk messenger-key

zipalign -v 4 app-release-unsigned.apk app-release.apk

adb install app-release.apk
```

---

## ШАГ 7: Интеграция с Backend (опционально)

Если создаёшь свой backend:

### 7.1 Развёртывание Backend на Render:
1. Создай ещё один **Web Service** для Node.js backend
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Переменные окружения:
   ```
   DATABASE_URL=postgresql://user:pass@localhost/db
   JWT_SECRET=твой_секретный_ключ_256_символов
   NODE_ENV=production
   PORT=3001
   ```

### 7.2 Добавь PostgreSQL Database на Render:
1. **+ New** → **PostgreSQL**
2. Name: `messenger-db`
3. Region: тот же, что у backend
4. Получишь DATABASE_URL, вставь в backend сервис

### 7.3 Обнови фронтенд конфиг:
В `src/config/api.ts`:
```typescript
export const API_URL = 'https://messenger-backend-xxxxx.onrender.com';
export const WS_URL = 'wss://messenger-backend-xxxxx.onrender.com';
```

---

## ЛИМИТЫ RENDER.COM (FREE PLAN)

| Параметр | Лимит | Стоимость |
|----------|-------|----------|
| **Web Service** | 1 | $0 (спит после 15 мин неактивности) |
| **PostgreSQL** | 1 | Удаляется после 90 дней неактивности |
| **Storage** | 0.5 GB | Включен |
| **CPU** | 0.5 vCPU | Shared |
| **RAM** | 512 MB | - |
| **Bandwidth** | Unlimited | - |
| **SSL** | ✅ Бесплатный | Auto Let's Encrypt |
| **Uptime** | 99% | - |

**ВАЖНО**: Free сервис спит после 15 минут без запросов. При следующем запросе будет холодный старт (30-60 сек).

**Решение**: Upgrade на **Standard Plan** ($7/месяц) для всегда активного сервиса.

---

## ПРОВЕРКА СТАТУСА

```bash
# Проверь что сервис работает
curl https://messenger-app-xxxxx.onrender.com

# Должен вернуть HTML приложения
```

---

## РЕШЕНИЕ ЧАСТЫХ ПРОБЛЕМ

### ❌ Service spun down due to inactivity
**Причина**: Free сервис спит
**Решение**: Upgrade на Standard или использ keep-alive сервис

### ❌ Port 5173 не работает
**Решение**: Измени Start Command на:
```bash
PORT=5173 npm run preview -- --host 0.0.0.0 --port 5173
```

### ❌ Build timeout (>45 min)
**Причина**: Слишком много зависимостей
**Решение**: 
```bash
npm ci --omit=dev
npm run build
```

### ❌ CORS ошибка при запросе к API
**Решение**: Обнови в backend:
```javascript
app.use(cors({
  origin: 'https://messenger-app-xxxxx.onrender.com',
  credentials: true
}));
```

### ❌ PWA не устанавливается на Android
**Проверка**:
1. Открой DevTools (F12) → Application → Manifest
2. Убедись что manifest.json загружается
3. Проверь что есть Service Worker (в вкладке Service Workers)
4. Используй HTTPS (Render автоматически включает)

---

## 📱 УСТАНОВКА НА ANDROID (PWA)

1. Открой мессенджер в Chrome: `https://messenger-app-xxxxx.onrender.com`
2. Нажми ⋮ → **Установить приложение** (или **Add to Home screen**)
3. Выбери название и иконка приложения
4. ✅ Готово! Приложение появится на главном экране

**Особенности PWA**:
- 📲 Полноценное приложение без Google Play
- 📡 Работает оффлайн (если включен Service Worker)
- 🔔 Push уведомления
- ⚡ Быстрый запуск (кешируется)
- 🔄 Автообновление при наличии интернета

---

## 🔐 БЕЗОПАСНОСТЬ

1. **HTTPS**: ✅ Автоматически через Render
2. **Service Worker**: ✅ Кеширует приложение локально
3. **Шифрование**: Добавь Signal Protocol для E2EE
4. **Headers**: Добавь в express:
```javascript
app.use(helmet()); // Защита HTTP headers
app.use(cors());   // CORS правила
```

---

## ЗАКЛЮЧЕНИЕ

✅ **15 минут** → живой мессенджер на https://messenger-app-xxxxx.onrender.com
✅ **5 минут** → установлен как приложение на Android
✅ **0€** в месяц (free tier)
✅ **Масштабируется** платным планом если нужно

Начинай с PWA - это проще и быстрее! 🚀
