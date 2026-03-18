/**
 * Форма аутентификации для регистрации и входа
 * Включает проверку безопасности пароля
 */

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { authAPI, setAuthTokens } from '../api/client';
import { cryptoManager } from '../utils/crypto';

interface AuthFormProps {
  onSuccess: () => void;
}

type AuthMode = 'login' | 'register';

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    confirmPassword: ''
  });

  const setUser = useAppStore((state) => state.setUser);
  const addNotification = useAppStore((state) => state.addNotification);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const validatePassword = (password: string): boolean => {
    if (password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов');
      return false;
    }
    if (!/[A-Z]/.test(password)) {
      setError('Пароль должен содержать хотя бы одну заглавную букву');
      return false;
    }
    if (!/[0-9]/.test(password)) {
      setError('Пароль должен содержать хотя бы одну цифру');
      return false;
    }
    if (!/[!@#$%^&*]/.test(password)) {
      setError('Пароль должен содержать хотя бы один спецсимвол (!@#$%^&*)');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      setIsLoading(true);

      if (mode === 'login') {
        // Вход в систему
        if (!formData.email || !formData.password) {
          throw new Error('Заполните все поля');
        }

        const response = await authAPI.login(formData.email, formData.password);
        setAuthTokens(response.accessToken, response.refreshToken);
        setUser(response.user);

        addNotification({
          type: 'success',
          title: 'Добро пожаловать!',
          message: `Успешный вход как ${response.user.username}`
        });

        onSuccess();
      } else {
        // Регистрация
        if (!formData.email || !formData.password || !formData.username || !formData.confirmPassword) {
          throw new Error('Заполните все поля');
        }

        if (formData.password !== formData.confirmPassword) {
          throw new Error('Пароли не совпадают');
        }

        if (!validatePassword(formData.password)) {
          return;
        }

        // Генерируем пару ключей для E2EE
        const keyPair = await cryptoManager.generateKeyPair();

        const response = await authAPI.register(
          formData.email,
          formData.password,
          formData.username,
          keyPair.publicKey
        );

        setAuthTokens(response.accessToken, response.refreshToken);
        setUser(response.user);

        addNotification({
          type: 'success',
          title: 'Регистрация успешна!',
          message: `Добро пожаловать, ${response.user.username}!`
        });

        onSuccess();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка при аутентификации';
      setError(message);
      console.error('Auth error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🔐</div>
          <h1 className="text-3xl font-bold text-white mb-2">SecureChat</h1>
          <p className="text-slate-400">Защищённый мессенджер с E2EE</p>
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit} className="bg-slate-800 rounded-xl p-6 space-y-4">
          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Регистрация
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-300 mb-2">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="your@email.com"
                className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Username (только при регистрации) */}
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Имя пользователя
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="username"
                  className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-300 mb-2">
              Пароль
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {mode === 'register' && formData.password && (
              <p className="text-xs text-slate-400 mt-2">
                Мин. 8 символов, заглавная буква, цифра, спецсимвол
              </p>
            )}
          </div>

          {/* Confirm Password (только при регистрации) */}
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Повторите пароль
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition-colors mt-6"
          >
            {isLoading ? 'Загрузка...' : mode === 'login' ? 'Вход' : 'Регистрация'}
          </button>

          {/* Warning */}
          {mode === 'register' && (
            <p className="text-xs text-slate-400 text-center">
              Ваш приватный ключ будет сгенерирован и сохранён только на вашем устройстве
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
