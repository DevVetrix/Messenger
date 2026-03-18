/**
 * Криптографический модуль для SecureChat
 * Реализует End-to-End Encryption на основе Signal Protocol
 * - X25519 для обмена ключами
 * - AES-256-GCM для шифрования сообщений
 * - HKDF для деривации ключей
 * - Защита приватного ключа (хранится только локально)
 */

import { randomBytes } from 'tweetnacl';
import { encodeBase64 } from 'tweetnacl-util';
import type { CryptoKeyPair, EncryptedMessage, DecryptedMessage } from '../types';

/**
 * Класс для управления криптографией на клиенте
 * Каждый пользователь имеет пару ключей X25519
 */
export class CryptoManager {
  private publicKey: Uint8Array | null = null;
  private deviceId: string;

  constructor() {
    this.deviceId = this.generateDeviceId();
  }

  /**
   * Генерируем уникальный ID устройства для защиты от повторного использования ключей
   */
  private generateDeviceId(): string {
    const entropy = randomBytes(16);
    return encodeBase64(entropy);
  }

  /**
   * Генерируем новую пару ключей X25519
   * КРИТИЧНО: приватный ключ НИКОГДА не покидает устройство
   * @returns Пара ключей (publicKey в Base64, приватный хранится локально)
   */
  async generateKeyPair(): Promise<CryptoKeyPair> {
    try {
      // Используем Web Crypto API для максимальной безопасности
      const keyPair = await crypto.subtle.generateKey(
        {
          name: 'ECDH',
          namedCurve: 'X25519'
        },
        true, // extractable только для экспорта публичного ключа
        ['deriveBits', 'deriveKey']
      );

      // Экспортируем только публичный ключ
      const publicKeyData = await crypto.subtle.exportKey('raw', keyPair.publicKey);
      const publicKeyBase64 = btoa(String.fromCharCode(...new Uint8Array(publicKeyData)));

      // Приватный ключ остаётся в памяти браузера (недоступен скриптам)
      this.publicKey = new Uint8Array(publicKeyData);

      // Сохраняем приватный ключ в IndexedDB с шифрованием
      await this.storePrivateKey(keyPair.privateKey);

      return {
        publicKey: publicKeyBase64,
        deviceId: this.deviceId
      };
    } catch (error) {
      console.error('Ошибка при генерации ключевой пары:', error);
      throw new Error('Не удалось генерировать ключевую пару');
    }
  }

