import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { OrderService } from './services/orderService.js';
import { OrderStatus } from './types/order.js';

// Servicio de dominio que maneja la lógica de órdenes (memoria/mock en este proyecto)
const orderService = new OrderService();

// Instancia del servidor MCP (Model Context Protocol) que expondrá herramientas (tools)
// para que un cliente/agent pueda llamarlas vía stdio.
const server = new Server(
  {
    name: 'order-management-server',
    version: '1.0.0',
  }
);

/**
 * Handler para listar las herramientas disponibles.
 * Responde a ListToolsRequest con el catálogo de "tools" que este servidor expone,
 * incluyendo el esquema de entrada (inputSchema) para validación/descubrimiento.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_order_by_id',
        description: 'Get order details by order ID',
        inputSchema: {
          type: 'object',
          properties: {
            orderId: {
              type: 'string',
              description: 'The order ID to retrieve',
            },
          },
          required: ['orderId'],
        },
      },
      {
        name: 'get_orders_by_customer',
        description: 'Get all orders for a specific customer',
        inputSchema: {
          type: 'object',
          properties: {
            customerId: {
              type: 'string',
              description: 'The customer ID to search for',
            },
          },
          required: ['customerId'],
        },
      },
      {
        name: 'get_orders_by_status',
        description: 'Get orders filtered by status',
        inputSchema: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
              description: 'The order status to filter by',
            },
          },
          required: ['status'],
        },
      },
      {
        name: 'update_order_status',
        description: 'Update the status of an order',
        inputSchema: {
          type: 'object',
          properties: {
            orderId: {
              type: 'string',
              description: 'The order ID to update',
            },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
              description: 'The new status for the order',
            },
            notes: {
              type: 'string',
              description: 'Optional notes about the status change',
            },
          },
          required: ['orderId', 'status'],
        },
      },
      {
        name: 'search_orders',
        description: 'Search orders by various criteria',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query (order ID, customer name, email, or product name)',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_order_history',
        description: 'Get the history/timeline of an order',
        inputSchema: {
          type: 'object',
          properties: {
            orderId: {
              type: 'string',
              description: 'The order ID to get history for',
            },
          },
          required: ['orderId'],
        },
      },
      {
        name: 'create_order',
        description: 'Create a new order',
        inputSchema: {
          type: 'object',
          properties: {
            customerId: {
              type: 'string',
              description: 'Customer ID',
            },
            customerName: {
              type: 'string',
              description: 'Customer name',
            },
            customerEmail: {
              type: 'string',
              description: 'Customer email',
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  productName: { type: 'string' },
                  quantity: { type: 'number' },
                  unitPrice: { type: 'number' },
                },
                required: ['productId', 'productName', 'quantity', 'unitPrice'],
              },
              description: 'Order items',
            },
            shippingAddress: {
              type: 'object',
              properties: {
                street: { type: 'string' },
                city: { type: 'string' },
                state: { type: 'string' },
                zipCode: { type: 'string' },
                country: { type: 'string' },
              },
              required: ['street', 'city', 'state', 'zipCode', 'country'],
              description: 'Shipping address',
            },
            notes: {
              type: 'string',
              description: 'Optional order notes',
            },
          },
          required: ['customerId', 'customerName', 'customerEmail', 'items', 'shippingAddress'],
        },
      },
    ],
  };
});

/**
 * Handler principal para ejecutar "tool calls" provenientes del cliente MCP.
 * Valida argumentos básicos y delega en OrderService según el nombre de la herramienta.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (!args) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'No se proporcionaron argumentos',
                },
            ],
        };
    }

    try {
        switch (name) {
            case 'get_order_by_id': {
                // Obtiene una orden por ID y responde con JSON o mensaje de no encontrado.
                const order = await orderService.getOrderById((args as any).orderId);
                return {
                    content: [
                        {
                            type: 'text',
                            text: order
                                ? JSON.stringify(order, null, 2)
                                : `Orden ${(args as any).orderId} no encontrada`,
                        },
                    ],
                };
            }

            case 'get_orders_by_customer': {
                // Lista órdenes por ID de cliente.
                const orders = await orderService.getOrdersByCustomer((args as any).customerId);
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(orders, null, 2),
                        },
                    ],
                };
            }

            case 'get_orders_by_status': {
                // Filtra órdenes por estado.
                const orders = await orderService.getOrdersByStatus((args as any).status as OrderStatus);
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(orders, null, 2),
                        },
                    ],
                };
            }

            case 'update_order_status': {
                // Actualiza el estado (y notas opcionales) de una orden.
                const updatedOrder = await orderService.updateOrder((args as any).orderId, {
                    status: (args as any).status as OrderStatus,
                    notes: (args as any).notes,
                });
                return {
                    content: [
                        {
                            type: 'text',
                            text: updatedOrder
                                ? `El estado de la orden ${(args as any).orderId} fue actualizado a ${(args as any).status}`
                                : `Orden ${(args as any).orderId} no encontrada`,
                        },
                    ],
                };
            }

            case 'search_orders': {
                // Búsqueda por término libre en varios campos de la orden.
                const orders = await orderService.searchOrders((args as any).query);
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(orders, null, 2),
                        },
                    ],
                };
            }

            case 'get_order_history': {
                // Devuelve una línea de tiempo/historial simple de la orden.
                const history = await orderService.getOrderHistory((args as any).orderId);
                return {
                    content: [
                        {
                            type: 'text',
                            text: history.length > 0
                                ? history.join('\n')
                                : `No se encontró historial para la orden ${(args as any).orderId}`,
                        },
                    ],
                };
            }

            case 'create_order': {
                // Crea una nueva orden calculando totales por ítem y total global.
                const orderArgs = args as any;
                const newOrder = await orderService.createOrder({
                    customerId: orderArgs.customerId,
                    customerName: orderArgs.customerName,
                    customerEmail: orderArgs.customerEmail,
                    status: 'pending',
                    items: orderArgs.items.map((item: any) => ({
                        id: `ITEM-${Date.now()}`,
                        productId: item.productId,
                        productName: item.productName,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        totalPrice: item.quantity * item.unitPrice,
                    })),
                    total: orderArgs.items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0),
                    currency: 'USD',
                    shippingAddress: orderArgs.shippingAddress,
                    notes: orderArgs.notes,
                });
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Orden creada exitosamente: ${JSON.stringify(newOrder, null, 2)}`,
                        },
                    ],
                };
            }

            default:
                // Nombre de herramienta desconocido.
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Herramienta desconocida: ${name}`,
                        },
                    ],
                };
        }
    } catch (error) {
        // Manejo de errores genérico que devuelve el mensaje al cliente MCP.
        return {
            content: [
                {
                    type: 'text',
                    text: `Error ejecutando la herramienta ${name}: ${error instanceof Error ? error.message : 'Error desconocido'}`,
                },
            ],
        };
    }
});

// Punto de entrada: inicia el transporte stdio y conecta el servidor MCP.
// Deja el proceso escuchando por stdin/stdout para clientes MCP.
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Servidor MCP de manejo de órdenes ejecuntando en stdio');
}

// Arranque y salida segura ante error.
main().catch((error) => {
    console.error('Server error:', error);
    process.exit(1);
});
