/**
 * Zustand store для управления состоянием приложения
 * Глобальное состояние для аутентификации, чатов, сообщений и UI
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Chat, Message, Notification, AppState } from '../types';

interface StoreState extends AppState {
  // Аутентификация
  setUser: (user: User | null) => void;
  setAuthenticated: (authenticated: boolean) => void;
  
  // Чаты
  setChats: (chats: Chat[]) => void;
  addChat: (chat: Chat) => void;
  updateChat: (chatId: string, chat: Partial<Chat>) => void;
  removeChat: (chatId: string) => void;
  selectChat: (chat: Chat | null) => void;
  
  // Сообщения
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (messageId: string, message: Partial<Message>) => void;
  removeMessage: (messageId: string) => void;
  clearMessages: () => void;
  
  // Уведомления
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  
  // UI
  setLoading: (loading: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  
  // Очистка при логауте
  reset: () => void;
}

const initialState: AppState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  chats: [],
  selectedChat: null,
  messages: [],
  notifications: [],
  theme: 'dark',
  sidebarOpen: true
};

export const useAppStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // ========== Аутентификация ==========
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),

      // ========== Чаты ==========
      setChats: (chats) => set({ chats }),
      
      addChat: (chat) => {
        const chats = get().chats;
        // Проверяем, не существует ли уже такой чат
        if (!chats.find(c => c.id === chat.id)) {
          set({ chats: [chat, ...chats] });
        }
      },
      
      updateChat: (chatId, chatUpdate) => {
        set({
          chats: get().chats.map(chat =>
            chat.id === chatId ? { ...chat, ...chatUpdate } : chat
          )
        });
        // Обновляем выбранный чат если это он
        if (get().selectedChat?.id === chatId) {
          set({
            selectedChat: { ...get().selectedChat, ...chatUpdate } as Chat
          });
        }
      },
      
      removeChat: (chatId) => {
        set({ chats: get().chats.filter(c => c.id !== chatId) });
        if (get().selectedChat?.id === chatId) {
          set({ selectedChat: null });
        }
      },
      
      selectChat: (chat) => {
        set({ selectedChat: chat });
        if (chat) {
          // Очищаем сообщения при смене чата
          set({ messages: [] });
        }
      },

      // ========== Сообщения ==========
      setMessages: (messages) => set({ messages }),
      
      addMessage: (message) => {
        const messages = get().messages;
        if (!messages.find(m => m.id === message.id)) {
          set({ messages: [...messages, message] });
        }
      },
      
      updateMessage: (messageId, messageUpdate) => {
        set({
          messages: get().messages.map(msg =>
            msg.id === messageId ? { ...msg, ...messageUpdate } : msg
          )
        });
      },
      
      removeMessage: (messageId) => {
        set({
          messages: get().messages.filter(m => m.id !== messageId)
        });
      },
      
      clearMessages: () => set({ messages: [] }),

      // ========== Уведомления ==========
      addNotification: (notification) => {
        const id = Date.now().toString();
        const newNotification: Notification = {
          ...notification,
          id
        };
        
        set({
          notifications: [...get().notifications, newNotification]
        });

        // Автоматически удаляем через duration (default 5 сек)
        if (notification.duration !== Infinity) {
          setTimeout(() => {
            get().removeNotification(id);
          }, notification.duration || 5000);
        }
      },
      
      removeNotification: (id) => {
        set({
          notifications: get().notifications.filter(n => n.id !== id)
        });
      },
      
      clearNotifications: () => set({ notifications: [] }),

      // ========== UI ==========
      setLoading: (isLoading) => set({ isLoading }),
      
      setTheme: (theme) => {
        set({ theme });
        // Применяем тему в DOM
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
      },
      
      toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      // ========== Очистка ==========
      reset: () => set(initialState)
    }),
    {
      name: 'app-store',
      // Сохраняем только необходимое в localStorage
      partialize: (state) => ({
        theme: state.theme,
        user: state.user
      })
    }
  )
);
