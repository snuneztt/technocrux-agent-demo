import { Order, OrderStatus, OrderUpdate, OrderSearchParams } from '../types/order';
import { mockOrders } from '../data/mockOrders';

export class OrderService {
  private orders: Order[] = [...mockOrders];

  async getOrderById(orderId: string): Promise<Order | null> {
    return this.orders.find(order => order.id === orderId) || null;
  }

  async getOrdersByCustomer(customerId: string): Promise<Order[]> {
    return this.orders.filter(order => order.customerId === customerId);
  }

  async getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
    return this.orders.filter(order => order.status === status);
  }

  async getAllOrders(params?: OrderSearchParams): Promise<Order[]> {
    let filteredOrders = [...this.orders];

    if (params?.customerId) {
      filteredOrders = filteredOrders.filter(order => order.customerId === params.customerId);
    }

    if (params?.status) {
      filteredOrders = filteredOrders.filter(order => order.status === params.status);
    }

    if (params?.dateFrom) {
      const fromDate = new Date(params.dateFrom);
      filteredOrders = filteredOrders.filter(order => new Date(order.createdAt) >= fromDate);
    }

    if (params?.dateTo) {
      const toDate = new Date(params.dateTo);
      filteredOrders = filteredOrders.filter(order => new Date(order.createdAt) <= toDate);
    }

    // Apply pagination
    const offset = params?.offset || 0;
    const limit = params?.limit || 10;
    
    return filteredOrders.slice(offset, offset + limit);
  }

  async updateOrder(orderId: string, updates: OrderUpdate): Promise<Order | null> {
    const orderIndex = this.orders.findIndex(order => order.id === orderId);
    
    if (orderIndex === -1) {
      return null;
    }

    const order = this.orders[orderIndex];
    const updatedOrder: Order = {
      ...order,
      ...updates,
      updatedAt: new Date().toISOString(),
      items: updates.items ? updates.items.map(item => ({
        id: item.id || `ITEM-${Date.now()}`,
        productId: item.productId || '',
        productName: item.productName || '',
        quantity: item.quantity || 0,
        unitPrice: item.unitPrice || 0,
        totalPrice: (item.quantity || 0) * (item.unitPrice || 0)
      })) : order.items
    };

    this.orders[orderIndex] = updatedOrder;
    return updatedOrder;
  }

  async createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const newOrder: Order = {
      ...orderData,
      id: `ORD-${String(this.orders.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.orders.push(newOrder);
    return newOrder;
  }

  async getOrderHistory(orderId: string): Promise<string[]> {
    // Simulate order history
    const order = await this.getOrderById(orderId);
    if (!order) return [];

    const history = [
      `Order created on ${new Date(order.createdAt).toLocaleDateString()}`,
      `Status changed to ${order.status} on ${new Date(order.updatedAt).toLocaleDateString()}`
    ];

    return history;
  }

  async searchOrders(query: string): Promise<Order[]> {
    const searchTerm = query.toLowerCase();
    return this.orders.filter(order => 
      order.id.toLowerCase().includes(searchTerm) ||
      order.customerName.toLowerCase().includes(searchTerm) ||
      order.customerEmail.toLowerCase().includes(searchTerm) ||
      order.items.some(item => item.productName.toLowerCase().includes(searchTerm))
    );
  }
}
