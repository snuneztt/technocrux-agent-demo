#!/bin/bash

# AI Agent Demo Startup Script
echo "🚀 Iniciando AI Agent Demo..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  Archivo .env no encontrado. Copiando desde env.example..."
    cp env.example .env
    echo "📝 Por favor, edita el archivo .env con tu API key de Anthropic"
    echo "   ANTHROPIC_API_KEY=tu_api_key_aqui"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependencias..."
    npm install
fi

# Check if dist exists, if not build
if [ ! -d "dist" ]; then
    echo "🔨 Compilando TypeScript..."
    npm run build
fi

# Start the demo
echo "🌟 Iniciando servidor de demo..."
echo "   URL: http://localhost:3100"
echo "   Presiona Ctrl+C para detener"
echo ""

npm start
