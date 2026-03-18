/**
 * API клиент для SecureChat
 * Обеспечивает безопасную коммуникацию с бэкендом
 * - Автоматическое добавление CSRF токенов
 * - Обновление access token через refresh token
 * - Обработка ошибок
 * - Логирование подозрительных действий
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '../types';

// ========== Конфигурация ==========
const API_BASE_URL = (import.meta as any).env.VITE_API_URL || 'https://api.securechat.local';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const TOKEN_STORAGE_KEY = 'auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'refresh_token';

/**
 * Инстанс axios с предустановками для безопасности
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true, // Отправляем cookies
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    // CSP требует явного указания
    'X-Requested-With': 'XMLHttpRequest'
  }
});

/**
 * Флаг для предотвращения бесконечного цикла при обновлении токена
 */
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

/**
 * Подписываем на обновление токена
 */
function onRefreshed(token: string) {
  refreshSubscribers.forEach(callback => callback(token));
}

/**
 * Добавляем subscriber на обновление токена
 */
function addRefreshSubscriber(callback: (token: string) => void) {
  refreshSubscribers.push(callback);
}

/**
 * Request Interceptor - добавляем токен и CSRF токен к каждому запросу
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Добавляем access token если существует
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Добавляем CSRF токен для POST, PUT, DELETE запросов
    if (['post', 'put', 'delete', 'patch'].includes(config.method?.toLowerCase() || '')) {
      const csrfToken = await getCSRFToken();
      if (csrfToken) {
        config.headers[CSRF_HEADER_NAME] = csrfToken;
      }
    }

    // Логируем запросы в development
    if ((import.meta as any).env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    }

    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor - обработка ошибок и refresh token
 */
