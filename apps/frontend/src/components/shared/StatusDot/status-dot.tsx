import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const statusDotVariants = cva('rounded-full shrink-0', {
  variants: {
    variant: {
      success: 'bg-success',
      warning: 'bg-warning',
      danger: 'bg-destructive',
      info: 'bg-info',
      primary: 'bg-primary',
      neutral: 'bg-muted-foreground',
    },

    size: {
      xs: 'size-1.5',
      sm: 'size-2',
      md: 'size-2.5',
      lg: 'size-3',
      xl: 'size-4',
    },

    pulse: {
      true: 'animate-pulse',
      false: '',
    },
  },

  defaultVariants: {
    variant: 'neutral',
    size: 'md',
    pulse: false,
  },
});

export interface StatusDotProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof statusDotVariants> {}

function StatusDot({
  className,
  variant,
  size,
  pulse,
  ...props
}: StatusDotProps): React.JSX.Element {
  return (
    <span
      data-slot="status-dot"
      aria-hidden="true"
      className={cn(
        statusDotVariants({
          variant,
          size,
          pulse,
        }),
        className,
      )}
      {...props}
    />
  );
}

StatusDot.displayName = 'StatusDot';

export { StatusDot };
