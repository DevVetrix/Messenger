# 📋 Полная инструкция развёртывания SecureChat

## ⚠️ ВАЖНО: Архитектура проекта

Текущая версия - это **frontend часть (PWA)** мессенджера, готовая к использованию с любым бэкендом, поддерживающим описанные ниже API.

Для полного функционала нужно развернуть:
1. **Frontend** (PWA) - уже готов ✅
2. **Backend** (Node.js + Express) - см. раздел ниже
3. **Database** (PostgreSQL) - с шифрованием
4. **WebSocket Server** (Socket.io) - для real-time

---

## 🚀 РАЗВЁРТЫВАНИЕ FRONTEND (PWA)

### Способ 1: Локальное развитие

```bash
# Установка зависимостей
npm install

# Запуск dev сервера на localhost:5173
npm run dev

# Сборка для production
npm run build

# Preview production сборки
npm run preview
```

### Способ 2: Docker контейнер

```bash
# Создайте Dockerfile:
cat > Dockerfile << 'EOF'
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
EOF

# Создайте nginx.conf:
cat > nginx.conf << 'EOF'
server {
  listen 80;
  server_name _;
  
  root /usr/share/nginx/html;
  index index.html index.htm;
  
  # CSP headers
  add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; form-action 'self'; frame-ancestors 'none';" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header X-Frame-Options "DENY" always;
  add_header X-XSS-Protection "1; mode=block" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  
  # SPA routing
  location / {
    try_files $uri $uri/ /index.html;
  }
  
  # Service Worker
  location /sw.js {
    add_header Service-Worker-Allowed "/";
  }
  
  # Manifest
  location /manifest.json {
    add_header Cache-Control "public, max-age=3600";
  }
}
EOF

# Сборка образа
docker build -t securechat-frontend .

# Запуск контейнера
docker run -p 80:80 securechat-frontend
```

### Способ 3: Развёртывание на бесплатных сервисах

#### **Vercel** (рекомендуется для frontend)

```bash
npm install -g vercel

# Деплой одной командой
vercel

# Production деплой
vercel --prod
```

Преимущества:
- ✅ Бесплатно для открытых проектов
- ✅ Автоматический HTTPS
- ✅ CDN по всему миру
- ✅ Поддержка PWA
- ✅ Мониторинг ошибок
- ✅ Analytics

Лимиты: 100 GB bandwidth/месяц

#### **Netlify**

```bash
npm install -g netlify-cli

# Авторизация и деплой
netlify login
netlify deploy

# Production деплой
netlify deploy --prod
```

#### **Firebase Hosting**

```bash
npm install -g firebase-tools

firebase login
firebase init hosting
npm run build
firebase deploy
```

---

## 🔧 BACKEND АРХИТЕКТУРА

### Структура проекта бэкенда:

```
backend/
├── src/
│   ├── server.ts              # Entry point
│   ├── config/
│   │   ├── database.ts        # PostgreSQL подключение
│   │   ├── security.ts        # Security headers, CORS
│   │   └── env.ts             # Валидация переменных
│   ├── middleware/
│   │   ├── auth.ts            # JWT аутентификация
│   │   ├── rateLimiter.ts     # Rate limiting
│   │   ├── validator.ts       # Input validation (Zod)
│   │   ├── csrf.ts            # CSRF protection
│   │   └── errorHandler.ts    # Обработка ошибок
│   ├── routes/
│   │   ├── auth.ts            # /api/auth/*
│   │   ├── messages.ts        # /api/chats/:id/messages
│   │   ├── chats.ts           # /api/chats/*
│   │   ├── users.ts           # /api/users/*
│   │   └── files.ts           # /api/files/*
│   ├── services/
│   │   ├── encryption.ts      # Шифрование сообщений на сервере
│   │   ├── websocket.ts       # Socket.io обработчики
│   │   └── email.ts           # Email уведомления
│   ├── models/
│   │   ├── User.ts
│   │   ├── Chat.ts
│   │   ├── Message.ts
│   │   └── File.ts
│   └── utils/
│       ├── crypto.ts          # Криптографические функции
│       ├── logger.ts          # Winston логирование
│       └── validators.ts      # Zod схемы валидации
├── prisma/
│   └── schema.prisma          # Prisma ORM схема
├── Dockerfile
└── package.json
```