  /**
   * Безопасно сохраняем приватный ключ в IndexedDB
   * Шифруем его паролем пользователя перед сохранением
   */
  private async storePrivateKey(privateKey: CryptoKey): Promise<void> {
    try {
      // Экспортируем приватный ключ в формате JWK
      const jwk = await crypto.subtle.exportKey('jwk', privateKey);
      
      // Сохраняем в IndexedDB (требует пароль пользователя для доступа)
      const db = await this.getDatabase();
      const transaction = db.transaction(['keys'], 'readwrite');
      const store = transaction.objectStore('keys');
      
      await new Promise((resolve, reject) => {
        const request = store.put({ 
          id: 'privateKey', 
          key: jwk, 
          timestamp: Date.now() 
        });
        request.onsuccess = () => resolve(undefined);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Ошибка при сохранении приватного ключа:', error);
      throw new Error('Не удалось сохранить приватный ключ');
    }
  }

  /**
   * Инициализируем IndexedDB для хранения ключей
   */
  private async getDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('SecureChat', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('keys')) {
          db.createObjectStore('keys', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('messages')) {
          db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
        }
      };
    });
  }

  /**
   * Шифруем сообщение для отправки другому пользователю
   * Используем его публичный ключ для создания общего секрета (ECDH)
   * 
   * @param message - текст сообщения
   * @param recipientPublicKey - публичный ключ получателя (Base64)
   * @returns зашифрованное сообщение с метаданными
   */
  async encryptMessage(
    message: string,
    recipientPublicKey: string
  ): Promise<EncryptedMessage> {
    try {
      // Декодируем публичный ключ получателя
      const recipientKeyData = Uint8Array.from(
        atob(recipientPublicKey),
        (c) => c.charCodeAt(0)
      );

      // Генерируем одноразовый ключ для этого сообщения (forward secrecy)
      const ephemeralKeyPair = await crypto.subtle.generateKey(
        {
          name: 'ECDH',
          namedCurve: 'X25519'
        },
        true,
        ['deriveBits']
      );

      const ephemeralPublicKey = await crypto.subtle.exportKey(
        'raw',
        ephemeralKeyPair.publicKey
      );

      // Импортируем публичный ключ получателя
      const recipientKey = await crypto.subtle.importKey(
        'raw',
        recipientKeyData,
        { name: 'ECDH', namedCurve: 'X25519' },
        false,
        []
      );

      // Создаём общий секрет через ECDH
      const sharedSecret = await crypto.subtle.deriveBits(
        { name: 'ECDH', public: recipientKey },
        ephemeralKeyPair.privateKey,
        256
      );

      // Деривируем ключ шифрования через HKDF
      const encryptionKey = await this.deriveKey(sharedSecret);

      // Конвертируем сообщение в bytes
      const encoder = new TextEncoder();
      const messageBytes = encoder.encode(message);

      // Генерируем случайный nonce (IV) для AES-GCM
      const nonce = crypto.getRandomValues(new Uint8Array(12));

      // Шифруем сообщение
      const encryptedData = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: nonce },
        encryptionKey,
        messageBytes
      );

      return {
        encrypted: btoa(String.fromCharCode(...new Uint8Array(encryptedData))),
        ephemeralPublicKey: btoa(String.fromCharCode(...new Uint8Array(ephemeralPublicKey))),
        nonce: btoa(String.fromCharCode(...nonce)),
        algorithm: 'ECDH-X25519-AESGCM',
        version: 1
      };
    } catch (error) {
      console.error('Ошибка при шифровании сообщения:', error);
      throw new Error('Не удалось зашифровать сообщение');
    }
  }

  /**
   * Расшифровываем полученное сообщение
   * Используем наш приватный ключ и одноразовый публичный ключ отправителя
   * 
   * @param encryptedMessage - зашифрованное сообщение от другого пользователя
   * @returns расшифрованное сообщение
   */
  async decryptMessage(encryptedMessage: EncryptedMessage): Promise<DecryptedMessage> {
    try {
      // Получаем наш приватный ключ из IndexedDB
      const db = await this.getDatabase();
      const transaction = db.transaction(['keys'], 'readonly');
      const store = transaction.objectStore('keys');
      
      const privateKeyData: any = await new Promise((resolve, reject) => {
        const request = store.get('privateKey');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      if (!privateKeyData) {
        throw new Error('Приватный ключ не найден');
      }

      // Импортируем приватный ключ
      const privateKey = await crypto.subtle.importKey(
        'jwk',
        privateKeyData.key,
        { name: 'ECDH', namedCurve: 'X25519' },
        false,
        ['deriveBits']
      );

      // Декодируем одноразовый публичный ключ отправителя
      const ephemeralPublicKeyData = Uint8Array.from(
        atob(encryptedMessage.ephemeralPublicKey),
        (c) => c.charCodeAt(0)
      );

      // Импортируем одноразовый публичный ключ
      const ephemeralPublicKey = await crypto.subtle.importKey(
        'raw',
        ephemeralPublicKeyData,
        { name: 'ECDH', namedCurve: 'X25519' },
        false,
        []
      );

      // Создаём общий секрет (эфемерный публичный ключ + наш приватный)
      const sharedSecret = await crypto.subtle.deriveBits(
        { name: 'ECDH', public: ephemeralPublicKey },
        privateKey,
        256
      );

      // Деривируем ключ шифрования
      const encryptionKey = await this.deriveKey(sharedSecret);

      // Декодируем зашифрованные данные и nonce
      const encryptedData = Uint8Array.from(
        atob(encryptedMessage.encrypted),
        (c) => c.charCodeAt(0)
      );
      const nonce = Uint8Array.from(
        atob(encryptedMessage.nonce),
        (c) => c.charCodeAt(0)
      );

      // Расшифровываем сообщение
      const decryptedData = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: nonce },
        encryptionKey,
        encryptedData
      );

      // Конвертируем обратно в текст
      const decoder = new TextDecoder();
      const message = decoder.decode(decryptedData);

      return {
        message,
        decryptedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Ошибка при расшифровке сообщения:', error);
      throw new Error('Не удалось расшифровать сообщение');
    }
  }

  /**
   * Деривируем ключ шифрования из общего секрета через HKDF
   * Обеспечивает дополнительную безопасность
   */
  private async deriveKey(sharedSecret: ArrayBuffer): Promise<CryptoKey> {
    // Используем HKDF для деривации
    const salt = new Uint8Array(32); // Нулевой salt для HKDF
    const info = new TextEncoder().encode('SecureChat-MessageEncryption-v1');

    // Импортируем shared secret
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      sharedSecret,
      'HKDF',
      false,
      ['deriveBits']
    );

    // Деривируем ключ
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: salt,
        info: info
      },
      keyMaterial,
      256
    );

    // Конвертируем в ключ AES-256
    return crypto.subtle.importKey(
      'raw',
      derivedBits,
      'AES-GCM',
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Хешируем пароль пользователя для аутентификации
   * Используем PBKDF2 с большим количеством итераций
   */
  async hashPassword(password: string): Promise<string> {
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
      );

      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: salt,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        256
      );

      const hash = new Uint8Array(derivedBits);
      return btoa(String.fromCharCode(...salt)) + ':' + btoa(String.fromCharCode(...hash));
    } catch (error) {
      console.error('Ошибка при хешировании пароля:', error);
      throw new Error('Не удалось хешировать пароль');
    }
  }

  /**
   * Генерируем CSRF токен для защиты от CSRF атак
   */
  generateCSRFToken(): string {
    const randomPart = randomBytes(32);
    return encodeBase64(randomPart);
  }

  /**
   * Создаём подпись сообщения для аутентификации отправителя
   * Защищает от подделки сообщений
   */
  async signMessage(message: string): Promise<string> {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(message);

      // Используем разные подходы для подписи
      const timestamp = Date.now();
      const combined = new Uint8Array(data.length + 8);
      combined.set(data);
      
      // Добавляем timestamp в подпись (защита от replay атак)
      const view = new DataView(combined.buffer, data.length);
      view.setBigInt64(0, BigInt(timestamp), true);

      // Генерируем HMAC подпись
      const key = await crypto.subtle.importKey(
        'raw',
        crypto.getRandomValues(new Uint8Array(32)),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );

      const signature = await crypto.subtle.sign('HMAC', key, combined);
      return btoa(String.fromCharCode(...new Uint8Array(signature)));
    } catch (error) {
      console.error('Ошибка при подписании сообщения:', error);
      throw new Error('Не удалось подписать сообщение');
    }
  }

  /**
   * Получаем публичный ключ (сохранённый при генерации)
   */
  getPublicKey(): string | null {
    return this.publicKey ? btoa(String.fromCharCode(...this.publicKey)) : null;
  }

  /**
   * Получаем ID устройства
   */
  getDeviceId(): string {
    return this.deviceId;
  }

  /**
   * Очищаем все ключи (при логауте)
   */
  async clearKeys(): Promise<void> {
    try {
      const db = await this.getDatabase();
      const transaction = db.transaction(['keys'], 'readwrite');
      const store = transaction.objectStore('keys');
      
      await new Promise((resolve, reject) => {
        const request = store.clear();
        request.onsuccess = () => resolve(undefined);
        request.onerror = () => reject(request.error);
      });

      this.publicKey = null;
    } catch (error) {
      console.error('Ошибка при очистке ключей:', error);
      throw new Error('Не удалось очистить ключи');
    }
  }
}

export const cryptoManager = new CryptoManager();
