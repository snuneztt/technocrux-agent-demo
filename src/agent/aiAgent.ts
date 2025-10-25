import Anthropic from '@anthropic-ai/sdk';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {spawn} from 'child_process';
import {OrderService} from '../services/orderService.js';
import {OrderStatus} from '../types/order.js';

// Mensaje individual dentro del historial de conversación
export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

// Respuesta estándar del agente hacia el consumidor (API/WebSocket)
export interface AgentResponse {
    message: string;
    actions?: string[];
    data?: any;
}

export class AIAgent {
    // SDK de Anthropic para llamadas al modelo
    private anthropic: Anthropic;
    // Cliente MCP para invocar herramientas expuestas por el servidor MCP
    private mcpClient: Client;
    // Servicio de dominio para fallback o procesamiento directo
    private orderService: OrderService;
    // Historial de mensajes para mantener contexto corto
    private conversationHistory: ChatMessage[] = [];
    // Proceso del servidor MCP (levantado localmente por stdio)
    private mcpServerProcess: any = null;

    constructor(apiKey: string) {
        // Inicializa cliente de Anthropic con la API key
        this.anthropic = new Anthropic({
            apiKey: apiKey,
        });
        // Servicio de órdenes (mock/in-memory)
        this.orderService = new OrderService();
        // Inicializa cliente MCP con metadatos básicos
        this.mcpClient = new Client(
            {
                name: 'ai-agent-client',
                version: '1.0.0',
            }
        );
    }

    async initialize(): Promise<void> {
        try {
            // Inicia el proceso del MCP server (build ya compilado en dist)
            this.mcpServerProcess = spawn('node', ['dist/mcp-server.js'], {
                stdio: ['pipe', 'pipe', 'pipe']
            });

            // Crea el transporte stdio hacia el MCP server
            const transport = new StdioClientTransport({
                command: 'node',
                args: ['dist/mcp-server.js']
            });

            // Conecta el cliente MCP para poder listar/llamar tools
            await this.mcpClient.connect(transport);
            console.log('Agente de IA inicializado con integración a servidor MCP')
        } catch (error) {
            // Si falla MCP, el agente seguirá funcionando con el servicio directo
            console.error('Falló la integración con el servidor MCP, el agente seguirá funcionando con el servicio directo:', error);
            console.log('Agente de IA inicializado con integración directa al servicio de órdenes');
        }
    }

    async processMessage(userMessage: string, ws: any): Promise<AgentResponse> {
        // Guarda el mensaje del usuario en el historial
        this.conversationHistory.push({
            role: 'user',
            content: userMessage,
            timestamp: new Date(),
        });

        try {
            // Intenta usar MCP primero; si no está disponible, usa el servicio directo
            if (this.mcpClient) {
                return await this.processWithMCP(userMessage, ws);
            } else {
                return await this.processWithDirectService(userMessage, ws);
            }
        } catch (error) {
            // Manejo de errores de alto nivel para no romper la sesión
            console.error('Error procesando mensaje:', error);
            ws?.send?.(JSON.stringify({
                type: 'error',
                message: 'Ocurrió un error al procesar tu solicitud. Intenta de nuevo.',
                timestamp: new Date().toISOString()
            }));
            return {
                message: 'Lamentablemente ocurrió un error al procesar tu solicitud. Intenta de nuevo.',
            };
        }
    }

