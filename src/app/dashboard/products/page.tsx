'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  useFirestore,
  useUser,
  useCollection,
  useMemoFirebase,
  updateDocumentNonBlocking,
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
import type { Warehouse, Product, User as UserType } from '@/lib/types';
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
  DialogTrigger,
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
import { Loader2, PlusCircle, Edit, Trash2, Wand2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const productFormSchema = z.object({
  name: z.string().min(2, { message: 'Product name must be at least 2 characters.' }),
  sku: z.string().min(2, { message: 'SKU must be at least 2 characters.' }),
  price: z.coerce.number().positive({ message: 'Price must be a positive number.' }),
  category: z.string().min(2, { message: 'Category must be at least 2 characters.' }),
});

const sampleProducts = [
  // Electronics
  { name: 'Laptop Pro 15"', sku: 'LP15-2023', price: 1299.99, category: 'Electronics' },
  { name: 'Wireless Mouse', sku: 'WM-101', price: 25.5, category: 'Electronics' },
  { name: 'Mechanical Keyboard', sku: 'MK-200', price: 89.99, category: 'Electronics' },
  { name: '4K Monitor 27"', sku: '4KM-27', price: 349.99, category: 'Electronics' },
  { name: 'USB-C Hub', sku: 'USBC-HUB-8', price: 45.0, category: 'Electronics' },
  { name: 'Webcam 1080p', sku: 'WC-1080P', price: 59.99, category: 'Electronics' },
  // Office Supplies
  { name: 'A4 Printer Paper (500 Sheets)', sku: 'A4P-500', price: 9.99, category: 'Office Supplies' },
  { name: 'Gel Pens (12-pack)', sku: 'GP-12', price: 12.0, category: 'Office Supplies' },
  { name: 'Sticky Notes (6-pack)', sku: 'SN-6', price: 5.99, category: 'Office Supplies' },
  { name: 'Executive Leather Notebook', sku: 'ELN-01', price: 19.99, category: 'Office Supplies' },
  { name: 'Desk Organizer', sku: 'DO-BLACK', price: 22.75, category: 'Office Supplies' },
  { name: 'Whiteboard (3x2 ft)', sku: 'WB-3X2', price: 45.5, category: 'Office Supplies' },
  // Home Goods
  { name: 'Aromatherapy Diffuser', sku: 'AD-WOOD', price: 39.95, category: 'Home Goods' },
  { name: 'Plush Velvet Cushion', sku: 'PVC-GREY', price: 29.99, category: 'Home Goods' },
  { name: 'Stainless Steel Water Bottle', sku: 'SSWB-750', price: 18.5, category: 'Home Goods' },
  { name: 'Bamboo Cutting Board Set', sku: 'BCBS-3', price: 24.99, category: 'Home Goods' },
  { name: 'Organic Cotton Bath Towel', sku: 'OCBT-WHT', price: 35.0, category: 'Home Goods' },
  // Apparel
  { name: "Men's Classic T-Shirt", sku: 'MCT-BLK-L', price: 15.0, category: 'Apparel' },
  { name: "Women's Yoga Pants", sku: 'WYP-BLK-M', price: 49.99, category: 'Apparel' },
  { name: 'Unisex Hoodie', sku: 'UH-GRY-M', price: 55.0, category: 'Apparel' },
  { name: 'Running Shoes', sku: 'RS-N-42', price: 120.0, category: 'Apparel' },
  { name: 'Leather Belt', sku: 'LB-BRN-34', price: 40.0, category: 'Apparel' },
  // Books
  { name: 'The Silent Patient', sku: 'BOOK-9781250301697', price: 14.99, category: 'Books' },
  { name: 'Atomic Habits', sku: 'BOOK-9780735211292', price: 16.5, category: 'Books' },
  // Health & Beauty
  { name: 'Vitamin C Serum', sku: 'VCS-30ML', price: 21.99, category: 'Health & Beauty' },
  { name: 'Electric Toothbrush', sku: 'ETB-PRO2', price: 79.99, category: 'Health & Beauty' },
  { name: 'Sunscreen SPF 50', sku: 'SUN-50-100ML', price: 15.99, category: 'Health & Beauty' },
  // Toys & Games
  { name: 'Wooden Block Set (100 pcs)', sku: 'WBS-100', price: 30.0, category: 'Toys & Games' },
  { name: 'Jigsaw Puzzle (1000 pcs)', sku: 'JP-1000-LAND', price: 20.0, category: 'Toys & Games' },
  { name: 'Board Game - Settlers of Catan', sku: 'BG-SOC', price: 49.0, category: 'Toys & Games' },
  // Groceries
  { name: 'Organic Arabica Coffee Beans (1kg)', sku: 'OACB-1KG', price: 25.0, category: 'Groceries' },
  { name: 'Extra Virgin Olive Oil (500ml)', sku: 'EVOO-500', price: 12.99, category: 'Groceries' },
  // Automotive
  { name: 'Tire Pressure Gauge', sku: 'TPG-05', price: 9.99, category: 'Automotive' },
  { name: 'Car Wash Kit', sku: 'CWK-DLX', price: 29.99, category: 'Automotive' },
  // Sports & Outdoors
  { name: 'Yoga Mat', sku: 'YM-PURPLE', price: 25.0, category: 'Sports & Outdoors' },
  { name: 'Camping Tent (2-Person)', sku: 'CT-2P', price: 89.99, category: 'Sports & Outdoors' },
  { name: 'Insulated Cooler Bag', sku: 'ICB-24L', price: 34.5, category: 'Sports & Outdoors' },
  { name: 'Adjustable Dumbbells Set', sku: 'ADS-552', price: 399.0, category: 'Sports & Outdoors' },
];

export default function ProductsPage() {
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isFixing, setIsFixing] = useState(false);

  const userWarehousesQuery = useMemoFirebase(
    () =>
      authUser
        ? query(
            collection(firestore, 'warehouses'),
            where(`members.${authUser.uid}`, 'in', ['admin', 'staff'])
          )
        : null,
    [authUser, firestore]
  );
  const { data: userWarehouses, isLoading: isLoadingWarehouses } = useCollection<Warehouse>(userWarehousesQuery);

  const productsQuery = useMemoFirebase(
    () =>
      selectedWarehouseId
        ? collection(firestore, 'warehouses', selectedWarehouseId, 'products')
        : null,
    [selectedWarehouseId, firestore]
  );
  const { data: products, isLoading: isLoadingProducts } = useCollection<Product>(productsQuery);

  useEffect(() => {
    if (!selectedWarehouseId && userWarehouses && userWarehouses.length > 0) {
      setSelectedWarehouseId(userWarehouses[0].id);
    }
  }, [userWarehouses, selectedWarehouseId]);

  const form = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: { name: '', sku: '', price: 0, category: '' },
  });

  const openForm = (product: Product | null = null) => {
    setEditingProduct(product);
    if (product) {
      form.reset(product);
    } else {
      form.reset({ name: '', sku: '', price: 0, category: '' });
    }
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: z.infer<typeof productFormSchema>) => {
    if (!selectedWarehouseId) return;

    try {
      if (editingProduct) {
        // Update existing product
        await updateDocumentNonBlocking(
          doc(firestore, 'warehouses', selectedWarehouseId, 'products', editingProduct.id),
          values
        );
        toast({ title: 'Product Updated', description: `${values.name} has been updated.` });
      } else {
        // Create new product and its inventory record atomically
        const batch = writeBatch(firestore);
        
        const productsCollectionRef = collection(firestore, 'warehouses', selectedWarehouseId, 'products');
        const newProductRef = doc(productsCollectionRef);

        batch.set(newProductRef, {
          ...values,
          warehouseId: selectedWarehouseId,
          createdAt: serverTimestamp(),
        });

        const inventoryCollectionRef = collection(firestore, 'warehouses', selectedWarehouseId, 'inventory');
        const newInventoryRef = doc(inventoryCollectionRef); // Create a new doc with a random ID
        batch.set(newInventoryRef, {
            productId: newProductRef.id,
            warehouseId: selectedWarehouseId,
            quantity: 100, // Default starting quantity
            lastUpdated: serverTimestamp(),
        });

        await batch.commit();
        
        toast({ title: 'Product Added', description: `${values.name} has been added with an initial stock of 100.` });
      }
      setFormOpen(false);
    } catch (error) {
      console.error('Error saving product:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save product.',
      });
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!selectedWarehouseId) return;
    try {
      const batch = writeBatch(firestore);

      // 1. Delete the product document
      const productRef = doc(firestore, 'warehouses', selectedWarehouseId, 'products', productId);
      batch.delete(productRef);
      
      // 2. Find and delete the corresponding inventory document
      const inventoryQuery = query(
        collection(firestore, 'warehouses', selectedWarehouseId, 'inventory'),
        where('productId', '==', productId)
      );
      const inventorySnapshot = await getDocs(inventoryQuery);
      if (!inventorySnapshot.empty) {
        inventorySnapshot.docs.forEach(inventoryDoc => {
          batch.delete(inventoryDoc.ref);
        });
      }

      await batch.commit();

      toast({ title: 'Product Deleted', description: 'The product and its inventory record have been deleted.' });
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete product.',
      });
    }
  };

  const handleSeedProducts = async () => {
    if (!selectedWarehouseId || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please select a warehouse first.',
      });
      return;
    }

    setIsSeeding(true);

    try {
      const batch = writeBatch(firestore);
      const productsCollectionRef = collection(firestore, 'warehouses', selectedWarehouseId, 'products');
      const inventoryCollectionRef = collection(firestore, 'warehouses', selectedWarehouseId, 'inventory');


      sampleProducts.forEach(product => {
        const newProductRef = doc(productsCollectionRef);
        batch.set(newProductRef, {
          ...product,
          warehouseId: selectedWarehouseId,
          createdAt: serverTimestamp(),
        });

        // Also create an inventory document for the new product
        const newInventoryRef = doc(inventoryCollectionRef);
        batch.set(newInventoryRef, {
            productId: newProductRef.id,
            warehouseId: selectedWarehouseId,
            quantity: Math.floor(Math.random() * 200) + 50, // Random stock between 50 and 250
            lastUpdated: serverTimestamp(),
        });

      });

      await batch.commit();

      toast({
        title: 'Success!',
        description: `${sampleProducts.length} sample products have been added with initial inventory.`,
      });
    } catch (error) {
      console.error('Error seeding products:', error);
      toast({
        variant: 'destructive',
        title: 'Error Seeding Products',
        description: 'Could not add sample products. Check console for details.',
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleFixInventory = async () => {
    if (!selectedWarehouseId || !firestore || !products) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please select a warehouse with products first.',
      });
      return;
    }

    setIsFixing(true);

    try {
      const inventoryQueryRef = collection(firestore, 'warehouses', selectedWarehouseId, 'inventory');
      const inventorySnapshot = await getDocs(inventoryQueryRef);
      const inventoryProductIds = new Set(inventorySnapshot.docs.map(doc => doc.data().productId));
      
      const batch = writeBatch(firestore);
      const inventoryCollectionRef = collection(firestore, 'warehouses', selectedWarehouseId, 'inventory');
      let fixedCount = 0;

      products.forEach(product => {
        if (!inventoryProductIds.has(product.id)) {
          const newInventoryRef = doc(inventoryCollectionRef);
          batch.set(newInventoryRef, {
              productId: product.id,
              warehouseId: selectedWarehouseId,
              quantity: 100, // Default starting quantity
              lastUpdated: serverTimestamp(),
          });
          fixedCount++;
        }
      });

      if (fixedCount > 0) {
        await batch.commit();
        toast({
            title: 'Inventory Fixed!',
            description: `${fixedCount} missing inventory records have been created with a default stock of 100.`,
        });
      } else {
        toast({
            title: 'All Good!',
            description: 'No missing inventory records were found.',
        });
      }

    } catch (error) {
      console.error('Error fixing inventory:', error);
      toast({
          variant: 'destructive',
          title: 'Error Fixing Inventory',
          description: 'Could not fix inventory records. Check console for details.',
      });
    } finally {
      setIsFixing(false);
    }
  };
  
  const isLoading = isLoadingWarehouses || (selectedWarehouseId && isLoadingProducts);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Products</CardTitle>
              <CardDescription>Add, edit, and manage your products.</CardDescription>
            </div>
            <div className="flex items-center gap-4">
              {isLoadingWarehouses ? <Skeleton className="h-10 w-48"/> : (userWarehouses && userWarehouses.length > 0 &&
                <Select value={selectedWarehouseId ?? ''} onValueChange={setSelectedWarehouseId}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    {userWarehouses.map(wh => (
                      <SelectItem key={wh.id} value={wh.id}>{wh.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button onClick={handleFixInventory} variant="outline" disabled={!selectedWarehouseId || isFixing}>
                {isFixing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2" />}
                Fix Inventory
              </Button>
              <Button onClick={() => openForm()} disabled={!selectedWarehouseId}>
                <PlusCircle className="mr-2" /> Add Product
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : products && products.length > 0 ? (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell>${product.price.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openForm(product)}>
                        <Edit className="h-4 w-4" />
                      </Button>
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
                              This will permanently delete the product and its inventory record.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteProduct(product.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    {!selectedWarehouseId ? (
                      'Please select a warehouse.'
                    ) : (
                      <div className="flex flex-col items-center gap-4">
                        <span>No products found in this warehouse.</span>
                        <Button onClick={handleSeedProducts} disabled={isSeeding}>
                          {isSeeding ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <PlusCircle className="mr-2" />
                          )}
                          Seed Sample Products
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Product Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Name</FormLabel>
                    <FormControl><Input placeholder="e.g., Wireless Mouse" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl><Input placeholder="e.g., WM-102-B" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <FormControl><Input placeholder="e.g., Electronics" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 animate-spin" />}
                  Save Product
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
