'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronsUpDown, Plus, Check } from 'lucide-react';

import { cn } from '@/lib/utils';
import { APP_SHORT_NAME } from '@/constants/app';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { JoinWorkspaceDialog } from '../onboarding/cards/JoinWorkspaceCard';
import { WorkspaceWithMembership } from '@/features/workspace/types';
import { useAuthStore } from '@/features/auth/store/auth.store';

export interface Workspace {
  id: string;
  name: string;
  plan?: string;
  logo?: string;
  slug?: string;
  workspace?: Workspace;
}

interface WorkspaceSwitcherProps {
  workspaces: WorkspaceWithMembership[];
  activeWorkspaceId: string;
  onWorkspaceChange: (workspaceId: string) => void;
  isOpen?: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  collapsed?: boolean;
  className?: string;
}

export function WorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
  onWorkspaceChange,
  isOpen,
  setIsOpen,
  collapsed = false,
  className,
}: WorkspaceSwitcherProps) {
  const activeWorkspace = useAuthStore((state) => state.currentWorkspace);

  const handleOpenWorkspace = () => {
    setIsOpen(true);
  };

  if (!activeWorkspace) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left',
            'hover:bg-accent hover:text-accent-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            'transition-colors',
            collapsed && 'justify-center px-0',
            className,
          )}
        >
          <Image
            // TODO: Store real workspace images url in the cloud and retrive from there
            // src={activeWorkspace?.logoUrl ?? '/core/screen.png'}
            src={'/core/screen.png'}
            alt={activeWorkspace.slug || 'logo'}
            width={40}
            height={40}
            className="shrink-0 rounded-md"
            priority
          />

          {!collapsed && (
            <>
              <div className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-lg font-bold tracking-tight">
                  {activeWorkspace.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {/* {activeWorkspace.plan ?? 'Healthcare Intelligence'} */}
                  {'Healthcare Intelligence'}
                </span>
              </div>

              <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" side={collapsed ? 'right' : 'bottom'} className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Switch workspace
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {workspaces.map((workspace) => (
          <DropdownMenuItem
            key={workspace?.workspace?.id}
            onClick={() => onWorkspaceChange(workspace.workspace?.id)}
            className="gap-2"
          >
            <Image
              src={'/core/screen.png'}
              // src={workspace?.workspace?.logoUrl ?? '/core/screen.png'}
              alt={workspace?.workspace?.name || 'logo'}
              width={28}
              height={28}
              className="shrink-0 rounded-md"
            />

            <div className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-sm font-medium">{workspace?.workspace?.name}</span>
              {workspace?.workspace.slug && (
                <span className="truncate text-xs text-muted-foreground">
                  {workspace.workspace?.slug}
                </span>
              )}
            </div>

            {workspace?.workspace?.id === activeWorkspaceId && (
              <Check className="h-4 w-4 shrink-0" />
            )}
          </DropdownMenuItem>
        ))}
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleOpenWorkspace} className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="text-sm">join workspace</span>
          </DropdownMenuItem>
        </>
        {isOpen && <JoinWorkspaceDialog open={isOpen} onOpenChange={setIsOpen} />}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
