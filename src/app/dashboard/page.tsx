'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
import {
  collection,
  query,
  collectionGroup,
  getDocs,
  doc,
} from 'firebase/firestore';
import { useMemo, useState, useEffect } from 'react';
import type { Order, Warehouse, User as UserType } from '@/lib/types';
import { OrdersByStatusChart } from '@/components/orders-by-status-chart';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (authUser ? doc(firestore, 'users', authUser.uid) : null),
    [authUser, firestore]
  );
  const { data: userProfile, isLoading: isUserProfileLoading } =
    useDoc<UserType>(userDocRef);

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);

  useEffect(() => {
    if (!authUser || !firestore || isUserProfileLoading || !userProfile) {
      if (!isUserProfileLoading && !userProfile) {
        setIsLoadingOrders(false);
        setOrders([]);
      }
      return;
    }

    const fetchOrders = async () => {
      setIsLoadingOrders(true);
      try {
        if (userProfile.role === 'admin') {
          const ordersQuery = query(collectionGroup(firestore, 'orders'));
          const querySnapshot = await getDocs(ordersQuery);
          const allOrders = querySnapshot.docs.map(
            (doc) => ({ id: doc.id, ...doc.data() } as Order)
          );
          setOrders(allOrders);
        } else {
          const warehousesSnapshot = await getDocs(
            collection(firestore, 'warehouses')
          );
          const memberWarehouseIds: string[] = [];
          warehousesSnapshot.docs.forEach((doc) => {
            const wh = doc.data() as Warehouse;
            if (wh.members && wh.members[authUser.uid]) {
              memberWarehouseIds.push(doc.id);
            }
          });

          if (memberWarehouseIds.length === 0) {
            setOrders([]);
            setIsLoadingOrders(false);
            return;
          }

          const orderPromises = memberWarehouseIds.map((id) =>
            getDocs(collection(firestore, `warehouses/${id}/orders`))
          );
          const orderSnapshots = await Promise.all(orderPromises);

          const allOrders: Order[] = [];
          orderSnapshots.forEach((snapshot) => {
            snapshot.forEach((orderDoc) => {
              allOrders.push({ id: orderDoc.id, ...orderDoc.data() } as Order);
            });
          });
          setOrders(allOrders);
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
        setOrders([]);
      } finally {
        setIsLoadingOrders(false);
      }
    };

    fetchOrders();
  }, [authUser, firestore, userProfile, isUserProfileLoading]);

  const isLoading = isAuthUserLoading || isUserProfileLoading || isLoadingOrders;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to your Dashboard</CardTitle>
          <CardDescription>
            {authUser
              ? `Hello, ${authUser.displayName || authUser.email}!`
              : 'Loading user information...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>
            This is your central hub for managing warehouses, products, and
            orders.
          </p>
          <p className="mt-4">Use the navigation on the left to get started.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Orders by Status</CardTitle>
          <CardDescription>
            A summary of orders based on their current status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : orders && orders.length > 0 ? (
            <OrdersByStatusChart orders={orders} />
          ) : (
            <p className="text-center text-muted-foreground pt-10">No order data to display.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
