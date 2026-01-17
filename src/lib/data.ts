import type { Order, Product, Warehouse } from '@/lib/types';
import placeholderData from '@/lib/placeholder-images.json';

const getPlaceholder = (id: string) => {
  const img = placeholderData.placeholderImages.find((p) => p.id === id);
  return {
    url: img?.imageUrl ?? 'https://picsum.photos/seed/placeholder/200/200',
    hint: img?.imageHint ?? 'placeholder',
  };
};

export const orders: Order[] = [
  {
    id: 'ORD001',
    customerName: 'John Doe',
    customerEmail: 'john.doe@example.com',
    date: '2023-10-26',
    status: 'Delivered',
    warehouse: 'Warehouse A',
    total: 150.0,
  },
  {
    id: 'ORD002',
    customerName: 'Jane Smith',
    customerEmail: 'jane.smith@example.com',
    date: '2023-10-25',
    status: 'Shipped',
    warehouse: 'Warehouse B',
    total: 200.5,
  },
  {
    id: 'ORD003',
    customerName: 'Bob Johnson',
    customerEmail: 'bob.j@example.com',
    date: '2023-10-24',
    status: 'Packed',
    warehouse: 'Warehouse A',
    total: 75.25,
  },
  {
    id: 'ORD004',
    customerName: 'Alice Williams',
    customerEmail: 'alice.w@example.com',
    date: '2023-10-23',
    status: 'Pending',
    warehouse: 'Warehouse C',
    total: 300.0,
  },
  {
    id: 'ORD005',
    customerName: 'Charlie Brown',
    customerEmail: 'charlie.b@example.com',
    date: '2023-10-22',
    status: 'Cancelled',
    warehouse: 'Warehouse B',
    total: 50.0,
  },
];

export const products: Product[] = [
  {
    id: 'PROD001',
    name: 'Laptop Pro',
    sku: 'LP-001',
    category: 'Electronics',
    price: 1200,
    stock: 15,
    warehouse: 'Warehouse A',
    imageUrl: getPlaceholder('laptop').url,
    imageHint: getPlaceholder('laptop').hint,
  },
  {
    id: 'PROD002',
    name: 'Wireless Mouse',
    sku: 'WM-002',
    category: 'Accessories',
    price: 25,
    stock: 150,
    warehouse: 'Warehouse B',
    imageUrl: getPlaceholder('mouse').url,
    imageHint: getPlaceholder('mouse').hint,
  },
  {
    id: 'PROD003',
    name: 'Mechanical Keyboard',
    sku: 'MK-003',
    category: 'Accessories',
    price: 100,
    stock: 3,
    warehouse: 'Warehouse A',
    imageUrl: getPlaceholder('keyboard').url,
    imageHint: getPlaceholder('keyboard').hint,
  },
  {
    id: 'PROD004',
    name: '4K Monitor',
    sku: '4KM-004',
    category: 'Electronics',
    price: 450,
    stock: 30,
    warehouse: 'Warehouse C',
    imageUrl: getPlaceholder('monitor').url,
    imageHint: getPlaceholder('monitor').hint,
  },
  {
    id: 'PROD005',
    name: 'USB-C Hub',
    sku: 'UCH-005',
    category: 'Accessories',
    price: 45,
    stock: 200,
    warehouse: 'Warehouse B',
    imageUrl: getPlaceholder('hub').url,
    imageHint: getPlaceholder('hub').hint,
  },
];

export const warehouses: Warehouse[] = [
  {
    id: 'WH001',
    name: 'Warehouse A',
    location: 'New York, NY',
    capacity: 10000,
    stockCount: 5250,
  },
  {
    id: 'WH002',
    name: 'Warehouse B',
    location: 'Los Angeles, CA',
    capacity: 15000,
    stockCount: 11500,
  },
  {
    id: 'WH003',
    name: 'Warehouse C',
    location: 'Chicago, IL',
    capacity: 8000,
    stockCount: 4800,
  },
];
