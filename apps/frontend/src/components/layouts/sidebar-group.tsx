import * as React from 'react';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';

interface SidebarGroupProps {
  readonly title: string;
  readonly children: React.ReactNode;
  readonly isCollapsed?: boolean;
}

export function SidebarGroup({
  title,
  children,
  isCollapsed = false,
}: SidebarGroupProps): React.JSX.Element {
  return (
    <section className="space-y-1.5">
      {!isCollapsed ? (
        <h3 className="px-3 text-[11px] font-medium tracking-wide text-muted-foreground/70 uppercase transition-opacity duration-200">
          {title}
        </h3>
      ) : (
        <Separator className="h-px bg-border/60 mx-2 my-3" aria-hidden="true" />
      )}
      <div className={cn('space-y-0.5', isCollapsed ? 'flex flex-col items-center' : '')}>
        {children}
      </div>
    </section>
  );
}
