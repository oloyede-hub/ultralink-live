import * as React from 'react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface SidebarItemProps {
  readonly label: string;
  readonly href: string;
  readonly icon: React.ReactNode;
  readonly active?: boolean;
  readonly isCollapsed?: boolean;
}

export function SidebarItem({
  label,
  icon,
  href,
  active = false,
  isCollapsed = false,
}: SidebarItemProps): React.JSX.Element {
  return (
    <Link
      href={href}
      title={isCollapsed ? label : undefined}
      className={cn(
        'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
        isCollapsed ? 'w-11 justify-center p-0 mx-auto' : 'w-full',
        active
          ? 'bg-[oklch(0.95_0.02_145)] text-[oklch(0.45_0.15_145)] dark:bg-primary/10 dark:text-primary'
          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
      )}
    >
      <span className="flex size-5 items-center justify-center shrink-0">{icon}</span>
      {!isCollapsed && <span className="transition-opacity duration-200">{label}</span>}
    </Link>
  );
}
