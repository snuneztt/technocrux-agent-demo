export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  shippingAddress: Address;
  notes?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export type OrderStatus = 
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export interface OrderUpdate {
  status?: OrderStatus;
  notes?: string;
  items?: Partial<OrderItem>[];
}

export interface OrderSearchParams {
  customerId?: string;
  status?: OrderStatus;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}
