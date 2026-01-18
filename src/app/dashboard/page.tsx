'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useUser } from '@/firebase';

export default function DashboardPage() {
  const { user } = useUser();

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to your Dashboard</CardTitle>
          <CardDescription>
            {user ? `Hello, ${user.displayName || user.email}!` : 'Loading user information...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>This is your central hub for managing warehouses, products, and orders.</p>
          <p className="mt-4">
            Use the navigation on the left to get started.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
