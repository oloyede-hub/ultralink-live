import * as React from 'react';

import { cn } from '@/lib/utils';

export interface SectionHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly title: string;
  readonly description?: string;
  readonly action?: React.ReactNode;
}

function SectionHeader({
  title,
  description,
  action,
  className,
  ...props
}: SectionHeaderProps): React.JSX.Element {
  return (
    <header
      data-slot="section-header"
      className={cn(
        'flex flex-col gap-4 md:flex-row md:items-center md:justify-between',
        className,
      )}
      {...props}
    >
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>

        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>

      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}

SectionHeader.displayName = 'SectionHeader';

export { SectionHeader };
