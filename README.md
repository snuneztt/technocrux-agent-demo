# 🤖 AI Agent Demo - Gestión de Órdenes con MCP Servers

Una demostración completa de un AI Agent que utiliza Model Context Protocol (MCP) servers para gestionar órdenes de compra de manera inteligente.

## 🎯 Características Principales

- **AI Agent Conversacional**: Asistente inteligente que entiende consultas en lenguaje natural
- **MCP Server Integration**: Conecta con servidores MCP para operaciones de órdenes
- **Gestión Completa de Órdenes**: Consultar, actualizar, buscar y crear órdenes
- **Interfaz Web Interactiva**: Demo visual con chat en tiempo real
- **Datos Mock Realistas**: Base de datos simulada con órdenes de ejemplo

## 🏗️ Arquitectura

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Interface │    │   AI Agent      │    │   MCP Server    │
│   (React/HTML)  │◄──►│   (Anthropic)   │◄──►│   (Order Mgmt)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │  Direct Service │
                       │   (Fallback)    │
                       └─────────────────┘
```

**Características de la Arquitectura:**
- **MCP Server**: Protocolo estándar para herramientas
- **AI Agent**: Intenta usar MCP primero, fallback a servicio directo
- **Resiliente**: Funciona incluso si MCP falla
- **Demo Completa**: Demuestra ambos enfoques

## 🚀 Instalación y Configuración

### 1. Prerrequisitos

- Node.js 18+ 
- npm o yarn
- API Key de Anthropic

### 2. Instalación

```bash
# Clonar el repositorio
git clone <repository-url>
cd ai-agent-demo

# Instalar dependencias
npm install

# Configurar variables de entorno
cp env.example .env
```

### 3. Configuración de Variables de Entorno

Edita el archivo `.env`:

```env
# API Keys
ANTHROPIC_API_KEY=tu_api_key_de_anthropic_aqui

# Server Configuration
PORT=3100
MCP_SERVER_PORT=3101

# Demo Configuration
DEMO_MODE=true
```

### 4. Ejecutar la Demo

```bash
# Desarrollo
npm run dev

# Producción
npm run build
npm start

# Solo MCP Server
npm run mcp-server
```

## 🎮 Uso de la Demo

### Acceso a la Interfaz

1. Ejecuta el servidor: `npm run dev`
2. Abre tu navegador en: `http://localhost:3100`
3. ¡Comienza a chatear con el AI Agent!

### Ejemplos de Consultas

#### Consultas de Estado
- "¿Cuál es el estado de la orden ORD-001?"
- "Muéstrame todas las órdenes en proceso"
- "¿Qué órdenes tiene Juan Pérez?"

#### Búsquedas
- "Busca órdenes con iPhone"
- "Encuentra órdenes de más de $1000"
- "Muéstrame órdenes de esta semana"

#### Actualizaciones
- "Actualiza la orden ORD-001 a estado enviado"
- "Cambia el estado de ORD-002 a entregado"
- "Agrega una nota a la orden ORD-003"

#### Creación de Órdenes
- "Crea una nueva orden para Ana con un MacBook Pro"
- "Registra una orden de $500 para Carlos López"

## 🛠️ API Endpoints

### Chat API
```http
POST /api/chat
Content-Type: application/json

{
  "message": "¿Cuál es el estado de la orden ORD-001?"
}
```

### Historial de Conversación
```http
GET /api/history
```

### Limpiar Chat
```http
POST /api/clear
```

### Health Check
```http
GET /health
```

## 🔧 MCP Server Tools

El MCP Server proporciona las siguientes herramientas:

| Tool | Descripción | Parámetros |
|------|-------------|------------|
| `get_order_by_id` | Obtener orden por ID | `orderId` |
| `get_orders_by_customer` | Órdenes por cliente | `customerId` |
| `get_orders_by_status` | Órdenes por estado | `status` |
| `update_order_status` | Actualizar estado | `orderId`, `status`, `notes?` |
| `search_orders` | Buscar órdenes | `query` |
| `get_order_history` | Historial de orden | `orderId` |
| `create_order` | Crear nueva orden | `customerId`, `customerName`, etc. |

## 📊 Datos de Ejemplo

La demo incluye órdenes de ejemplo con:

- **ORD-001**: Juan Pérez - Laptop Dell XPS 13 + Mouse (Estado: Procesando)
- **ORD-002**: María García - iPhone 15 Pro (Estado: Enviado)
- **ORD-003**: Carlos López - Samsung Galaxy S24 + Case (Estado: Entregado)
- **ORD-004**: Ana Rodríguez - MacBook Pro 16" (Estado: Pendiente)

## 🎯 Casos de Uso para Presentación

### 1. Consulta de Estado
```
Usuario: "¿Cuál es el estado de la orden ORD-001?"
Agent: "La orden ORD-001 está actualmente en estado 'processing'..."
```

### 2. Búsqueda por Cliente
```
Usuario: "Busca todas las órdenes de Juan Pérez"
Agent: "Encontré 1 orden para Juan Pérez: ORD-001..."
```

### 3. Actualización de Estado
```
Usuario: "Actualiza la orden ORD-001 a estado enviado"
Agent: "He actualizado la orden ORD-001 a estado 'shipped'..."
```

### 4. Creación de Nueva Orden
```
Usuario: "Crea una orden para Ana con un MacBook Pro"
Agent: "He creado la orden ORD-005 para Ana con un MacBook Pro..."
```

## 🔍 Características Técnicas

### AI Agent
- **Modelo**: Claude 3.5 Sonnet
- **Capacidades**: Tool use, conversación natural
- **Integración**: MCP Client para herramientas

### MCP Server
- **Protocolo**: Model Context Protocol
- **Transporte**: stdio
- **Herramientas**: 7 herramientas de gestión de órdenes

### Frontend
- **Tecnología**: HTML5, CSS3, JavaScript vanilla
- **Estilo**: Diseño moderno y responsivo
- **Funcionalidad**: Chat en tiempo real, botones de demo

## 🚨 Solución de Problemas

### Error de Conexión
- Verifica que el servidor esté ejecutándose
- Revisa la configuración de puertos
- Asegúrate de que las API keys estén configuradas

### Error de API
- Verifica tu API key de Anthropic
- Revisa los logs del servidor
- Asegúrate de tener créditos en tu cuenta

### MCP Server Issues
- Verifica que el MCP server esté ejecutándose
- Revisa la configuración de transporte
- Comprueba los logs de conexión

## 📈 Próximos Pasos

1. **Integración con Base de Datos Real**
2. **Autenticación y Autorización**
3. **Notificaciones en Tiempo Real**
4. **Analytics y Métricas**
5. **Deployment en Cloud**

## 🤝 Contribuciones

Este es un proyecto de demostración. Para mejoras:

1. Fork el repositorio
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

MIT License - Ver archivo LICENSE para detalles.

---

**¡Disfruta explorando el poder de los AI Agents con MCP Servers!** 🚀
