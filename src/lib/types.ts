import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'staff';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
};

export type Warehouse = {
  id: string;
  name: string;
  location: string;
  createdBy: string;
  createdAt: Timestamp;
  members: { [key: string]: UserRole };
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  category: string;
  warehouseId: string;
  createdAt: Timestamp;
};

export type Inventory = {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  lastUpdated: Timestamp;
};

export type OrderStatus =
  | 'Pending'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type OrderItem = {
  productId: string;
  name: string;
  quantity: number;
  price: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  items: OrderItem[];
  warehouseId: string;
  status: OrderStatus;
  createdAt: Timestamp;
};

export type AuditLog = {
  id: string;
  action: string;
  userId: string;
  timestamp: Timestamp;
  details?: Record<string, any>;
};