    // Flujo principal utilizando herramientas vía MCP (tool use) para enriquecer respuestas
    private async processWithMCP(userMessage: string, ws: any): Promise<AgentResponse> {
        try {
            // Obtiene catálogo de herramientas del servidor MCP
            const tools = await this.mcpClient.listTools();

            // Construye prompt de sistema con información de herramientas
            const systemPrompt = this.createSystemPrompt(tools);
            console.info('Prompt del sistema:')
            console.log(systemPrompt);

            // Prepara contexto breve de conversación (últimos 10 mensajes)
            const conversationContext = this.conversationHistory
                .slice(-10) // Mantén contexto acotado
                .map(msg => `${msg.role}: ${msg.content}`)
                .join('\n');

            // Llama al modelo con capacidad de herramientas (Anthropic tools)
            const response = await this.anthropic.messages.create({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 1000,
                system: systemPrompt,
                messages: [
                    {
                        role: 'user',
                        content: `Conversation context:\n${conversationContext}\n\nUser message: ${userMessage}`,
                    },
                ],
                tools: this.formatToolsForAnthropic(tools.tools),
            });

            console.info('Respuesta de Anthropic:')
            console.log(response.content);

            // Itera posibles bloques de la respuesta: texto directo o uso de herramienta
            for (const assistantMessage of response.content) {
                if (assistantMessage.type === 'text') {
                    const responseText = assistantMessage.text;

                    // Añade respuesta del asistente al historial
                    this.conversationHistory.push({
                        role: 'assistant',
                        content: responseText,
                        timestamp: new Date(),
                    });
                    ws?.send?.(JSON.stringify({
                        type: 'chat_response',
                        message: responseText,
                        timestamp: new Date().toISOString()
                    }));
                } else if (assistantMessage.type === 'tool_use') {
                    // Indicador de escritura mientras se ejecuta la tool
                    ws?.send?.(JSON.stringify({
                        type: 'typing',
                        message: 'El agente está pensando...',
                        timestamp: new Date().toISOString()
                    }));

                    // Ejecuta la herramienta solicitada por el modelo
                    const toolResult = await this.executeToolCall(assistantMessage);

                    // Solicita al modelo un mensaje final basado en el resultado de la tool
                    const finalResponse = await this.getFinalResponse(toolResult);

                    this.conversationHistory.push({
                        role: 'assistant',
                        content: finalResponse,
                        timestamp: new Date(),
                    });

                    ws?.send?.(JSON.stringify({
                        type: 'chat_response',
                        message: finalResponse,
                        timestamp: new Date().toISOString()
                    }));
                }
            }

            // Respuesta por defecto si no se generó contenido utilizable
            return {
                message: 'Lo lamento, pero no pude procesar tu solicitud.',
            };
        } catch (error) {
            console.error('Error procesando mensaje con MCP:', error);
            // Fallback a procesamiento directo si falla MCP
            return await this.processWithDirectService(userMessage, ws);
        }
    }

