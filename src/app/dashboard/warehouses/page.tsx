'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  useFirestore,
  useUser,
  useCollection,
  useDoc,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase';
import {
  collection,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import type { Warehouse, User as UserType, UserRole } from '@/lib/types';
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
  DialogDescription,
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
import { Loader2, PlusCircle, Edit, Trash2, Users, Eye } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

const warehouseFormSchema = z.object({
  name: z.string().min(3, { message: 'Warehouse name must be at least 3 characters.' }),
  location: z.string().min(3, { message: 'Location must be at least 3 characters.' }),
});

export default function WarehousesPage() {
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => authUser ? doc(firestore, 'users', authUser.uid) : null, [authUser, firestore]);
  const { data: userProfile, isLoading: isUserLoading } = useDoc<UserType>(userDocRef);

  const warehousesQuery = useMemoFirebase(() => collection(firestore, 'warehouses'), [firestore]);
  const { data: warehouses, isLoading: isLoadingWarehouses } = useCollection<Warehouse>(warehousesQuery);
  
  const usersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: allUsers, isLoading: isLoadingUsers } = useCollection<UserType>(usersQuery);

  const userMap = useMemo(() => {
    if (!allUsers) return new Map<string, string>();
    return new Map(allUsers.map(user => [user.id, user.name || user.email]));
  }, [allUsers]);

  const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [isMembersDialogOpen, setMembersDialogOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('staff');

  const form = useForm<z.infer<typeof warehouseFormSchema>>({
    resolver: zodResolver(warehouseFormSchema),
  });

  const handleCreateWarehouse = async (values: z.infer<typeof warehouseFormSchema>) => {
    if (!authUser) return;

    const newWarehouse = {
      ...values,
      createdBy: authUser.uid,
      createdAt: serverTimestamp(),
      members: {
        [authUser.uid]: 'admin',
      },
    };

    try {
      await addDocumentNonBlocking(collection(firestore, 'warehouses'), newWarehouse);
      toast({ title: 'Warehouse Created', description: `${values.name} has been created.` });
      setCreateDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error creating warehouse:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create warehouse.',
      });
    }
  };

  const handleUpdateWarehouse = async (values: z.infer<typeof warehouseFormSchema>) => {
    if (!selectedWarehouse) return;

    try {
      await updateDocumentNonBlocking(doc(firestore, 'warehouses', selectedWarehouse.id), values);
      toast({ title: 'Warehouse Updated', description: `${values.name} has been updated.` });
      setEditDialogOpen(false);
    } catch (error) {
      console.error('Error updating warehouse:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not update warehouse.',
      });
    }
  };

  const handleDeleteWarehouse = async (warehouseId: string) => {
    try {
      // In a real app, deleting subcollections should be handled by a Cloud Function for safety and completeness.
      // Here, we just delete the warehouse doc for simplicity.
      await deleteDocumentNonBlocking(doc(firestore, 'warehouses', warehouseId));
      toast({ title: 'Warehouse Deleted', description: 'The warehouse has been deleted. Associated data may remain.' });
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete warehouse.',
      });
    }
  };
  
  const handleAddMember = async () => {
    if (!selectedWarehouse || !selectedMemberId || !isWarehouseAdmin(selectedWarehouse)) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please select a user and have admin rights.' });
        return;
    }

    const newMembers = {
        ...selectedWarehouse.members,
        [selectedMemberId]: selectedRole,
    };

    try {
        await updateDocumentNonBlocking(doc(firestore, 'warehouses', selectedWarehouse.id), { members: newMembers });
        toast({ title: 'Member Added', description: 'The user has been added to the warehouse.' });
        setSelectedMemberId(''); // Reset selection
    } catch (error) {
        console.error('Error adding member:', error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not add member.' });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!selectedWarehouse || !authUser) return;
    
    // Prevent removing yourself if you are the only admin
    const admins = Object.entries(selectedWarehouse.members).filter(([, role]) => role === 'admin');
    if (admins.length === 1 && admins[0][0] === memberId && memberId === authUser.uid) {
        toast({ variant: "destructive", title: "Action Forbidden", description: "Cannot remove the last admin from a warehouse." });
        return;
    }

    const newMembers = { ...selectedWarehouse.members };
    delete newMembers[memberId];

    try {
        await updateDocumentNonBlocking(doc(firestore, 'warehouses', selectedWarehouse.id), { members: newMembers });
        toast({ title: 'Member Removed' });
    } catch (error) {
         console.error('Error removing member:', error);
        toast({ variant: 'destructive', title: 'Error removing member' });
    }
  };

  const usersToAdd = useMemo(() => {
    if (!allUsers || !selectedWarehouse) return [];
    return allUsers.filter(user => !selectedWarehouse.members.hasOwnProperty(user.id));
  }, [allUsers, selectedWarehouse]);

  const openEditDialog = (warehouse: Warehouse) => {
    setSelectedWarehouse(warehouse);
    form.reset({ name: warehouse.name, location: warehouse.location });
    setEditDialogOpen(true);
  };

  const openMembersDialog = (warehouse: Warehouse) => {
    setSelectedWarehouse(warehouse);
    setMembersDialogOpen(true);
  };
  
  const isWarehouseAdmin = (warehouse: Warehouse) => {
    if (!authUser || !warehouse?.members) return false;
    return userProfile?.role === 'admin' || warehouse.members[authUser.uid] === 'admin';
  }

  const isLoading = isUserLoading || isLoadingWarehouses || isLoadingUsers;

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Warehouses</CardTitle>
            <CardDescription>Manage your warehouse locations.</CardDescription>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2" />
                Create Warehouse
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create a new warehouse</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleCreateWarehouse)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Warehouse Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Main Depot" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., New York, NY" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting && <Loader2 className="mr-2 animate-spin" />}
                      Create
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Members</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : warehouses && warehouses.length > 0 ? (
              warehouses.map((warehouse) => (
                <TableRow key={warehouse.id}>
                  <TableCell className="font-medium">{warehouse.name}</TableCell>
                  <TableCell>{warehouse.location}</TableCell>
                  <TableCell>{Object.keys(warehouse.members || {}).length}</TableCell>
                  <TableCell className="text-right">
                      <Button asChild variant="ghost" size="icon" title="View Details">
                        <Link href={`/dashboard/warehouses/${warehouse.id}`}>
                            <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      {isWarehouseAdmin(warehouse) && (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openMembersDialog(warehouse)} title="Manage Members">
                            <Users className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(warehouse)} title="Edit Warehouse">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {userProfile?.role === 'admin' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" title="Delete Warehouse">
                              <Trash2 className="text-destructive h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the warehouse. Deleting associated products and orders must be handled separately.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteWarehouse(warehouse.id)}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No warehouses found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
       {/* Edit Dialog */}
       <Dialog open={isEditDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Warehouse</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleUpdateWarehouse)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Warehouse Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting && <Loader2 className="mr-2 animate-spin" />}
                      Save Changes
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
        </Dialog>

        {/* Members Dialog */}
        <Dialog open={isMembersDialogOpen} onOpenChange={setMembersDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Manage Members for {selectedWarehouse?.name}</DialogTitle>
                    <DialogDescription>
                        Add or remove members from this warehouse. Only warehouse admins can manage members.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">Current Members</h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                          {selectedWarehouse && Object.entries(selectedWarehouse.members).map(([uid, role]) => (
                              <div key={uid} className="flex items-center justify-between text-sm p-2 rounded-md bg-muted">
                                  <span>{userMap.get(uid) || `${uid.slice(0, 15)}...`}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-muted-foreground capitalize">{role}</span>
                                    {selectedWarehouse && isWarehouseAdmin(selectedWarehouse) && authUser?.uid !== uid && (
                                       <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveMember(uid)}>
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                       </Button>
                                    )}
                                  </div>
                              </div>
                          ))}
                      </div>
                    </div>
                    {selectedWarehouse && isWarehouseAdmin(selectedWarehouse) && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 pt-4 border-t">Add New Member</h4>
                        <div className="flex items-center gap-2">
                          <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Select user to add" />
                            </SelectTrigger>
                            <SelectContent>
                              {usersToAdd.length > 0 ? usersToAdd.map(user => (
                                <SelectItem key={user.id} value={user.id}>{user.name || user.email}</SelectItem>
                              )) : <SelectItem value="none" disabled>No users to add</SelectItem>}
                            </SelectContent>
                          </Select>
                          <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                            <SelectTrigger className="w-[120px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="staff">Staff</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button onClick={handleAddMember} disabled={!selectedMemberId}>Add</Button>
                        </div>
                      </div>
                    )}
                </div>
                 <DialogFooter>
                     <Button type="button" variant="secondary" onClick={() => setMembersDialogOpen(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </Card>
  );
}
