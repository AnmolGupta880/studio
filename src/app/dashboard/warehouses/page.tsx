'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MoreHorizontal, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { warehouses as initialWarehouses } from '@/lib/data';
import type { Warehouse } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const warehouseFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  location: z.string().min(2, { message: 'Location is required.' }),
  capacity: z.coerce.number().min(1, { message: 'Capacity must be at least 1.' }),
});

export default function WarehousesPage() {
  const [warehouseList, setWarehouseList] = useState<Warehouse[]>(initialWarehouses);
  const [isAddEditDialogOpen, setIsAddEditDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof warehouseFormSchema>>({
    resolver: zodResolver(warehouseFormSchema),
  });

  function handleOpenEditDialog(warehouse: Warehouse) {
    setEditingWarehouse(warehouse);
    form.reset(warehouse);
    setIsAddEditDialogOpen(true);
  }

  function handleOpenAddDialog() {
    setEditingWarehouse(null);
    form.reset({
      name: '',
      location: '',
      capacity: 1000,
    });
    setIsAddEditDialogOpen(true);
  }

  function onSubmit(values: z.infer<typeof warehouseFormSchema>) {
    if (editingWarehouse) {
      // Edit warehouse
      const updatedWarehouseList = warehouseList.map((w) =>
        w.id === editingWarehouse.id ? { ...w, ...values } : w
      );
      setWarehouseList(updatedWarehouseList as Warehouse[]);
      toast({ title: 'Warehouse Updated', description: `${values.name} has been updated.` });
    } else {
      // Add new warehouse
      const newWarehouse: Warehouse = {
        ...values,
        id: `WH${String(warehouseList.length + 1).padStart(3, '0')}`,
        stockCount: 0,
      };
      setWarehouseList([newWarehouse, ...warehouseList]);
      toast({ title: 'Warehouse Added', description: `${values.name} has been added.` });
    }
    setIsAddEditDialogOpen(false);
    setEditingWarehouse(null);
  }

  function handleDeleteWarehouse(warehouseId: string) {
    setWarehouseList(warehouseList.filter((w) => w.id !== warehouseId));
    toast({
      variant: 'destructive',
      title: 'Warehouse Deleted',
      description: 'The warehouse has been successfully deleted.',
    });
  }

  return (
    <div className="grid gap-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold font-headline">Warehouses</h1>
          <p className="text-muted-foreground">
            Manage your warehouses and their inventory.
          </p>
        </div>
        <Dialog open={isAddEditDialogOpen} onOpenChange={setIsAddEditDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenAddDialog}>Create Warehouse</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="font-headline">
                {editingWarehouse ? 'Edit Warehouse' : 'Create Warehouse'}
              </DialogTitle>
              <DialogDescription>
                {editingWarehouse
                  ? "Update the details of your warehouse."
                  : "Fill out the form to create a new warehouse."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="location" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl><Input placeholder="City, State" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="capacity" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="secondary">Cancel</Button></DialogClose>
                  <Button type="submit">{editingWarehouse ? 'Save Changes' : 'Create'}</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {warehouseList.map((warehouse) => (
          <Card key={warehouse.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="font-headline">{warehouse.name}</CardTitle>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button aria-haspopup="true" size="icon" variant="ghost">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleOpenEditDialog(warehouse)}>
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                         <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                           Delete
                         </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the warehouse "{warehouse.name}".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteWarehouse(warehouse.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardDescription>{warehouse.location}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                <Package className="h-4 w-4" />
                <span>
                  {warehouse.stockCount} / {warehouse.capacity} items
                </span>
              </div>
              <Progress
                value={(warehouse.stockCount / warehouse.capacity) * 100}
              />
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full">
                <Link href={`/dashboard/products?warehouse=${warehouse.name}`}>
                  View Inventory
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
