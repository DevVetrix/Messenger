/**
 * Service Worker для PWA мессенджера
 * Функциональность:
 * - Оффлайн режим (кеширование)
 * - Push уведомления
 * - Фоновая синхронизация
 * - Периодическая синхронизация
 */

const CACHE_NAME = 'messenger-cache-v1';
const RUNTIME_CACHE = 'messenger-runtime-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

/**
 * Установка Service Worker
 * Кешируем критические ресурсы для работы оффлайн
 */
self.addEventListener('install', (event) => {
  console.log('📦 Service Worker: установка...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(STATIC_ASSETS)
          .catch(err => {
            console.warn('Некоторые ресурсы недоступны при установке:', err);
            return cache.addAll(STATIC_ASSETS.filter(url => url !== '/'));
          });
      })
      .then(() => self.skipWaiting())
  );
});

/**
 * Активация Service Worker
 * Очищаем старые кеши
 */
self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker: активация...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
              console.log('Удаляю старый кеш:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

/**
 * Перехват запросов (Network First стратегия)
 * Сначала пытаемся получить с сервера, если не работает - берём из кеша
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Не кешируем API запросы к /api/*
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Кешируем успешные GET запросы
          if (request.method === 'GET' && response.status === 200) {
            const clonedResponse = response.clone();
            caches.open(RUNTIME_CACHE)
              .then(cache => cache.put(request, clonedResponse));
          }
          return response;
        })
        .catch(() => {
          // Если нет интернета - возвращаем из кеша
          return caches.match(request)
            .then(cachedResponse => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // Если нет кеша - возвращаем JSON с ошибкой
              return new Response(
                JSON.stringify({ error: 'Offline' }),
                {
                  status: 503,
                  headers: { 'Content-Type': 'application/json' },
                }
              );
            });
        })
    );
    return;
  }

  // Для HTML, CSS, JS - Cache First стратегия
  if (
    request.method === 'GET' &&
    (url.pathname.endsWith('.html') ||
     url.pathname.endsWith('.js') ||
     url.pathname.endsWith('.css') ||
     url.pathname.endsWith('.json') ||
     url.pathname.endsWith('.woff2') ||
     url.pathname.endsWith('.png') ||
     url.pathname.endsWith('.jpg') ||
     url.pathname.endsWith('.svg'))
  ) {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          if (cachedResponse) {
            // Обновляем кеш в фоне
            fetch(request)
              .then(response => {
                if (response && response.status === 200) {
                  const clonedResponse = response.clone();
                  caches.open(CACHE_NAME)
                    .then(cache => cache.put(request, clonedResponse));
                }
              })
              .catch(err => console.log('Фоновое обновление кеша упало:', err));
            
            return cachedResponse;
          }

          return fetch(request)
            .then((response) => {
              if (!response || response.status !== 200 || response.type !== 'basic') {
                return response;
              }

              const clonedResponse = response.clone();
              caches.open(CACHE_NAME)
                .then(cache => cache.put(request, clonedResponse));

              return response;
            })
            .catch(() => {
              // Возвращаем заглушку если нет кеша
              if (request.destination === 'document') {
                return caches.match('/index.html');
              }
              return null;
            });
        })
    );
    return;
  }

  // Для остального - Network First
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clonedResponse = response.clone();
          caches.open(RUNTIME_CACHE)
            .then(cache => cache.put(request, clonedResponse));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

/**
 * Push уведомления
 */
self.addEventListener('push', (event) => {
  console.log('📬 Получено push уведомление');

  let notificationData = {
    title: 'Новое сообщение',
    body: 'У вас есть новое сообщение',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'messenger-notification',
    requireInteraction: false,
  };

  if (event.data) {
    try {
      notificationData = {
        ...notificationData,
        ...event.data.json(),
      };
    } catch (err) {
      notificationData.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      tag: notificationData.tag,
      requireInteraction: notificationData.requireInteraction,
      data: {
        url: '/',
        timestamp: Date.now(),
      },
    })
  );
});

/**
 * Клик по уведомлению
 */
self.addEventListener('notificationclick', (event) => {
  console.log('👆 Клик по уведомлению');
  event.notification.close();

  const urlToOpen = event.notification.data.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window' })
      .then((clientList) => {
        // Проверяем есть ли уже открытая вкладка с приложением
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        // Если нет - открываем новую вкладку
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

/**
 * Закрытие уведомления
 */
self.addEventListener('notificationclose', (event) => {
  console.log('❌ Уведомление закрыто');
  event.notification.close();
});

/**
 * Фоновая синхронизация (когда вернётся интернет)
 */
self.addEventListener('sync', (event) => {
  console.log('🔄 Фоновая синхронизация:', event.tag);

  if (event.tag === 'sync-messages') {
    event.waitUntil(
      // Синхронизируем очередь сообщений
      (async () => {
        try {
          const db = await openIndexedDB();
          const pendingMessages = await getPendingMessages(db);
          
          for (const msg of pendingMessages) {
            try {
              await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(msg),
              });
              await deletePendingMessage(db, msg.id);
            } catch (err) {
              console.error('Ошибка при синхронизации сообщения:', err);
              throw err;
            }
          }
        } catch (err) {
          console.error('Фоновая синхронизация не удалась:', err);
          throw err;
        }
      })()
    );
  }
});

/**
 * Вспомогательные функции для IndexedDB
 */
function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('MessengerDB', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getPendingMessages(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['pendingMessages'], 'readonly');
    const store = transaction.objectStore('pendingMessages');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function deletePendingMessage(db, messageId) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['pendingMessages'], 'readwrite');
    const store = transaction.objectStore('pendingMessages');
    const request = store.delete(messageId);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Периодическая синхронизация (каждые 30 минут)
 * Требует соответствующего разрешения от пользователя
 */
self.addEventListener('periodicsync', (event) => {
  console.log('⏰ Периодическая синхронизация:', event.tag);

  if (event.tag === 'sync-chats') {
    event.waitUntil(
      fetch('/api/chats')
        .then(response => response.json())
        .catch(err => console.log('Периодическая синхронизация упала:', err))
    );
  }
});

// Логирование для отладки
console.log('✅ Service Worker загружен успешно');
