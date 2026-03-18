#!/bin/bash
# Скрипт для сборки на Render.com

set -e

echo "🔨 Начинаю сборку приложения..."
npm install
npm run build

echo "📦 Установка serve для production режима..."
npm install -g serve

echo "✅ Сборка успешно завершена!"
echo "Приложение готово к запуску"