    // Flujo alternativo: sin MCP, usa lógica de intención + servicio de órdenes
    private async processWithDirectService(userMessage: string, ws: any): Promise<AgentResponse> {
        // Detecta intención (muy básico, a modo de demo)
        const action = await this.understandIntent(userMessage);
        let result = null;

        if (action.type !== 'general') {
            result = await this.executeAction(action);
        }

        // Prompt de sistema (sin herramientas)
        const systemPrompt = this.createSystemPrompt();

        // Contexto breve de conversación
        const conversationContext = this.conversationHistory
            .slice(-10)
            .map(msg => `${msg.role}: ${msg.content}`)
            .join('\n');

        // Construye mensaje al modelo incluyendo resultado de la acción (si lo hubo)
        let claudeMessage = `Conversation context:\n${conversationContext}\n\nUser message: ${userMessage}`;

        if (result) {
            claudeMessage += `\n\nAction executed: ${JSON.stringify(result, null, 2)}`;
        }

        // Llamada al modelo para redactar la respuesta final al usuario
        const response = await this.anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            system: systemPrompt,
            messages: [
                {
                    role: 'user',
                    content: claudeMessage,
                },
            ],
        });

        const responseText = response.content[0].type === 'text' ? response.content[0].text : 'Error processing response';

        // Persistir respuesta del asistente en historial
        this.conversationHistory.push({
            role: 'assistant',
            content: responseText,
            timestamp: new Date(),
        });

        // Emitir respuesta al cliente WebSocket (si aplica)
        ws?.send?.(JSON.stringify({
            type: 'chat_response',
            message: responseText,
            data: result,
            timestamp: new Date().toISOString()
        }));

        return {
            message: responseText,
            data: result,
        };
    }

    // Construye el prompt de sistema, incluyendo listado de tools si están disponibles
    private createSystemPrompt(tools?: any): string {
        let toolsInfo = '';
        if (tools && tools.tools) {
            toolsInfo = `\n\nAvailable tools:\n${tools.tools.map((tool: any) => `- ${tool.name}: ${tool.description}`).join('\n')}`;
        }

        return `You are an AI assistant specialized in order management and customer service. You help customers with:

1. **Order Information**: Look up order details, status, and history
2. **Order Status Updates**: Update order status and add notes
3. **Order Search**: Find orders by various criteria
4. **Order Creation**: Help create new orders
5. **Customer Support**: Provide friendly, helpful assistance

Guidelines:
- Always reply in spanish
- Always be polite and professional
- Provide clear, actionable information
- For order updates, confirm the changes with the customer
- If you can't find information, suggest alternative approaches
- Keep responses concise but comprehensive
- Use the data provided from actions to give accurate responses${toolsInfo}

Current time: ${new Date().toLocaleString()}`;
    }

    // Adapta el formato de herramientas MCP al requerido por Anthropic (tools API)
    private formatToolsForAnthropic(tools: any[]): any[] {
        return tools.map(tool => ({
            name: tool.name,
            description: tool.description,
            input_schema: tool.inputSchema,
        }));
    }

    // Ejecuta una herramienta remota a través del cliente MCP y retorna su resultado
    private async executeToolCall(toolUse: any): Promise<any> {
        try {
            console.info('Ejecutando herramienta en MCP:')
            console.log(toolUse);
            const result = await this.mcpClient.callTool({
                name: toolUse.name,
                arguments: toolUse.input,
            });

            console.info('Resultado de la herramienta:')
            console.log(result);
            return {
                toolName: toolUse.name,
                result: ((result as any).content[0] as any).text,
            };
        } catch (error) {
            console.error('Error ejecutando herramienta en MCP:',error);
            return {
                toolName: toolUse.name,
                error: `Failed to execute tool: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    // Pide al modelo redactar una respuesta clara en español basada en el resultado de la tool
    private async getFinalResponse(toolResult: any): Promise<string> {
        try {
            console.info('Pidiendo respuesta final al modelo Anthropic...')
            const response = await this.anthropic.messages.create({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 500,
                system: 'You are a helpful assistant. Provide a clear, user-friendly response based on the tool execution result. Always reply in spanish',
                messages: [
                    {
                        role: 'user',
                        content: `Tool execution result: ${JSON.stringify(toolResult, null, 2)}\n\nPlease provide a clear response to the user based on this result.`,
                    },
                ],
            });

            console.info('Respuesta final:')
            console.log(response);
            return response.content[0].type === 'text' ? response.content[0].text : 'Error processing response';
        } catch (error) {
            console.error('Error obteniendo respuesta final:', error);
            return 'Ejecuté la solicitud, pero hubo un error al proporcionar una respuesta detallada.';
        }
    }

    // Heurística simple para inferir intención del usuario a partir del texto
    private async understandIntent(message: string): Promise<any> {
        const lowerMessage = message.toLowerCase();

        // Detecta patrón de ID de orden (e.g., ORD-001)
        const orderIdMatch = message.match(/ORD-\d{3}/i);
        if (orderIdMatch) {
            return {
                type: 'get_order',
                orderId: orderIdMatch[0]
            };
        }

        // Búsqueda por nombres de clientes conocidos (demo)
        const customerPatterns = ['juan pérez', 'maría garcía', 'carlos lópez', 'ana rodríguez'];
        const customerMatch = customerPatterns.find(pattern =>
            lowerMessage.includes(pattern.toLowerCase())
        );
        if (customerMatch) {
            return {
                type: 'get_orders_by_customer',
                customerName: customerMatch
            };
        }

        // Consultas de estado
        if (lowerMessage.includes('estado') || lowerMessage.includes('status')) {
            return {
                type: 'get_order_status',
                message: message
            };
        }

        // Solicitudes de actualización de estado
        if (lowerMessage.includes('actualiza') || lowerMessage.includes('cambia') || lowerMessage.includes('update')) {
            return {
                type: 'update_order_status',
                message: message
            };
        }

        // Búsquedas libres
        if (lowerMessage.includes('busca') || lowerMessage.includes('encuentra') || lowerMessage.includes('search')) {
            return {
                type: 'search_orders',
                query: message
            };
        }

        // Creación de órdenes
        if (lowerMessage.includes('crea') || lowerMessage.includes('nueva orden') || lowerMessage.includes('create')) {
            return {
                type: 'create_order',
                message: message
            };
        }

        // Filtro por estado en español
        const statusKeywords = ['pendiente', 'procesando', 'enviado', 'entregado', 'cancelado'];
        const statusMatch = statusKeywords.find(status => lowerMessage.includes(status));
        if (statusMatch) {
            return {
                type: 'get_orders_by_status',
                status: this.mapStatusToEnglish(statusMatch)
            };
        }

        // Sin intención clara: respuesta general
        return {type: 'general'};
    }

    // Mapea estados en español a los valores del tipo OrderStatus (inglés)
    private mapStatusToEnglish(spanishStatus: string): OrderStatus {
        const statusMap: { [key: string]: OrderStatus } = {
            'pendiente': 'pending',
            'procesando': 'processing',
            'enviado': 'shipped',
            'entregado': 'delivered',
            'cancelado': 'cancelled'
        };
        return statusMap[spanishStatus] || 'pending';
    }

    // Ejecuta la acción derivada de la intención usando el servicio de órdenes
    private async executeAction(action: any): Promise<any> {
        try {
            switch (action.type) {
                case 'get_order':
                    return await this.orderService.getOrderById(action.orderId);

                case 'get_orders_by_customer':
                    // Mapeo simple nombre→ID de cliente para la demo
                    const customerMap: { [key: string]: string } = {
                        'juan pérez': 'CUST-001',
                        'maría garcía': 'CUST-002',
                        'carlos lópez': 'CUST-003',
                        'ana rodríguez': 'CUST-004'
                    };
                    const customerId = customerMap[action.customerName.toLowerCase()];
                    if (customerId) {
                        return await this.orderService.getOrdersByCustomer(customerId);
                    }
                    return null;

                case 'get_orders_by_status':
                    return await this.orderService.getOrdersByStatus(action.status);

                case 'search_orders':
                    return await this.orderService.searchOrders(action.query);

                case 'update_order_status':
                    // Extrae ID de orden y nuevo estado desde el texto del usuario
                    const orderIdMatch = action.message.match(/ORD-\d{3}/i);
                    const statusMatch = action.message.match(/(enviado|shipped|entregado|delivered|procesando|processing)/i);
                    if (orderIdMatch && statusMatch) {
                        const newStatus = this.mapStatusToEnglish(statusMatch[0].toLowerCase());
                        return await this.orderService.updateOrder(orderIdMatch[0], {status: newStatus});
                    }
                    return null;

                case 'create_order':
                    // Placeholder para creación: en demo no se implementa completamente aquí
                    return {
                        message: 'Order creation functionality would be implemented here',
                        action: 'create_order'
                    };

                default:
                    return null;
            }
        } catch (error) {
            console.error('Error executing action:', error);
            return {error: 'Failed to execute action'};
        }
    }

    // Exposición del historial actual (copia superficial para inmutabilidad)
    getConversationHistory(): ChatMessage[] {
        return [...this.conversationHistory];
    }

    // Limpia el historial de conversación
    clearHistory(): void {
        this.conversationHistory = [];
    }
}
