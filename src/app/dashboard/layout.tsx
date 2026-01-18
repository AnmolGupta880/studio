'use client';

import type { PropsWithChildren } from 'react';
import { useRouter } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarInset,
} from '@/components/ui/sidebar';
import { DashboardNav } from '@/components/dashboard-nav';
import { Box } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function AuthGuard({ children }: PropsWithChildren) {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex flex-col h-screen">
        <header className="flex items-center justify-between p-4 border-b md:p-6">
          <div className="flex items-center gap-2">
            <Skeleton className="w-8 h-8 md:hidden" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="w-9 h-9 rounded-full" />
        </header>
        <div className="flex flex-1">
          <div className="hidden md:flex flex-col p-2 gap-2 border-r w-64">
            <Skeleton className="h-12" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
          <main className="p-4 md:p-6 flex-1">
            <Skeleton className="w-full h-64" />
          </main>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function DashboardLayout({ children }: PropsWithChildren) {
  return (
    <SidebarProvider>
      <AuthGuard>
        <Sidebar>
          <SidebarHeader className="p-4 border-b border-sidebar-border">
            <div className="flex items-center gap-2">
              <Box className="w-7 h-7 text-primary-foreground" />
              <h1 className="text-xl font-bold font-headline text-primary-foreground">
                WOMS
              </h1>
            </div>
          </SidebarHeader>
          <SidebarContent className="p-2">
            <DashboardNav />
          </SidebarContent>
        </Sidebar>
        <SidebarInset>
          <DashboardHeader />
          <main className="p-4 md:p-6">{children}</main>
        </SidebarInset>
      </AuthGuard>
    </SidebarProvider>
  );
}
