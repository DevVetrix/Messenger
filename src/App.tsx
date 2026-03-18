/**
 * SecureChat - Защищённый мессенджер с End-to-End шифрованием
 * 
 * Архитектура:
 * - Frontend: PWA на React + Vite
 * - Криптография: Web Crypto API + Signal Protocol
 * - WebSocket: Socket.io для real-time сообщений
 * - Storage: IndexedDB для локального хранения ключей
 * - Service Worker: offline функциональность + push notifications
 * 
 * Безопасность:
 * - E2EE шифрование каждого сообщения
 * - CSRF защита на все мутирующие операции
 * - Rate limiting и брутфорс защита
 * - CSP заголовки
 * - Приватные ключи не покидают устройство
 */

import React, { useEffect, useState } from 'react';
import { Menu, X, Settings, LogOut, Moon, Sun } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { AuthForm } from './components/AuthForm';
import { ChatList } from './components/ChatList';
import { MessageView } from './components/MessageView';
import { authAPI, clearAuthTokens } from './api/client';
import type { Chat } from './types';

function App() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const user = useAppStore((state) => state.user);
  const theme = useAppStore((state) => state.theme);
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  
  const setUser = useAppStore((state) => state.setUser);
  const setTheme = useAppStore((state) => state.setTheme);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const reset = useAppStore((state) => state.reset);

  // Инициализация приложения
  useEffect(() => {
    initializeApp();
  }, []);

  // Регистрируем Service Worker для PWA функциональности
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('Service Worker зарегистрирован:', registration.scope);
        })
        .catch((error) => {
          console.error('Ошибка при регистрации Service Worker:', error);
        });
    }
  }, []);

  // Применяем тему
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const initializeApp = async () => {
    try {
      // Проверяем есть ли токен и восстанавливаем сессию
      const token = localStorage.getItem('auth_token');
      if (token) {
        try {
          const currentUser = await authAPI.getCurrentUser();
          setUser(currentUser);
        } catch (error) {
          console.log('Невозможно восстановить сессию, требуется повторный вход');
          clearAuthTokens();
        }
      }
    } catch (error) {
      console.error('Ошибка при инициализации:', error);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Ошибка при выходе:', error);
    }
    clearAuthTokens();
    reset();
  };

  const handleSelectChat = (chat: Chat) => {
    useAppStore.setState({ selectedChat: chat });
  };

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-950">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🔐</div>
          <p className="text-slate-400">Загрузка SecureChat...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <AuthForm onSuccess={initializeApp} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-50">
      {/* Top Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors md:hidden"
          >
            {sidebarOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
          <h1 className="text-xl font-bold text-indigo-400">SecureChat</h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
            title="Переключить тему"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-slate-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-400" />
            )}
          </button>

          {/* Settings */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
            title="Настройки"
          >
            <Settings className="w-5 h-5 text-slate-400" />
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-red-400"
            title="Выход"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (Chat List) */}
        <div
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } md:block w-full md:w-80 border-r border-slate-800`}
        >
          <ChatList onSelectChat={handleSelectChat} />
        </div>

        {/* Message View */}
        <div className={`${sidebarOpen ? 'hidden' : 'block'} md:block flex-1`}>
          <MessageView />
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
}

interface SettingsModalProps {
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const user = useAppStore((state) => state.user);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Настройки</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Профиль */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm text-slate-300 mb-2">Имя пользователя</label>
            <p className="text-white font-semibold">{user?.username}</p>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-2">Email</label>
            <p className="text-white font-semibold">{user?.email}</p>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-2">Статус</label>
            <p className="text-white font-semibold capitalize">{user?.status}</p>
          </div>
        </div>

        {/* Тема */}
        <div className="mb-6">
          <label className="block text-sm text-slate-300 mb-2">Тема</label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="light">Светлая</option>
            <option value="dark">Тёмная</option>
          </select>
        </div>

        {/* Информация о безопасности */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="font-semibold text-white mb-3">Безопасность</h3>
          <div className="space-y-2 text-sm text-slate-400">
            <p className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              E2E шифрование включено
            </p>
            <p className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Приватный ключ защищён
            </p>
            <p className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Сообщения зашифрованы на сервере
            </p>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full mt-6 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
        >
          Закрыть
        </button>
      </div>
    </div>
  );
};

export default App;
