import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const statusBadgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        primary: 'border-primary/20 bg-primary/10 text-primary',

        success: 'border-success/20 bg-success/10 text-success',

        warning: 'border-warning/20 bg-warning/10 text-warning',

        danger: 'border-destructive/20 bg-destructive/10 text-destructive',

        info: 'border-info/20 bg-info/10 text-info',

        neutral: 'border-border bg-muted text-muted-foreground',
      },

      size: {
        sm: 'h-5 px-2 text-[10px]',
        md: 'h-6 px-2.5 text-xs',
        lg: 'h-7 px-3 text-sm',
      },
    },

    defaultVariants: {
      variant: 'neutral',
      size: 'md',
    },
  },
);

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof statusBadgeVariants> {
  readonly dot?: boolean;
}

function StatusBadge({
  className,
  variant,
  size,
  dot = true,
  children,
  ...props
}: StatusBadgeProps): React.JSX.Element {
  return (
    <div
      data-slot="status-badge"
      className={cn(statusBadgeVariants({ variant, size }), className)}
      {...props}
    >
      {dot && (
        <span
          className={cn('size-2 rounded-full', {
            'bg-primary': variant === 'primary',
            'bg-success': variant === 'success',
            'bg-warning': variant === 'warning',
            'bg-destructive': variant === 'danger',
            'bg-info': variant === 'info',
            'bg-muted-foreground': variant === 'neutral',
          })}
        />
      )}

      <span>{children}</span>
    </div>
  );
}

StatusBadge.displayName = 'StatusBadge';

export { StatusBadge };
