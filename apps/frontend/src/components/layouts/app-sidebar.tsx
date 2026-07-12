// src/components/navigation/app-sidebar.tsx
'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { SidebarGroup } from './sidebar-group';
import { SidebarItem } from './sidebar-item';
import { AppLogo } from './app-logo';
import { navigation } from '@/constants/navigation';
import { usePathname } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AppSidebarProps {
  readonly isCollapsed: boolean;
  readonly toggleSidebar: () => void;
}

export default function AppSidebar({
  isCollapsed,
  toggleSidebar,
}: AppSidebarProps): React.JSX.Element {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col justify-between p-4 select-none">
      <div className="space-y-6">
        <div className={cn('px-2 py-1 flex items-center', isCollapsed ? 'justify-center' : '')}>
          <AppLogo collapsed={isCollapsed} />
        </div>

        <div className="relative px-2">
          {isCollapsed ? (
            <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground mx-auto">
              <Search className="size-4" />
            </div>
          ) : (
            <>
              <Search className="absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search"
                className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-hidden focus:border-primary/50"
              />
            </>
          )}
        </div>

        <nav className="space-y-4 px-2" aria-label="Main Platform Navigation Layout">
          {navigation.map((group) => (
            <SidebarGroup key={group.title} title={group.title} isCollapsed={isCollapsed}>
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarItem
                    key={item.href}
                    label={item.label}
                    href={item.href}
                    icon={<item.icon className="size-5" />}
                    active={isActive}
                    isCollapsed={isCollapsed}
                  />
                );
              })}
            </SidebarGroup>
          ))}
        </nav>
      </div>

      {/* Isolated Bottom User Session Deck */}
      <div className="border-t border-border pt-4 px-2">
        <div
          className={cn(
            'flex items-center border border-border bg-card shadow-xs transition-all duration-200',
            isCollapsed ? 'flex-col gap-3 p-2 rounded-xl' : 'justify-between p-3 rounded-xl',
          )}
        >
          <div
            className={cn('flex items-center gap-3', isCollapsed ? 'flex-col justify-center' : '')}
          >
            <Avatar className="size-9 rounded-full">
              <AvatarImage src="/avatars/alexandro.png" alt="Alexandro Rhye" />
              <AvatarFallback className="font-semibold text-xs">AR</AvatarFallback>
            </Avatar>

            {!isCollapsed && (
              <div className="leading-tight">
                <p className="text-sm font-medium text-foreground">Alexandro Rhye</p>
                <p className="text-xs text-muted-foreground truncate max-w-27.5">
                  alexandro@email.com
                </p>
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            onClick={toggleSidebar}
            size="sm"
            className="size-8 rounded-lg p-0"
            aria-label="Logout current profile user session"
            leftIcon={
              isCollapsed ? (
                <ChevronRight className="size-4 text-muted-foreground hover:text-destructive transition-colors" />
              ) : (
                <ChevronLeft className="size-4 text-muted-foreground hover:text-destructive transition-colors" />
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
