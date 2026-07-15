'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import AppSidebar from './app-sidebar';
import AppNavbar from './app-navbar';

interface AppShellProps {
  readonly children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = React.useState<boolean>(false);

  const toggleSidebar = (): void => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  };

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

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        >
          <div
            className="h-full w-64 bg-sidebar border-r border-border animate-in slide-in-from-left duration-200 ease-out lg:flex"
            onClick={(e) => e.stopPropagation()}
          >
            <AppSidebar toggleSidebar={toggleSidebar} isCollapsed={false} />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <AppNavbar isCollapsed={isCollapsed} onToggleMenu={toggleSidebar} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden page-container page-section no-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}