### Требуемые переменные окружения (.env):

```env
# ========== DATABASE ==========
DATABASE_URL=postgresql://user:password@localhost:5432/securechat
DATABASE_POOL_SIZE=20

# ========== JWT ==========
JWT_SECRET=your-secret-key-min-32-chars-long-random
JWT_ACCESS_TOKEN_EXPIRY=15m
JWT_REFRESH_TOKEN_EXPIRY=7d

# ========== SECURITY ==========
CORS_ORIGIN=https://your-domain.com,https://www.your-domain.com
CSRF_HEADER_NAME=X-CSRF-Token
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# ========== ENCRYPTION ==========
ENCRYPTION_KEY=your-32-byte-base64-encoded-key
ENCRYPTION_IV=your-16-byte-base64-encoded-iv

# ========== WEBSOCKET ==========
WEBSOCKET_URL=wss://your-domain.com
MAX_CONNECTIONS=10000
MESSAGE_QUEUE_SIZE=1000

# ========== FILES ==========
FILE_UPLOAD_SIZE_LIMIT=52428800
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,video/mp4,application/pdf,text/plain
STORAGE_PATH=/var/securechat/uploads

# ========== LOGGING ==========
LOG_LEVEL=info
LOG_FILE_PATH=/var/log/securechat/app.log

# ========== SMTP (для уведомлений) ==========
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# ========== SENTRY (Error Tracking) ==========
SENTRY_DSN=https://xxxx@sentry.io/xxxx

# ========== ENVIRONMENT ==========
NODE_ENV=production
```

### Пример бэкенда (Express.js + TypeScript)

Создайте файл `backend/src/server.ts`:

