/**
 * Компонент списка чатов
 * Отображает все чаты пользователя с превью последнего сообщения
 */

import React, { useEffect, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { chatsAPI } from '../api/client';
import type { Chat } from '../types';

interface ChatListProps {
  onSelectChat: (chat: Chat) => void;
  selectedChatId?: string;
}

export const ChatList: React.FC<ChatListProps> = ({ onSelectChat, selectedChatId }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chats = useAppStore((state) => state.chats);
  const setChats = useAppStore((state) => state.setChats);

  // Загружаем чаты при монтировании
  useEffect(() => {
    loadChats();
  }, []);

  const loadChats = async () => {
    try {
      setIsLoading(true);
      const data = await chatsAPI.getChats();
      setChats(data);
    } catch (error) {
      console.error('Error loading chats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Фильтруем чаты по поисковому запросу
  const filteredChats = chats.filter((chat) => {
    const chatName = chat.type === 'direct' && 'otherUser' in chat
      ? (chat as any).otherUser.username
      : chat.name || '';
    return chatName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-white">Сообщения</h1>
          <button
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
            title="Новый чат"
          >
            <Plus className="w-5 h-5 text-indigo-400" />
          </button>
        </div>

        {/* Поиск */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Поиск чатов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {/* Список чатов */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-slate-400">Загрузка чатов...</p>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-4">
            <p className="text-slate-400 text-center">
              {searchQuery ? 'Чаты не найдены' : 'Нет чатов. Начните с поиска пользователя'}
            </p>
          </div>
        ) : (
          filteredChats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              isSelected={selectedChatId === chat.id}
              onSelect={onSelectChat}
            />
          ))
        )}
      </div>
    </div>
  );
};

interface ChatListItemProps {
  chat: Chat;
  isSelected: boolean;
  onSelect: (chat: Chat) => void;
}

const ChatListItem: React.FC<ChatListItemProps> = ({ chat, isSelected, onSelect }) => {
  const getChatName = () => {
    if (chat.type === 'direct' && 'otherUser' in chat) {
      return (chat as any).otherUser.username;
    }
    return chat.name || 'Без названия';
  };

  const getLastMessagePreview = () => {
    if (!chat.lastMessage) return 'Нет сообщений';
    const { senderId, content } = chat.lastMessage;
    const user = useAppStore((state) => state.user);
    const isOwnMessage = senderId === user?.id;
    const prefix = isOwnMessage ? 'Вы: ' : '';
    return prefix + (content.substring(0, 30) || '[Вложение]');
  };

  return (
    <button
      onClick={() => onSelect(chat)}
      className={`w-full px-4 py-3 flex items-center gap-3 transition-colors border-l-2 ${
        isSelected
          ? 'bg-slate-800 border-indigo-500'
          : 'border-transparent hover:bg-slate-800/50'
      }`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
          {getChatName().charAt(0).toUpperCase()}
        </div>
      </div>

      {/* Chat info */}
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="font-semibold text-white truncate">{getChatName()}</h3>
          {chat.lastMessageAt && (
            <span className="text-xs text-slate-400 flex-shrink-0">
              {formatChatTime(new Date(chat.lastMessageAt))}
            </span>
          )}
        </div>
        <p className="text-sm text-slate-400 truncate">{getLastMessagePreview()}</p>
      </div>

      {/* Unread badge */}
      {chat.unreadCount > 0 && (
        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center">
          <span className="text-xs font-bold text-white">
            {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
          </span>
        </div>
      )}
    </button>
  );
};

/**
 * Форматируем время сообщения для чат-листа
 */
function formatChatTime(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (messageDate.getTime() === today.getTime()) {
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  } else if (messageDate.getTime() === yesterday.getTime()) {
    return 'Вчера';
  } else {
    return date.toLocaleDateString('ru-RU', { month: 'short', day: 'numeric' });
  }
}