apiClient.interceptors.response.use(
  (response) => {
    // Логируем успешные ответы в development
    if ((import.meta as any).env.DEV) {
      console.log(`[API] Response: ${response.status}`, response.config.url);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // 401 - Token истёк
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Дожидаемся обновления токена
        return new Promise((resolve) => {
          addRefreshSubscriber((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();
        isRefreshing = false;
        onRefreshed(newToken);
        refreshSubscribers = [];

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        // Очищаем токены при неудачном обновлении
        clearAuthTokens();
        // Редирект на страницу логина будет в компоненте
        window.dispatchEvent(new CustomEvent('auth:logout'));
        return Promise.reject(refreshError);
      }
    }

    // Логируем ошибки
    logApiError(error);

    // 403 - CSRF токен невалиден
    if (error.response?.status === 403) {
      // Очищаем CSRF токен и пробуем ещё раз
      sessionStorage.removeItem('csrf_token');
      if (!originalRequest._retry) {
        originalRequest._retry = true;
        return apiClient(originalRequest);
      }
    }

    // 429 - Too Many Requests (rate limit)
    if (error.response?.status === 429) {
      const retryAfter = error.response.headers['retry-after'];
      console.warn(`[API] Rate limited. Retry after ${retryAfter}s`);
    }

    return Promise.reject(error);
  }
);

/**
 * Получаем CSRF токен с сервера
 * Кешируем на сессию для минимизации запросов
 */
async function getCSRFToken(): Promise<string | null> {
  try {
    const cached = sessionStorage.getItem('csrf_token');
    if (cached) return cached;

    const response = await axios.get(`${API_BASE_URL}/api/csrf-token`, {
      withCredentials: true
    });

    const token = response.data.token;
    sessionStorage.setItem('csrf_token', token);
    return token;
  } catch (error) {
    console.error('[API] Error getting CSRF token:', error);
    return null;
  }
}

/**
 * Обновляем access token используя refresh token
 */
async function refreshAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  try {
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/refresh`,
      { refreshToken },
      { withCredentials: true }
    );

    const { accessToken } = response.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    return accessToken;
  } catch (error) {
    console.error('[API] Error refreshing token:', error);
    throw error;
  }
}

/**
 * Логируем ошибки API для анализа безопасности
 */
function logApiError(error: AxiosError) {
  const errorData: any = {
    timestamp: new Date().toISOString(),
    method: error.config?.method?.toUpperCase(),
    url: error.config?.url,
    status: error.response?.status,
    statusText: error.response?.statusText,
    message: error.message
  };

  // Логируем критические ошибки
  if (error.response?.status && error.response.status >= 500) {
    console.error('[API] Server error:', errorData);
  } else if (error.response?.status === 403) {
    console.warn('[API] Forbidden:', errorData);
  } else if (error.response?.status === 401) {
    console.warn('[API] Unauthorized:', errorData);
  }

  // В production отправляем на сервер для анализа
  if (!(import.meta as any).env.DEV && error.response?.status && error.response.status >= 500) {
    // Отправляем логи (можно использовать сервис типа Sentry)
    try {
      axios.post(`${API_BASE_URL}/api/logs`, errorData, { withCredentials: true });
    } catch (logError) {
      console.error('[API] Error sending log:', logError);
    }
  }
}

/**
 * Сохраняем токены аутентификации
 */
export function setAuthTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
}

/**
 * Получаем текущий access token
 */
export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

/**
 * Очищаем все токены (при логауте)
 */
export function clearAuthTokens(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem('csrf_token');
  refreshSubscribers = [];
}

// ========== API Методы ==========

/**
 * Аутентификация
 */
export const authAPI = {
  register: async (email: string, password: string, username: string, publicKey: string) => {
    const response = await apiClient.post<AuthResponse>('/api/auth/register', {
      email,
      password,
      username,
      publicKey
    });
    return response.data;
  },

  login: async (email: string, password: string) => {
    const response = await apiClient.post<AuthResponse>('/api/auth/login', {
      email,
      password
    });
    return response.data;
  },

  logout: async () => {
    await apiClient.post('/api/auth/logout');
  },

  getCurrentUser: async () => {
    const response = await apiClient.get('/api/auth/me');
    return response.data;
  }
};

/**
 * Чаты
 */
export const chatsAPI = {
  getChats: async () => {
    const response = await apiClient.get('/api/chats');
    return response.data;
  },

  getChat: async (chatId: string) => {
    const response = await apiClient.get(`/api/chats/${chatId}`);
    return response.data;
  },

  createDirectChat: async (userId: string) => {
    const response = await apiClient.post('/api/chats/direct', { userId });
    return response.data;
  },

  createGroupChat: async (name: string, description?: string, userIds?: string[]) => {
    const response = await apiClient.post('/api/chats/group', {
      name,
      description,
      userIds
    });
    return response.data;
  },

  updateChat: async (chatId: string, data: any) => {
    const response = await apiClient.put(`/api/chats/${chatId}`, data);
    return response.data;
  },

  deleteChat: async (chatId: string) => {
    await apiClient.delete(`/api/chats/${chatId}`);
  }
};

/**
 * Сообщения
 */
export const messagesAPI = {
  getMessages: async (chatId: string, limit = 50, offset = 0) => {
    const response = await apiClient.get(`/api/chats/${chatId}/messages`, {
      params: { limit, offset }
    });
    return response.data;
  },

  sendMessage: async (chatId: string, encryptedMessage: any) => {
    const response = await apiClient.post(`/api/chats/${chatId}/messages`, encryptedMessage);
    return response.data;
  },

  updateMessage: async (chatId: string, messageId: string, data: any) => {
    const response = await apiClient.put(
      `/api/chats/${chatId}/messages/${messageId}`,
      data
    );
    return response.data;
  },

  deleteMessage: async (chatId: string, messageId: string, forAll = false) => {
    await apiClient.delete(`/api/chats/${chatId}/messages/${messageId}`, {
      params: { forAll }
    });
  },

  markAsRead: async (chatId: string, messageId: string) => {
    await apiClient.post(
      `/api/chats/${chatId}/messages/${messageId}/read`
    );
  }
};

/**
 * Пользователи
 */
export const usersAPI = {
  searchUsers: async (query: string) => {
    const response = await apiClient.get('/api/users/search', {
      params: { q: query }
    });
    return response.data;
  },

  getUser: async (userId: string) => {
    const response = await apiClient.get(`/api/users/${userId}`);
    return response.data;
  },

  updateProfile: async (data: any) => {
    const response = await apiClient.put('/api/users/profile', data);
    return response.data;
  },

  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await apiClient.post('/api/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};

/**
 * Файлы
 */
export const filesAPI = {
  uploadFile: async (file: File, encryptionKey?: string, onProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append('file', file);
    if (encryptionKey) {
      formData.append('encryptionKey', encryptionKey);
    }

    const response = await apiClient.post('/api/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total) {
          const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
          onProgress?.(progress);
        }
      }
    });
    return response.data;
  },

  getFile: async (fileId: string) => {
    const response = await apiClient.get(`/api/files/${fileId}`, {
      responseType: 'arraybuffer'
    });
    return response.data;
  }
};

export default apiClient;
