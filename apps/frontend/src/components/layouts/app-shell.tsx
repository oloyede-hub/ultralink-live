'use client';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';
import AppSidebar from './app-sidebar';
import AppNavbar from './app-navbar';

interface AppShellProps {
  readonly children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = React.useState<boolean>(false);

  const clinicalRoom = usePathname().startsWith('/dashboard/live-sessions/');

  const toggleSidebar = (): void => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  };

  if (clinicalRoom) return <main className="min-h-dvh bg-background">{children}</main>;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      <aside
        className={cn(
          'hidden h-full flex-col border-r border-border bg-sidebar transition-all duration-200 ease-out lg:flex',
          isCollapsed ? 'w-20' : 'w-64',
        )}
      >
        <AppSidebar toggleSidebar={toggleSidebar} isCollapsed={isCollapsed} />
      </aside>

      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0 pt-8 sm:max-w-72">
          <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
          <SheetDescription className="sr-only">Choose a workspace page.</SheetDescription>
          <AppSidebar
            toggleSidebar={toggleSidebar}
            isCollapsed={false}
            onNavigate={() => setIsMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 flex-col overflow-hidden">
        <AppNavbar
          isCollapsed={isCollapsed}
          onToggleMenu={toggleSidebar}
          isMobileOpen={isMobileOpen}
        />
        <main className="flex-1 overflow-y-auto overflow-x-hidden page-container page-section no-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}
