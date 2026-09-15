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
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      title={isCollapsed ? label : undefined}
      className={cn(
        'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        isCollapsed ? 'w-11 justify-center p-0 mx-auto' : 'w-full',
        active
          ? 'bg-primary/10 text-primary dark:bg-sidebar-primary/15 dark:text-sidebar-primary'
          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
      )}
    >
      <span className="flex size-5 items-center justify-center shrink-0">{icon}</span>
      {!isCollapsed && <span className="transition-opacity duration-200">{label}</span>}
    </Link>
  );
}
