'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  useFirestore,
  useUser,
  useCollection,
  useMemoFirebase,
} from '@/firebase';
import {
  collection,
  query,
  where,
  doc,
  serverTimestamp,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import type { Warehouse, Product, Order, OrderStatus } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, PlusCircle, Trash2, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { format } from 'date-fns';

const orderItemSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  name: z.string(),
  price: z.number(),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
});

const orderFormSchema = z.object({
  orderNumber: z.string().min(1, 'Order number is required.'),
  items: z.array(orderItemSchema).min(1, 'Order must have at least one item.'),
});

const statusOptions: OrderStatus[] = ['Pending', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrdersPage() {
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [isFormOpen, setFormOpen] = useState(false);

  const userWarehousesQuery = useMemoFirebase(
    () =>
      authUser
        ? query(collection(firestore, 'warehouses'), where(`members.${authUser.uid}`, 'in', ['admin', 'staff']))
        : null,
    [authUser, firestore]
  );
  const { data: userWarehouses, isLoading: isLoadingWarehouses } = useCollection<Warehouse>(userWarehousesQuery);

  const ordersQuery = useMemoFirebase(
    () => (selectedWarehouseId ? collection(firestore, 'warehouses', selectedWarehouseId, 'orders') : null),
    [selectedWarehouseId]
  );
  const { data: orders, isLoading: isLoadingOrders } = useCollection<Order>(ordersQuery);

  const productsQuery = useMemoFirebase(
    () => (selectedWarehouseId ? collection(firestore, 'warehouses', selectedWarehouseId, 'products') : null),
    [selectedWarehouseId]
  );
  const { data: warehouseProducts, isLoading: isLoadingProducts } = useCollection<Product>(productsQuery);

  useEffect(() => {
    if (!selectedWarehouseId && userWarehouses && userWarehouses.length > 0) {
      setSelectedWarehouseId(userWarehouses[0].id);
    }
  }, [userWarehouses, selectedWarehouseId]);

  const form = useForm<z.infer<typeof orderFormSchema>>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: { orderNumber: `ORD-${Date.now()}`, items: [] },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });
  
  const openForm = () => {
    form.reset({ orderNumber: `ORD-${Date.now()}`, items: [] });
    setFormOpen(true);
  };

  const handleProductSelect = (product: Product, index: number) => {
    form.setValue(`items.${index}.name`, product.name);
    form.setValue(`items.${index}.price`, product.price);
  };
  
  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if(!selectedWarehouseId) return;
    const orderRef = doc(firestore, 'warehouses', selectedWarehouseId, 'orders', orderId);
    try {
        await updateDocumentNonBlocking(orderRef, { status: newStatus });
        toast({ title: "Status Updated", description: `Order status changed to ${newStatus}.` });
    } catch(error) {
        console.error("Error updating status:", error);
        toast({ variant: 'destructive', title: "Error", description: "Could not update order status." });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if(!selectedWarehouseId) return;
    try {
      await deleteDocumentNonBlocking(doc(firestore, 'warehouses', selectedWarehouseId, 'orders', orderId));
      toast({ title: 'Order Deleted' });
    } catch(e) {
      toast({ variant: 'destructive', title: 'Error deleting order' });
    }
  };

  const handleFormSubmit = async (values: z.infer<typeof orderFormSchema>) => {
    if (!selectedWarehouseId) return;

    try {
      const batch = writeBatch(firestore);

      // 1. Create the new order document
      const newOrderRef = doc(collection(firestore, 'warehouses', selectedWarehouseId, 'orders'));
      const newOrderData = {
        ...values,
        warehouseId: selectedWarehouseId,
        status: 'Pending' as OrderStatus,
        createdAt: serverTimestamp(),
      };
      batch.set(newOrderRef, newOrderData);

      // 2. Update inventory for each item
      for (const item of values.items) {
        const inventoryQuery = query(
          collection(firestore, 'warehouses', selectedWarehouseId, 'inventory'),
          where('productId', '==', item.productId)
        );
          
        const inventorySnapshot = await getDocs(inventoryQuery);

        if (!inventorySnapshot.empty) {
          // Inventory record exists, update it
          const inventoryDoc = inventorySnapshot.docs[0];
          const currentQty = inventoryDoc.data().quantity;
          if (currentQty >= item.quantity) {
            const newQty = currentQty - item.quantity;
            batch.update(inventoryDoc.ref, { quantity: newQty, lastUpdated: serverTimestamp() });
          } else {
              toast({ variant: 'destructive', title: 'Insufficient Stock', description: `Not enough stock for ${item.name}.` });
              return; // Abort submission
          }
        } else {
          // Inventory record does NOT exist, create it with a default stock
          const newInventoryRef = doc(collection(firestore, 'warehouses', selectedWarehouseId, 'inventory'));
          const defaultStock = 100;
          if (defaultStock >= item.quantity) {
              batch.set(newInventoryRef, {
                  productId: item.productId,
                  warehouseId: selectedWarehouseId,
                  quantity: defaultStock - item.quantity,
                  lastUpdated: serverTimestamp(),
              });
          } else {
              toast({ variant: 'destructive', title: 'Insufficient Stock', description: `Not enough stock for ${item.name}.` });
              return; // Abort submission
          }
        }
      }

      await batch.commit();
      toast({ title: 'Order Created', description: `Order ${values.orderNumber} has been created.` });
      setFormOpen(false);
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create order. Please try again.',
      });
    }
  };

  const isLoading = isLoadingWarehouses || (selectedWarehouseId && (isLoadingOrders || isLoadingProducts));

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Orders</CardTitle>
              <CardDescription>Create and manage customer orders.</CardDescription>
            </div>
            <div className="flex items-center gap-4">
              {isLoadingWarehouses ? <Skeleton className="h-10 w-48"/> : (userWarehouses && userWarehouses.length > 0 &&
                <Select value={selectedWarehouseId ?? ''} onValueChange={setSelectedWarehouseId}>
                  <SelectTrigger className="w-[180px]"><SelectValue placeholder="Select Warehouse" /></SelectTrigger>
                  <SelectContent>
                    {userWarehouses.map(wh => <SelectItem key={wh.id} value={wh.id}>{wh.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <Button onClick={openForm} disabled={!selectedWarehouseId}>
                <PlusCircle className="mr-2" /> Create Order
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : orders && orders.length > 0 ? (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.orderNumber}</TableCell>
                    <TableCell>{order.createdAt ? format(order.createdAt.toDate(), 'PP') : 'N/A'}</TableCell>
                    <TableCell>{order.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
                    <TableCell>${order.items.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Select value={order.status} onValueChange={(newStatus) => handleStatusChange(order.id, newStatus as OrderStatus)}>
                          <SelectTrigger className='w-32'>
                              <SelectValue/>
                          </SelectTrigger>
                          <SelectContent>
                              {statusOptions.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}
                          </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                       <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete the order.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteOrder(order.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    {selectedWarehouseId ? "No orders found in this warehouse." : "Please select a warehouse."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>Create New Order</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="orderNumber"
                render={({ field }) => (
                  <FormItem><FormLabel>Order Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )}
              />
              <div className="space-y-2">
                <FormLabel>Items</FormLabel>
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <FormField
                      control={form.control}
                      name={`items.${index}.productId`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <Select onValueChange={(value) => {
                            field.onChange(value);
                            const selectedProduct = warehouseProducts?.find(p => p.id === value);
                            if (selectedProduct) handleProductSelect(selectedProduct, index);
                          }} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select a product" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {isLoadingProducts ? <SelectItem value="loading" disabled>Loading...</SelectItem> :
                                warehouseProducts?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                        control={form.control}
                        name={`items.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem><FormControl><Input type="number" placeholder="Qty" className="w-24" {...field} /></FormControl><FormMessage /></FormItem>
                        )}
                      />
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}><X className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: '', name: '', price: 0, quantity: 1 })}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Item
                </Button>
                 <FormMessage>{form.formState.errors.items?.message}</FormMessage>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 animate-spin" />}
                  Create Order
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
