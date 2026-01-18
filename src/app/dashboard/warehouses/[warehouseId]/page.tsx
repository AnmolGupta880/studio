'use client';

import { useParams } from 'next/navigation';
import { useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import type { Warehouse, Product, Inventory } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';

export default function WarehouseDetailPage() {
  const params = useParams();
  const warehouseId = params.warehouseId as string;
  const firestore = useFirestore();

  const warehouseDocRef = useMemoFirebase(() => warehouseId ? doc(firestore, 'warehouses', warehouseId) : null, [firestore, warehouseId]);
  const { data: warehouse, isLoading: isLoadingWarehouse } = useDoc<Warehouse>(warehouseDocRef);

  const productsQuery = useMemoFirebase(() => warehouseId ? collection(firestore, 'warehouses', warehouseId, 'products') : null, [firestore, warehouseId]);
  const { data: products, isLoading: isLoadingProducts } = useCollection<Product>(productsQuery);

  const inventoryQuery = useMemoFirebase(() => warehouseId ? collection(firestore, 'warehouses', warehouseId, 'inventory') : null, [firestore, warehouseId]);
  const { data: inventory, isLoading: isLoadingInventory } = useCollection<Inventory>(inventoryQuery);

  const inventoryMap = useMemo(() => {
    if (!inventory) return new Map<string, number>();
    return new Map(inventory.map(item => [item.productId, item.quantity]));
  }, [inventory]);

  const isLoading = isLoadingWarehouse || isLoadingProducts || isLoadingInventory;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/dashboard/warehouses">
            <ArrowLeft />
            <span className="sr-only">Back to Warehouses</span>
          </Link>
        </Button>
        <div>
          {isLoadingWarehouse ? (
            <Skeleton className="h-8 w-48 mb-1" />
          ) : (
            <h1 className="text-2xl font-bold font-headline">{warehouse?.name}</h1>
          )}
          {isLoadingWarehouse ? (
             <Skeleton className="h-5 w-64" />
          ): (
            <p className="text-muted-foreground">{warehouse?.location}</p>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Details</CardTitle>
          <CardDescription>
            Current stock levels for all products in this warehouse.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Quantity in Stock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : products && products.length > 0 ? (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell className="text-right">${product.price.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {inventoryMap.get(product.id) ?? 'N/A'}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No products found in this warehouse. Go to the Products page to add some.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
