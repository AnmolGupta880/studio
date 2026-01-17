'use client';

import { usePathname } from 'next/navigation';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserNav } from '@/components/user-nav';

const getTitleFromPathname = (pathname: string) => {
  if (pathname === '/dashboard') return 'Dashboard';
  const segment = pathname.split('/').pop();
  return segment
    ? segment.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
    : 'Dashboard';
};

export function DashboardHeader() {
  const pathname = usePathname();
  const title = getTitleFromPathname(pathname);

  return (
    <header className="flex items-center justify-between p-4 bg-background/80 backdrop-blur-sm sticky top-0 z-10 border-b md:p-6">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="md:hidden" />
        <h2 className="text-lg font-semibold md:text-xl font-headline">
          {title}
        </h2>
      </div>
      <UserNav />
    </header>
  );
}
