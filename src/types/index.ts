/**
 * TypeScript типы для SecureChat мессенджера
 */

// ========== Аутентификация ==========
export interface User {
  id: string;
  email: string;
  username: string;
  publicKey: string;
  deviceId: string;
  avatar?: string;
  bio?: string;
  status: 'online' | 'offline' | 'away';
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  email: string;
  password: string;
  username?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ========== Криптография ==========
export interface CryptoKeyPair {
  publicKey: string; // Base64
  deviceId: string;
}

export interface EncryptedMessage {
  encrypted: string; // Base64
  ephemeralPublicKey: string; // Base64
  nonce: string; // Base64
  algorithm: string;
  version: number;
}

export interface DecryptedMessage {
  message: string;
  decryptedAt: string;
}

// ========== Сообщения ==========
export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  encrypted: string; // Зашифрованный контент
  attachments?: MessageAttachment[];
  status: 'pending' | 'sent' | 'delivered' | 'read';
  createdAt: string;
  updatedAt?: string;
  readAt?: string;
  editedAt?: string;
  deletedAt?: string;
  replyTo?: string; // ID сообщения на которое ответили
  reactions?: MessageReaction[];
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  encrypted: boolean;
  thumbUrl?: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  users: string[]; // userIds
}

// ========== Чаты ==========
export interface Chat {
  id: string;
  type: 'direct' | 'group';
  name?: string;
  avatar?: string;
  participants: ChatParticipant[];
  lastMessage?: Message;
  lastMessageAt?: string;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatParticipant {
  userId: string;
  username: string;
  avatar?: string;
  role: 'admin' | 'member';
  joinedAt: string;
  leftAt?: string;
  status: 'active' | 'left' | 'banned';
}

export interface DirectChat extends Chat {
  type: 'direct';
  otherUser: User;
}

export interface GroupChat extends Chat {
  type: 'group';
  name: string;
  description?: string;
  maxParticipants: number;
}

// ========== WebSocket события ==========
export interface SocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export interface TypingEvent {
  chatId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

export interface UserStatusEvent {
  userId: string;
  status: 'online' | 'offline' | 'away';
  lastSeen: string;
}

// ========== UI Состояние ==========
export interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  chats: Chat[];
  selectedChat: Chat | null;
  messages: Message[];
  notifications: Notification[];
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// ========== API Ошибки ==========
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// ========== Файлы ==========
export interface FileUploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  total: number;
}

// ========== Поиск ==========
export interface SearchResult {
  type: 'user' | 'message' | 'chat';
  id: string;
  title: string;
  subtitle?: string;
  avatar?: string;
  data: any;
}

// ========== Настройки ==========
export interface UserSettings {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  notifications: {
    enabled: boolean;
    sound: boolean;
    vibration: boolean;
    desktop: boolean;
  };
  privacy: {
    onlineStatus: 'everyone' | 'contacts' | 'nobody';
    lastSeen: 'everyone' | 'contacts' | 'nobody';
    readReceipts: boolean;
    typingIndicator: boolean;
  };
  blocked: string[]; // userId list
}
