'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Boxes,
  Package,
  Warehouse,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useUser, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { User } from '@/lib/types';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
  { href: '/dashboard/orders', label: 'Orders', icon: Package, adminOnly: false },
  { href: '/dashboard/products', label: 'Products', icon: Boxes, adminOnly: false },
  { href: '/dashboard/warehouses', label: 'Warehouses', icon: Warehouse, adminOnly: false },
  { href: '/dashboard/users', label: 'Users', icon: Users, adminOnly: true },
  {
    href: '/dashboard/anomaly-detection',
    label: 'Anomaly Detection',
    icon: ShieldAlert,
    adminOnly: false,
  },
];

export function DashboardNav() {
  const pathname = usePathname();
  const { user: authUser } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (authUser ? doc(firestore, 'users', authUser.uid) : null),
    [authUser, firestore]
  );
  const { data: userProfile } = useDoc<User>(userDocRef);

  return (
    <SidebarMenu>
      {navItems.map((item) => {
        if (item.adminOnly && userProfile?.role !== 'admin') {
          return null;
        }
        return (
          <SidebarMenuItem key={item.label}>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.href}
              className="w-full justify-start"
            >
              <Link href={item.href}>
                <item.icon className="mr-2" />
                {item.label}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}