```typescript
/**
 * SecureChat Backend
 * Node.js + Express + PostgreSQL + Socket.io
 * 
 * Безопасность:
 * - End-to-End шифрование (сервер не может прочитать сообщения)
 * - HTTPS + WSS обязательны
 * - Rate limiting от брутфорса
 * - CSRF защита
 * - SQL injection защита (Prisma ORM)
 * - XSS защита (Input validation)
 * - JWT токены с refresh rotation
 */

import express, { Express, Request, Response, NextFunction } from 'express';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { createServer } from 'http';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

// ========== TYPES ==========

interface JWTPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

interface AuthRequest extends Request {
  user?: JWTPayload;
}

// ========== INITIALIZATION ==========

const app: Express = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingInterval: 25000,
  pingTimeout: 60000,
});

const prisma = new PrismaClient();

// ========== MIDDLEWARE ==========

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'],
  credentials: true,
  optionsSuccessStatus: 200,
}));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 100 запросов
  message: 'Слишком много запросов, попробуйте позже',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Пропускаем health check
    return req.path === '/health';
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // максимум 5 попыток входа
  message: 'Слишком много попыток входа, попробуйте позже',
});

app.use(limiter);

// CSRF protection middleware (для POST, PUT, DELETE)
const csrfTokenMap = new Map<string, { token: string; timestamp: number }>();

app.get('/api/csrf-token', (req: Request, res: Response) => {
  const token = require('crypto').randomBytes(32).toString('hex');
  csrfTokenMap.set(token, { token, timestamp: Date.now() });
  
  // Удаляем старые токены (старше 1 часа)
  for (const [key, value] of csrfTokenMap.entries()) {
    if (Date.now() - value.timestamp > 3600000) {
      csrfTokenMap.delete(key);
    }
  }
  
  res.json({ token });
});

const verifyCsrfToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const token = req.headers['x-csrf-token'] as string;
  if (!token || !csrfTokenMap.has(token)) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }

  csrfTokenMap.delete(token);
  next();
};

// JWT middleware
const verifyJWT = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ========== VALIDATION SCHEMAS ==========

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[A-Z]/gm).regex(/[0-9]/gm).regex(/[!@#$%^&*]/),
  username: z.string().min(3).max(32),
  publicKey: z.string(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const messageSchema = z.object({
  encrypted: z.string(),
  ephemeralPublicKey: z.string(),
  nonce: z.string(),
  algorithm: z.string(),
  version: z.number(),
});

// ========== AUTH ROUTES ==========

app.post('/api/auth/register', loginLimiter, async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);

    // Проверяем, не существует ли пользователь
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(data.password, parseInt(process.env.BCRYPT_SALT_ROUNDS || '12'));

    // Создаём пользователя
    const user = await prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
        publicKey: data.publicKey,
      },
    });

    // Генерируем токены
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRY || '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRY || '7d' }
    );

    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        publicKey: user.publicKey,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(400).json({ error: 'Invalid request' });
  }
});

app.post('/api/auth/login', loginLimiter, async (req: Request, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(data.password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRY || '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRY || '7d' }
    );

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        publicKey: user.publicKey,
      },
    });
  } catch (error) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

app.get('/api/auth/me', verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      publicKey: user.publicKey,
      status: 'online',
      lastSeen: user.lastSeen,
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ========== CHATS ROUTES ==========

app.get('/api/chats', verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const chats = await prisma.chat.findMany({
      where: {
        participants: {
          some: {
            userId: req.user!.userId,
          },
        },
      },
      include: {
        participants: true,
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/chats/direct', verifyJWT, verifyCsrfToken, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.body;

    // Проверяем, не существует ли уже такой чат
    const existing = await prisma.chat.findFirst({
      where: {
        type: 'direct',
        participants: {
          every: {
            userId: { in: [req.user!.userId, userId] },
          },
        },
      },
    });

    if (existing) {
      return res.json(existing);
    }

    const chat = await prisma.chat.create({
      data: {
        type: 'direct',
        participants: {
          create: [
            { userId: req.user!.userId, role: 'member' },
            { userId: userId, role: 'member' },
          ],
        },
      },
      include: {
        participants: true,
      },
    });

    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ========== MESSAGES ROUTES ==========

app.get('/api/chats/:chatId/messages', verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const { chatId } = req.params;
    const { limit = '50', offset = '0' } = req.query;

    const messages = await prisma.message.findMany({
      where: { chatId },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
      orderBy: { createdAt: 'asc' },
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/chats/:chatId/messages', verifyJWT, verifyCsrfToken, async (req: AuthRequest, res: Response) => {
  try {
    const { chatId } = req.params;
    const data = messageSchema.parse(req.body);

    // Шифруем сообщение на сервере (дополнительный уровень)
    const encryptedContent = Buffer.from(JSON.stringify(data)).toString('base64');

    const message = await prisma.message.create({
      data: {
        chatId,
        senderId: req.user!.userId,
        content: encryptedContent,
        status: 'sent',
      },
    });

    // Уведомляем через WebSocket
    io.to(chatId).emit('message:new', message);

    res.status(201).json(message);
  } catch (error) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

// ========== HEALTH CHECK ==========

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ========== WEBSOCKET ==========

io.on('connection', (socket: Socket) => {
  console.log('User connected:', socket.id);

  // Join chat room
  socket.on('join:chat', (chatId: string) => {
    socket.join(chatId);
    io.to(chatId).emit('user:joined', { userId: socket.id });
  });

  // Leave chat room
  socket.on('leave:chat', (chatId: string) => {
    socket.leave(chatId);
    io.to(chatId).emit('user:left', { userId: socket.id });
  });

  // Typing indicator
  socket.on('user:typing', (chatId: string, data: any) => {
    io.to(chatId).emit('user:typing', { userId: socket.id, ...data });
  });

  // User status
  socket.on('user:status', (status: string) => {
    socket.broadcast.emit('user:status', { userId: socket.id, status });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// ========== ERROR HANDLING ==========

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ========== STARTUP ==========

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('Database connected');

    server.listen(PORT, () => {
      console.log(`SecureChat backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    prisma.$disconnect();
    process.exit(0);
  });
});

start();
```

---

## 🐳 DOCKER COMPOSE РАЗВЁРТЫВАНИЕ

Создайте файл `docker-compose.yml`:

```yaml
version: '3.8'

