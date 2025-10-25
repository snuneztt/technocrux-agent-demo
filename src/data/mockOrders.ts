import { Order } from '../types/order';

export const mockOrders: Order[] = [
  {
    id: 'ORD-001',
    customerId: 'CUST-001',
    customerName: 'Juan Pérez',
    customerEmail: 'juan.perez@email.com',
    status: 'processing',
    items: [
      {
        id: 'ITEM-001',
        productId: 'PROD-001',
        productName: 'Laptop Dell XPS 13',
        quantity: 1,
        unitPrice: 1299.99,
        totalPrice: 1299.99
      },
      {
        id: 'ITEM-002',
        productId: 'PROD-002',
        productName: 'Mouse Logitech MX Master',
        quantity: 1,
        unitPrice: 99.99,
        totalPrice: 99.99
      }
    ],
    total: 1399.98,
    currency: 'USD',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T14:20:00Z',
    shippingAddress: {
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      country: 'USA'
    },
    notes: 'Customer requested expedited shipping'
  },
  {
    id: 'ORD-002',
    customerId: 'CUST-002',
    customerName: 'María García',
    customerEmail: 'maria.garcia@email.com',
    status: 'shipped',
    items: [
      {
        id: 'ITEM-003',
        productId: 'PROD-003',
        productName: 'iPhone 15 Pro',
        quantity: 1,
        unitPrice: 999.99,
        totalPrice: 999.99
      }
    ],
    total: 999.99,
    currency: 'USD',
    createdAt: '2024-01-14T09:15:00Z',
    updatedAt: '2024-01-16T11:30:00Z',
    shippingAddress: {
      street: '456 Oak Ave',
      city: 'Los Angeles',
      state: 'CA',
      zipCode: '90210',
      country: 'USA'
    }
  },
  {
    id: 'ORD-003',
    customerId: 'CUST-003',
    customerName: 'Carlos López',
    customerEmail: 'carlos.lopez@email.com',
    status: 'delivered',
    items: [
      {
        id: 'ITEM-004',
        productId: 'PROD-004',
        productName: 'Samsung Galaxy S24',
        quantity: 1,
        unitPrice: 799.99,
        totalPrice: 799.99
      },
      {
        id: 'ITEM-005',
        productId: 'PROD-005',
        productName: 'Phone Case',
        quantity: 2,
        unitPrice: 29.99,
        totalPrice: 59.98
      }
    ],
    total: 859.97,
    currency: 'USD',
    createdAt: '2024-01-10T16:45:00Z',
    updatedAt: '2024-01-18T09:00:00Z',
    shippingAddress: {
      street: '789 Pine St',
      city: 'Chicago',
      state: 'IL',
      zipCode: '60601',
      country: 'USA'
    }
  },
  {
    id: 'ORD-004',
    customerId: 'CUST-004',
    customerName: 'Ana Rodríguez',
    customerEmail: 'ana.rodriguez@email.com',
    status: 'pending',
    items: [
      {
        id: 'ITEM-006',
        productId: 'PROD-006',
        productName: 'MacBook Pro 16"',
        quantity: 1,
        unitPrice: 2499.99,
        totalPrice: 2499.99
      }
    ],
    total: 2499.99,
    currency: 'USD',
    createdAt: '2024-01-17T13:20:00Z',
    updatedAt: '2024-01-17T13:20:00Z',
    shippingAddress: {
      street: '321 Elm St',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101',
      country: 'USA'
    }
  }
];
