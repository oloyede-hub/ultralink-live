// src/components/navigation/app-sidebar.tsx
'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { SidebarGroup } from './sidebar-group';
import { SidebarItem } from './sidebar-item';
import { WorkspaceSwitcher } from './app-logo';
import { useWorkspaceNavigation } from '@/features/workspace/hooks/use-workspace-navigation';
import { usePathname, useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useGetAllWorkspaces } from '@/features/workspace/hooks/use-getWorkspace';
import { useState } from 'react';
import { useAuthStore } from '@/features/auth/store/auth.store';
import Image from 'next/image';

interface AppSidebarProps {
  readonly isCollapsed: boolean;
  readonly toggleSidebar: () => void;
  readonly onNavigate?: () => void;
}

export default function AppSidebar({
  isCollapsed,
  toggleSidebar,
  onNavigate,
}: AppSidebarProps): React.JSX.Element {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const platform = user?.role === 'SUPER_ADMIN';
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('');
  const navigation = useWorkspaceNavigation();

  const { data: fetchedWorkspaces } = useGetAllWorkspaces(!platform);

  const workspaces = useAuthStore((state) => state.workspaces);
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace);
  const setWorkspaces = useAuthStore((state) => state.setWorkspaces);
  const setCurrentWorkspace = useAuthStore((state) => state.setCurrentWorkspace);

  React.useEffect(() => {
    if (fetchedWorkspaces) {
      setWorkspaces(fetchedWorkspaces);
    }
  }, [fetchedWorkspaces, setWorkspaces]);

  const [isOpenWorkspace, setIsOpenWorkspace] = useState<boolean>(false);

  async function handleWorkspaceChange(workspaceId: string) {
    const selected = workspaces?.find((item) => item.workspace.id === workspaceId);

    if (!selected) return;

    setCurrentWorkspace(selected.workspace, selected.member);
  }

  return (
    // Changed main wrapper to h-full flex flex-col to bound the layout boundaries
    <div className="flex h-full flex-col justify-between p-4 select-none">
      {/* 
        Top Section Wrapper:
        - Added 'flex flex-col flex-1 min-h-0' so it stretches and contains child heights
      */}
      <div className="flex flex-col flex-1 min-h-0 space-y-6 mb-4">
        <div
          className={cn(
            'px-2 py-1 flex flex-col items-center',
            isCollapsed ? 'justify-center' : '',
          )}
        >
          <div className="flex  my-1 gap-1 items-center justify-center w-full">
            <Image
              src={'/core/screen.png'}
              alt={'logo'}
              width={56}
              height={56}
              className="shrink-0 rounded-md my-1"
            />
            <div>
              <p className="text-lg font-bold">{!isCollapsed && 'UltraLink Live'}</p>
              {!isCollapsed && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {platform ? 'Platform administration' : 'Healthcare Intelligence'}
                </p>
              )}
            </div>
          </div>
          {!platform && (
            <WorkspaceSwitcher
              workspaces={workspaces || []}
              activeWorkspaceId={currentWorkspace?.id ?? ''}
              onWorkspaceChange={handleWorkspaceChange}
              isOpen={isOpenWorkspace}
              setIsOpen={setIsOpenWorkspace}
              collapsed={isCollapsed}
            />
          )}
        </div>

        {/* {!isCollapsed && !platform && (
          <div className="relative px-2 shrink-0">
            <>
              <Search className="absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search"
                className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-hidden focus:border-primary/50"
              />
            </>
          </div>
        )} */}

        {/* 
          Navigation Menu:
          - Added 'flex-1 min-h-0' to cleanly lock the scroll boundaries to this element only
        */}
        <nav
          className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-4 px-2"
          aria-label="Main Platform Navigation Layout"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) onNavigate?.();
          }}
        >
          {navigation.map((group) => (
            <SidebarGroup key={group.title} title={group.title} isCollapsed={isCollapsed}>
              {group.items.map((item) => {
                const isActive =
                  (item.href.startsWith('/admin/users')
                    ? pathname === '/admin/users' &&
                      (searchParams.get('role') || '') === (item.href.split('role=')[1] || '')
                    : pathname === item.href) ||
                  (item.href === '/admin/workspaces' &&
                    pathname.startsWith('/admin/workspaces/')) ||
                  (item.href === '/dashboard/live-collaboration' &&
                    [
                      '/dashboard/live-collaboration/',
                      '/dashboard/live-sessions/',
                      '/dashboard/live-requests',
                    ].some((path) => pathname.startsWith(path))) ||
                  (item.href === '/dashboard/cases' && pathname.startsWith('/dashboard/cases/')) ||
                  (item.href === '/dashboard/create-case' &&
                    pathname.startsWith('/dashboard/create-case/'));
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

      {/* Isolated Bottom User Session Deck - remains perfectly anchored */}
      <div className="border-t border-border pt-4 px-2 shrink-0">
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
              {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={name} />}
              <AvatarFallback className="font-semibold text-xs">{initials}</AvatarFallback>
            </Avatar>

            {!isCollapsed && (
              <div className="leading-tight">
                <p className="text-sm font-medium text-foreground">{name || 'Your account'}</p>
                <p className="text-xs text-muted-foreground truncate max-w-27.5">{user?.email}</p>
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            onClick={toggleSidebar}
            size="sm"
            className="size-8 rounded-lg p-0"
            aria-label="Toggle sidebar width"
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