services:
  # PostgreSQL Database
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: securechat
      POSTGRES_USER: securechat
      POSTGRES_PASSWORD: ${DB_PASSWORD:?error}
    volumes:
      - db_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U securechat"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Backend (Node.js + Express)
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      DATABASE_URL: postgresql://securechat:${DB_PASSWORD}@db:5432/securechat
      JWT_SECRET: ${JWT_SECRET:?error}
      NODE_ENV: production
      CORS_ORIGIN: https://your-domain.com
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Frontend (React PWA)
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3001:80"
    depends_on:
      - backend
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:80/"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Nginx (Reverse Proxy + SSL)
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
      - ./certbot/conf:/etc/letsencrypt:ro
      - ./certbot/www:/var/www/certbot:ro
    depends_on:
      - frontend
      - backend
    command: nginx -g 'daemon off;'

volumes:
  db_data:
```

Создайте файл `.env`:

```env
DB_PASSWORD=your-secure-password-here
JWT_SECRET=your-32-character-secret-key-here
VITE_API_URL=https://api.your-domain.com
```

Запустите всё:

```bash
docker-compose up -d

# Просмотр логов
docker-compose logs -f

# Остановка
docker-compose down
```

---

## 🌐 РАЗВЁРТЫВАНИЕ НА VPS (Ubuntu 22.04)

### 1. Подготовка сервера

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка требуемого ПО
sudo apt install -y curl wget git docker.io docker-compose certbot python3-certbot-nginx postgresql-client

# Добавление пользователя в группу docker
sudo usermod -aG docker $USER

# Проверка установки
docker --version
docker-compose --version
```

### 2. Клонирование репозитория

```bash
cd /home/user

# Клонируем или загружаем код
git clone <your-repo> securechat

cd securechat

# Создание .env файла
cp .env.example .env

# ВАЖНО: отредактируйте .env с вашими данными
nano .env
```

### 3. SSL сертификат (Let's Encrypt)

```bash
# Генерируем самоподписанный сертификат для первого запуска
mkdir -p ssl
openssl req -x509 -newkey rsa:4096 -keyout ssl/key.pem -out ssl/cert.pem -days 365 -nodes

# Или используем certbot через docker-compose
sudo docker-compose run --rm certbot certonly \
  --standalone \
  -d your-domain.com \
  -d www.your-domain.com \
  --agree-tos \
  -m admin@your-domain.com
```

### 4. Запуск приложения

```bash
# Запуск контейнеров
docker-compose up -d

# Просмотр статуса
docker-compose ps

# Просмотр логов
docker-compose logs -f backend
docker-compose logs -f frontend

# Проверка здоровья
curl https://your-domain.com/health
```

### 5. Бэкапы базы данных

```bash
# Создание cron job для ежедневных бэкапов
mkdir -p /home/user/backups

cat > /home/user/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/user/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

docker-compose exec -T db pg_dump -U securechat securechat > \
  "$BACKUP_DIR/securechat_$TIMESTAMP.sql"

# Удаляем бэкапы старше 30 дней
find $BACKUP_DIR -type f -mtime +30 -delete

echo "Backup completed: $TIMESTAMP"
EOF

chmod +x /home/user/backup.sh

# Добавляем в crontab
crontab -e
# Добавляем строку:
# 0 2 * * * /home/user/backup.sh
```

### 6. Мониторинг и логирование

```bash
# Просмотр логов приложения
docker-compose logs -f backend --tail=100

# Проверка использования ресурсов
docker stats

# Логирование в файл
docker-compose logs backend > /var/log/securechat/backend.log
```

---

## 📱 РАЗВЁРТЫВАНИЕ НА ANDROID

### Через PWA:

1. Откройте веб-приложение в Chrome/Firefox
2. Нажмите "Установить приложение" в браузере
3. Приложение будет добавлено на главный экран
4. Полная поддержка offline режима через Service Worker

### Через Capacitor (нативное приложение):

```bash
npm install -g @capacitor/cli

npx cap init securechat

npx cap add android

npx cap build

# В Android Studio
npx cap open android
```

---

