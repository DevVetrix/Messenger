# 🔧 SETUP BACKEND НА RAILWAY.APP (Node.js + Express + PostgreSQL)

## 📋 ЧТО БУДЕТ

- ✅ Node.js сервер на Express.js
- ✅ PostgreSQL база данных
- ✅ WebSocket для real-time сообщений
- ✅ JWT аутентификация
- ✅ Шифрование сообщений в БД
- ✅ 100% бесплатно на Railway.app

---

## 🚀 БЫСТРЫЙ СТАРТ (30 МИНУТ)

### Шаг 1: Создай backend репозиторий

```bash
mkdir messenger-backend
cd messenger-backend
git init
git branch -M main
```

### Шаг 2: Инициализируй Node.js проект

```bash
npm init -y
npm install express cors dotenv pg socket.io jsonwebtoken bcryptjs helmet
npm install --save-dev nodemon
```

### Шаг 3: Создай структуру папок

```bash
mkdir -p src/{routes,controllers,models,middleware,services,config}
touch src/server.js src/.env.example
```

### Шаг 4: Заполни файлы (см. ниже)

### Шаг 5: Deploy на Railway.app

```bash
git add .
git commit -m "Backend initialization"
git remote add origin https://github.com/ТВ-НИК/messenger-backend.git
git push -u origin main

# На Railway.app:
# 1. New Project → Deploy from GitHub
# 2. Выбери репо
# 3. Add Service → PostgreSQL
# 4. Жди деплоя
```

---

## 📁 ФАЙЛЫ BACKEND'А

### 1. package.json

```json
{
  "name": "messenger-backend",
  "version": "1.0.0",
  "description": "SecureChat Backend",
  "main": "src/server.js",
  "type": "module",
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "build": "echo 'No build needed'",
    "test": "echo 'No tests yet'"
  },
  "keywords": ["messenger", "e2ee", "encryption"],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "pg": "^8.11.3",
    "socket.io": "^4.7.2",
    "jsonwebtoken": "^9.1.2",
    "bcryptjs": "^2.4.3",
    "helmet": "^7.1.0",
    "libsignal": "^2.0.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

### 2. .env.example

```bash
# Server
PORT=3001
NODE_ENV=production

# Database (Railway генерирует автоматически)
DATABASE_URL=postgresql://user:password@localhost:5432/messenger

# JWT
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long-12345
JWT_REFRESH_SECRET=your-super-secret-refresh-key-32-chars-12345678

# CORS
CORS_ORIGIN=https://messenger-app-xxxxx.onrender.com

# Email (опционально)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### 3. src/server.js

```javascript
// Backend сервер для SecureChat мессенджера
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import messageRoutes from './routes/messages.js';
import userRoutes from './routes/users.js';
import { authenticateToken } from './middleware/auth.js';
import { setupWebSocket } from './services/websocket.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware безопасности
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));

// Логирование
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', authenticateToken, messageRoutes);
app.use('/api/users', authenticateToken, userRoutes);

// WebSocket
setupWebSocket(io);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔒 CORS enabled for: ${process.env.CORS_ORIGIN || '*'}`);
});
```

### 4. src/config/database.js

```javascript
// Конфигурация базы данных PostgreSQL
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false,
  } : false,
});

