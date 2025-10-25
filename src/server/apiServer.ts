import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { AIAgent } from '../agent/aiAgent.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 3100;

// Create HTTP server
const server = createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({ server });

// Store connected clients
const connectedClients = new Set();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(process.cwd(), 'public')));

// Initialize AI Agent
const agent = new AIAgent(process.env.ANTHROPIC_API_KEY || '');

// Initialize agent
agent.initialize().catch(console.error);

// Send periodic status updates to demonstrate real-time capabilities
setInterval(() => {
  if (connectedClients.size > 0) {
    broadcastToClients({
      type: 'status_update',
      message: `AI Agent activo - ${connectedClients.size} cliente(s) conectado(s)`,
      timestamp: new Date().toISOString(),
      connectedClients: connectedClients.size
    });
  }
}, 30000); // Every 30 seconds

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('🔌 New WebSocket connection established');
  
  // Add client to connected clients set
  connectedClients.add(ws);
  
  // Send welcome message
  ws.send(JSON.stringify({
    type: 'connection',
    message: 'Connected to AI Agent',
    timestamp: new Date().toISOString()
  }));

  // Handle incoming messages
  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log('📨 Received WebSocket message:', message);

      switch (message.type) {
        case 'chat':
          await handleChatMessage(ws, message);
          break;
        case 'clear':
          agent.clearHistory();
          ws.send(JSON.stringify({
            type: 'clear_confirmed',
            message: 'Chat history cleared',
            timestamp: new Date().toISOString()
          }));
          break;
        case 'ping':
          ws.send(JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString()
          }));
          break;
        default:
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Unknown message type',
            timestamp: new Date().toISOString()
          }));
      }
    } catch (error) {
      console.error('❌ Error processing WebSocket message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format',
        timestamp: new Date().toISOString()
      }));
    }
  });

  // Handle connection close
  ws.on('close', () => {
    console.log('🔌 WebSocket connection closed');
    connectedClients.delete(ws);
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
  });
});

// Broadcast message to all connected clients
function broadcastToClients(message: any) {
  const messageStr = JSON.stringify(message);
  connectedClients.forEach((client: any) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(messageStr);
    }
  });
}

// Handle chat messages via WebSocket
async function handleChatMessage(ws: any, message: any) {
  try {
    if (!message.content) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Message content is required',
        timestamp: new Date().toISOString()
      }));
      return;
    }

    // Send typing indicator
    ws.send(JSON.stringify({
      type: 'typing',
      message: 'El agente está pensando...',
      timestamp: new Date().toISOString()
    }));

    // Process message with AI agent
    await agent.processMessage(message.content, ws);

  } catch (error) {
    console.error('❌ Chat error:', error);
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Ocurrió un error al procesar tu solicitud. Intenta de nuevo.',
      timestamp: new Date().toISOString()
    }));
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await agent.processMessage(message, null);
    res.json(response);
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'Failed to process your message. Please try again.'
    });
  }
});

// Get conversation history
app.get('/api/history', (req, res) => {
  try {
    const history = agent.getConversationHistory();
    res.json({ history });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Failed to get conversation history' });
  }
});

// Clear conversation history
app.post('/api/clear', (req, res) => {
  try {
    agent.clearHistory();
    res.json({ message: 'Conversation history cleared' });
  } catch (error) {
    console.error('Clear error:', error);
    res.status(500).json({ error: 'Failed to clear conversation history' });
  }
});

// Demo endpoints for testing
app.get('/api/demo/orders', (req, res) => {
  // Return sample orders for demo purposes
  const sampleOrders = [
    {
      id: 'ORD-001',
      customerName: 'Juan Pérez',
      status: 'processing',
      total: 1399.98,
      items: ['Laptop Dell XPS 13', 'Mouse Logitech MX Master']
    },
    {
      id: 'ORD-002',
      customerName: 'María García',
      status: 'shipped',
      total: 999.99,
      items: ['iPhone 15 Pro']
    }
  ];
  
  res.json({ orders: sampleOrders });
});

// Serve the demo interface
app.get('/', (req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

// Start server
server.listen(port, () => {
  console.log(`🚀 AI Agent Demo Server running on port ${port}`);
  console.log(`🌐 Demo Interface: http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
  console.log(`💬 Chat API: http://localhost:${port}/api/chat`);
  console.log(`🔌 WebSocket: ws://localhost:${port}`);
});

export default app;