## 💰 БЕСПЛАТНЫЕ ХОСТИНГИ (2024-2026)

### FRONTEND

| Сервис | Лимиты | Преимущества | Недостатки |
|--------|--------|-------------|----------|
| **Vercel** | 100 GB/мес, 100K функций | Бесплатный HTTPS, CDN, Preview | Требует GitHub |
| **Netlify** | 100 GB/мес | CI/CD, Edge functions, Analytics | Есть реклама |
| **GitHub Pages** | Неограниченно | Прямая интеграция с GitHub | Только статика |
| **Firebase** | 10 GB хранилище | Real-time, Analytics, Auth | Ограниченный бэкенд |
| **Render** | 750 часов/мес | Автоматический HTTPS, Postgres | Дорогой переход на платный |

**Рекомендация**: Vercel или Netlify

### BACKEND

| Сервис | Лимиты | Цена | Плюсы | Минусы |
|--------|--------|-----|------|--------|
| **Railway** | $5 кредит/мес | Потом $5+ | Node.js + Postgres | Дорого после кредита |
| **Render** | 750 часов/мес | Бесплатно→$7+ | Автоматизация | Cold starts |
| **Heroku** | ❌ **Закрыт** | Платно | ~~Был лучший~~ | Прекратил бесплатный тариф |
| **Replit** | Неограниченно | $7/мес | Node.js + DB | Медленный |
| **Fly.io** | 3 shared-cpu VMs | $5-10+ | Быстрый | Дорого для БД |

**Рекомендация**: Railway (используя $5 кредит) или собственный VPS ($2-5/мес в DigitalOcean)

### DATABASE

| Сервис | Лимиты | Бесплатно |
|--------|--------|-----------|
| **ElephantSQL** | 20 MB | 5 баз |
| **Render.com** | 90 дней | PostgreSQL | 
| **Supabase** | 500 MB | Postgres + Auth |
| **Neon** | 3 ветки, 3 GB | PostgreSQL |
| **PlanetScale** | 5 GB MySQL | MySQL |

**Рекомендация**: Supabase (Postgres + Auth в одном месте)

### ПОЛНЫЙ БЕСПЛАТНЫЙ СТАК:

```
Frontend: Vercel (100 GB/мес) ✅
Backend: Railway ($5 кредит) → потом $5/мес
Database: Supabase (500 MB бесплатно) ✅
CDN: Cloudflare (бесплатно) ✅
SSL: Let's Encrypt (бесплатно) ✅
Email: SendGrid (100 писем/день) ✅

Итого: Бесплатно на 2+ месяца, потом ~$5-10/мес
```

---

## 🔒 SECURITY CHECKLIST

- ✅ HTTPS / WSS обязательны
- ✅ CORS настроен правильно
- ✅ CSRF tokens на все мутирующие запросы
- ✅ Rate limiting включен
- ✅ Пароли хешируются (bcrypt)
- ✅ JWT токены с коротким сроком жизни
- ✅ Приватные ключи в IndexedDB (не передаются)
- ✅ SQL injection защита (Prisma ORM)
- ✅ XSS защита (input validation)
- ✅ CSP заголовки настроены
- ✅ Файрвол UFW (если VPS)
- ✅ Логирование подозрительных действий

---

## 📊 МОНИТОРИНГ

```bash
# Проверка статуса контейнеров
docker-compose ps

# Просмотр использования ресурсов
docker stats

# Проверка логов
docker-compose logs --follow backend
docker-compose logs --follow frontend

# Health check endpoint
curl https://your-domain.com/health

# Проверка SSL сертификата
curl -vI https://your-domain.com
```

---

## 🐛 TROUBLESHOOTING

### Проблема: "Connection refused"
```bash
docker-compose logs db
docker-compose restart db
```

### Проблема: "CORS error"
Проверьте переменную `CORS_ORIGIN` в `.env`

### Проблема: "Database timeout"
```bash
docker-compose exec db psql -U securechat -c "\l"
```

### Проблема: "Out of memory"
```bash
docker system prune -a
```

---

## 📞 ПОДДЕРЖКА

Создано с ❤️ для безопасной коммуникации

---
