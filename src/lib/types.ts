export type OrderStatus =
  | 'Pending'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type Order = {
  id: string;
  customerName: string;
  customerEmail: string;
  date: string;
  status: OrderStatus;
  warehouse: string;
  total: number;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  warehouse: string;
  imageUrl: string;
  imageHint: string;
};

export type Warehouse = {
  id: string;
  name: string;
  location: string;
  capacity: number;
  stockCount: number;
};
