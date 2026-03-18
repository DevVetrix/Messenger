/**
 * Компонент для отображения сообщений в чате
 */

import React, { useEffect, useState } from 'react';
import { Send, Plus, MoreVertical, Check, CheckCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { messagesAPI } from '../api/client';
import { cryptoManager } from '../utils/crypto';
import type { Message } from '../types';

interface MessageViewProps {
  chatId?: string;
}

export const MessageView: React.FC<MessageViewProps> = ({ chatId }) => {
  const [messageInput, setMessageInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messages = useAppStore((state) => state.messages);
  const selectedChat = useAppStore((state) => state.selectedChat);
  const user = useAppStore((state) => state.user);
  const addMessage = useAppStore((state) => state.addMessage);
  const addNotification = useAppStore((state) => state.addNotification);

  const currentChatId = chatId || selectedChat?.id;

  useEffect(() => {
    if (currentChatId) {
      loadMessages();
    }
  }, [currentChatId]);

  const loadMessages = async () => {
    if (!currentChatId) return;
    try {
      setIsLoading(true);
      const data = await messagesAPI.getMessages(currentChatId);
      // Обновляем сообщения в store
      useAppStore.setState({ messages: data });
    } catch (error) {
      console.error('Error loading messages:', error);
      addNotification({
        type: 'error',
        title: 'Ошибка',
        message: 'Не удалось загрузить сообщения'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !currentChatId || !selectedChat || !user) return;

    const messageText = messageInput.trim();
    setMessageInput('');

    try {
      // Получаем публичный ключ получателя
      let recipientPublicKey: string;
      if (selectedChat.type === 'direct' && 'otherUser' in selectedChat) {
        recipientPublicKey = (selectedChat as any).otherUser.publicKey;
      } else {
        // Для групповых чатов нужна другая логика
        throw new Error('Group chats not fully implemented');
      }

      // Шифруем сообщение
      const encryptedMessage = await cryptoManager.encryptMessage(
        messageText,
        recipientPublicKey
      );

      // Создаём локальное сообщение со статусом "pending"
      const localMessage: Message = {
        id: `temp-${Date.now()}`,
        chatId: currentChatId,
        senderId: user.id,
        senderName: user.username,
        senderAvatar: user.avatar,
        content: messageText,
        encrypted: JSON.stringify(encryptedMessage),
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      addMessage(localMessage);

      // Отправляем на сервер
      const response = await messagesAPI.sendMessage(currentChatId, encryptedMessage);

      // Обновляем статус сообщения
      useAppStore.setState({
        messages: useAppStore.getState().messages.map((msg) =>
          msg.id === localMessage.id ? { ...msg, id: response.id, status: 'sent' } : msg
        )
      });
    } catch (error) {
      console.error('Error sending message:', error);
      addNotification({
        type: 'error',
        title: 'Ошибка',
        message: 'Не удалось отправить сообщение'
      });
    }
  };

  if (!selectedChat) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-950">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-3xl">
            💬
          </div>
          <p className="text-slate-400 text-lg">Выберите чат для начала переписки</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950">
      {/* Header чата */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-white">
            {selectedChat.type === 'direct' && 'otherUser' in selectedChat
              ? (selectedChat as any).otherUser.username
              : selectedChat.name}
          </h2>
          <p className="text-sm text-slate-400">
            {selectedChat.type === 'direct' ? 'Прямой чат' : `${selectedChat.participants.length} участников`}
          </p>
        </div>
        <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
          <MoreVertical className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      {/* Сообщения */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-slate-400">Загрузка сообщений...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="text-slate-400">Нет сообщений. Начните переписку</p>
          </div>
        ) : (
          messages.map((message) => (
            <MessageItem key={message.id} message={message} isOwnMessage={message.senderId === user?.id} />
          ))
        )}
      </div>

      {/* Input область */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        {/* Дополнительные опции */}
        <div className="flex gap-2">
          <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
            <Plus className="w-5 h-5 text-indigo-400" />
          </button>
        </div>

        {/* Ввод сообщения */}
        <div className="flex gap-2">
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Введите сообщение..."
            className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          <button
            onClick={handleSendMessage}
            disabled={!messageInput.trim()}
            className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700 disabled:text-slate-500 rounded-lg transition-colors text-white"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface MessageItemProps {
  message: Message;
  isOwnMessage: boolean;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, isOwnMessage }) => {
  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`flex gap-3 max-w-xs ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}
      >
        {/* Avatar */}
        {!isOwnMessage && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
            {message.senderName?.charAt(0).toUpperCase()}
          </div>
        )}

        {/* Сообщение */}
        <div
          className={`px-4 py-2 rounded-lg ${
            isOwnMessage
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-800 text-slate-100'
          }`}
        >
          {!isOwnMessage && (
            <p className="text-xs font-semibold opacity-70 mb-1">{message.senderName}</p>
          )}
          <p className="text-sm">{message.content}</p>
          <div className={`flex items-center gap-1 mt-1 text-xs ${
            isOwnMessage ? 'text-indigo-200' : 'text-slate-400'
          }`}>
            <span>{new Date(message.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
            {isOwnMessage && (
              <>
                {message.status === 'pending' && <span>⏱</span>}
                {message.status === 'sent' && <Check className="w-3 h-3" />}
                {message.status === 'delivered' && <CheckCheck className="w-3 h-3" />}
                {message.status === 'read' && <CheckCheck className="w-3 h-3 text-indigo-300" />}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