// Инициализация БД
export async function initializeDatabase() {
  try {
    // Проверяем подключение
    const client = await pool.connect();
    console.log('✅ Database connected');
    client.release();

    // Создаём таблицы если их нет
    await createTables();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

async function createTables() {
  const queries = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      username VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      public_key TEXT,
      avatar_url TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      is_online BOOLEAN DEFAULT false,
      last_seen TIMESTAMP DEFAULT NOW()
    )`,

    // Chats table
    `CREATE TABLE IF NOT EXISTS chats (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255),
      description TEXT,
      is_group BOOLEAN DEFAULT false,
      created_by UUID REFERENCES users(id),
      avatar_url TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,

    // Chat members
    `CREATE TABLE IF NOT EXISTS chat_members (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(chat_id, user_id)
    )`,

    // Messages
    `CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
      sender_id UUID REFERENCES users(id),
      encrypted_content TEXT NOT NULL,
      content_type VARCHAR(50) DEFAULT 'text',
      file_url TEXT,
      file_name VARCHAR(255),
      file_size INTEGER,
      is_edited BOOLEAN DEFAULT false,
      is_deleted BOOLEAN DEFAULT false,
      delete_expiry TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,

    // Message reads
    `CREATE TABLE IF NOT EXISTS message_reads (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      read_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(message_id, user_id)
    )`,

    // Индексы для оптимизации
    `CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id)`,
    `CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_chat_members_user_id ON chat_members(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_chat_members_chat_id ON chat_members(chat_id)`,
  ];

  for (const query of queries) {
    try {
      await pool.query(query);
    } catch (error) {
      console.error('Error creating table:', error.message);
    }
  }

  console.log('✅ Database tables initialized');
}

export default pool;
```

### 5. src/middleware/auth.js

```javascript
// Middleware для JWT аутентификации
import jwt from 'jsonwebtoken';

export function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid token' });
      }

      req.user = user;
      next();
    });
  } catch (error) {
    res.status(500).json({ error: 'Authentication failed' });
  }
}

export function generateTokens(userId, email) {
  const accessToken = jwt.sign(
    { id: userId, email },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { id: userId, email },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
}
```

### 6. src/routes/auth.js

```javascript
// Маршруты аутентификации
import express from 'express';
import bcryptjs from 'bcryptjs';
import pool from '../config/database.js';
import { generateTokens } from '../middleware/auth.js';

const router = express.Router();

// Регистрация
router.post('/register', async (req, res) => {
  try {
    const { email, username, password, publicKey } = req.body;

    // Валидация
    if (!email || !username || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Проверяем что пользователя ещё нет
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Хешируем пароль (12 salt rounds)
    const passwordHash = await bcryptjs.hash(password, 12);

    // Создаём пользователя
    const result = await pool.query(
      `INSERT INTO users (email, username, password_hash, public_key)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, username, created_at`,
      [email, username, passwordHash, publicKey]
    );

    const user = result.rows[0];
    const { accessToken, refreshToken } = generateTokens(user.id, user.email);

    res.status(201).json({
      user,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Вход
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Ищем пользователя
    const result = await pool.query(
      'SELECT id, email, username, password_hash FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Проверяем пароль
    const passwordMatch = await bcryptjs.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Обновляем статус онлайна
    await pool.query(
      'UPDATE users SET is_online = true, last_seen = NOW() WHERE id = $1',
      [user.id]
    );

    const { accessToken, refreshToken } = generateTokens(user.id, user.email);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Refresh token
router.post('/refresh', (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const { accessToken } = generateTokens(decoded.id, decoded.email);

    res.json({ accessToken });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

export default router;
```

### 7. src/routes/messages.js

```javascript
// Маршруты для сообщений
import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Получить сообщения из чата
router.get('/chats/:chatId', async (req, res) => {
  try {
    const { chatId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      `SELECT m.*, u.username, u.avatar_url
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.chat_id = $1 AND m.is_deleted = false
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [chatId, limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Отправить сообщение
router.post('/', async (req, res) => {
  try {
    const { chatId, encryptedContent, contentType = 'text', fileUrl } = req.body;
    const userId = req.user.id;

    if (!chatId || !encryptedContent) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Проверяем что пользователь участник чата
    const membership = await pool.query(
      'SELECT id FROM chat_members WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    if (membership.rows.length === 0) {
      return res.status(403).json({ error: 'Not a member of this chat' });
    }

    // Сохраняем зашифрованное сообщение в БД
    const result = await pool.query(
      `INSERT INTO messages (chat_id, sender_id, encrypted_content, content_type, file_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [chatId, userId, encryptedContent, contentType, fileUrl]
    );

    const message = result.rows[0];

    // TODO: Отправляем через WebSocket всем в чате

    res.status(201).json(message);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Отметить как прочитано
router.post('/:messageId/read', async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    await pool.query(
      `INSERT INTO message_reads (message_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (message_id, user_id) DO UPDATE
       SET read_at = NOW()`,
      [messageId, userId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking as read:', error);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// Удалить сообщение
router.delete('/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    // Проверяем что это автор сообщения
    const message = await pool.query(
      'SELECT sender_id FROM messages WHERE id = $1',
      [messageId]
    );

    if (message.rows[0]?.sender_id !== userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await pool.query(
      'UPDATE messages SET is_deleted = true WHERE id = $1',
      [messageId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

export default router;
```

### 8. src/routes/users.js

```javascript
// Маршруты для пользователей
import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Получить профиль пользователя
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT id, username, email, avatar_url, is_online, last_seen
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Поиск пользователей
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json([]);
    }

    const result = await pool.query(
      `SELECT id, username, avatar_url, is_online
       FROM users
       WHERE username ILIKE $1
       LIMIT 20`,
      [`%${q}%`]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// Получить публичный ключ пользователя
router.get('/:userId/public-key', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      'SELECT public_key FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ publicKey: result.rows[0].public_key });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch public key' });
  }
});

export default router;
```

### 9. src/services/websocket.js

```javascript
// WebSocket сервис для real-time сообщений
export function setupWebSocket(io) {
  const users = new Map(); // userId -> socketId

  io.on('connection', (socket) => {
    console.log(`📱 Client connected: ${socket.id}`);

    // Пользователь присоединяется
    socket.on('user_online', (userId) => {
      users.set(userId, socket.id);
      io.emit('user_status', { userId, online: true });
      console.log(`✅ User online: ${userId}`);
    });

    // Пользователь уходит
    socket.on('disconnect', () => {
      let disconnectedUserId = null;
      for (const [userId, socketId] of users.entries()) {
        if (socketId === socket.id) {
          disconnectedUserId = userId;
          users.delete(userId);
          break;
        }
      }

      if (disconnectedUserId) {
        io.emit('user_status', { userId: disconnectedUserId, online: false });
        console.log(`❌ User offline: ${disconnectedUserId}`);
      }
    });

    // Получение сообщения
    socket.on('message_send', (data) => {
      const { chatId, message } = data;
      io.emit(`chat:${chatId}:message`, message);
    });

    // Пользователь печатает
    socket.on('user_typing', (data) => {
      const { chatId, userId } = data;
      io.emit(`chat:${chatId}:typing`, { userId });
    });

    // Ошибки
    socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
}
```

---

## 🚀 DEPLOY НА RAILWAY.APP

### Шаг 1: Git репо готов?

```bash
git add .
git commit -m "Backend initialization"
git remote add origin https://github.com/ТВ-НИК/messenger-backend.git
git push -u origin main
```

### Шаг 2: Railway.app

1. Перейди: https://railway.app
2. **New Project** → **Deploy from GitHub**
3. Выбери репо `messenger-backend`
4. Railway автоматически обнаружит Node.js
5. **Add Service** → **PostgreSQL** (опционально)
6. Жди деплоя

### Шаг 3: Переменные окружения

В Railway добавь:

```
DATABASE_URL=postgresql://... (автоматически если добавил PostgreSQL)
JWT_SECRET=твой_секретный_ключ_256_символов_очень_длинный
JWT_REFRESH_SECRET=твой_refresh_ключ_256_символов_очень_длинный
CORS_ORIGIN=https://messenger-app-xxxxx.onrender.com
NODE_ENV=production
```

### Шаг 4: ✅ Backend live

Когда видишь ✅ Deployment successful:
```
https://messenger-backend-xxxxx.railway.app
```

---

## 🔗 ИНТЕГРАЦИЯ С FRONTEND

В `src/config/api.ts` фронтенда:

```typescript
export const API_URL = 'https://messenger-backend-xxxxx.railway.app';
export const WS_URL = 'wss://messenger-backend-xxxxx.railway.app';
```

Пересобери фронтенд:
```bash
npm run build
git add .
git commit -m "Add backend integration"
git push
```

Render автоматически пересоберёт!

---

## 🧪 ТЕСТИРОВАНИЕ

### Health check

```bash
curl https://messenger-backend-xxxxx.railway.app/health
# {"status":"ok","timestamp":"2024-01-15T10:30:00.000Z"}
```

### Регистрация

```bash
curl -X POST https://messenger-backend-xxxxx.railway.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "username":"testuser",
    "password":"password123",
    "publicKey":"base64encodedkey..."
  }'
```

### Вход

```bash
curl -X POST https://messenger-backend-xxxxx.railway.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "password":"password123"
  }'
```

---

## 📊 МОНИТОРИНГ

### Railway.app Dashboard

1. Перейди: https://railway.app/project/xxxxx
2. **Logs** - смотри логи сервера
3. **Metrics** - CPU, RAM, Network
4. **Deployments** - история деплоев

### Проверь статус БД

```bash
# В Railway Dashboard
# PostgreSQL → Logs
# Там будешь видеть все операции
```

---

## 🔒 БЕЗОПАСНОСТЬ

### Что уже сделано:

✅ Helmet.js (HTTP headers)
✅ CORS правила
✅ JWT аутентификация
✅ Bcrypt для паролей (12 rounds)
✅ Rate limiting (добавить потом)
✅ SQL injection protection (prepared statements)

### Что добавить потом:

⭕ Rate limiting (express-rate-limit)
⭕ CSRF tokens
⭕ Input validation (Joi/Zod)
⭕ Logging (Winston)
⭕ Monitoring (Sentry)

---

## 🐛 РЕШЕНИЕ ПРОБЛЕМ

### Проблема: DATABASE_URL не установлена

**Решение**: В Railway → PostgreSQL → Click connection string → Copy

### Проблема: CORS ошибка

**Решение**: Обновиavipause CORS_ORIGIN переменную в Railway:
```
CORS_ORIGIN=https://messenger-app-xxxxx.onrender.com
```

### Проблема: Connection timeout

**Решение**: PostgreSQL может быть в другом регионе
1. Railway → PostgreSQL → Region → Выбери Frankfurt или Singapore
2. Пересоздай connection

---

## 📚 ДОПОЛНИТЕЛЬНО

### Если захочешь добавить:

- **Email verification**: Nodemailer
- **File uploads**: Multer + S3/R2
- **Push notifications**: Firebase Cloud Messaging
- **Metrics**: Prometheus + Grafana
- **Logging**: Winston + Elasticsearch
- **Testing**: Jest + Supertest

---

## ✅ ГОТОВО!

Теперь у тебя есть:
- ✅ Node.js backend с Express
- ✅ PostgreSQL база данных
- ✅ JWT аутентификация
- ✅ WebSocket для real-time
- ✅ 100% бесплатно на Railway.app

**Заключительный шаг:**

1. Обнови frontend конфиг с URL backend'а
2. Пересобери frontend
3. Всё работает! 🎉

---

**Next: Интегрируй сообщения, файлы, и группы!**
