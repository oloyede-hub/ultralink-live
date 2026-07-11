import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors select-none',
  {
    variants: {
      variant: {
        primary: 'border-transparent bg-primary text-primary-foreground',

        secondary: 'border-transparent bg-secondary text-secondary-foreground',

        success: 'border-transparent bg-success text-success-foreground',

        warning: 'border-transparent bg-warning text-warning-foreground',

        destructive: 'border-transparent bg-destructive text-destructive-foreground',

        outline: 'border-border bg-background text-foreground',

        ghost: 'border-transparent bg-muted text-muted-foreground',
      },

      size: {
        sm: 'h-5 px-2 text-[10px]',
        md: 'h-6 px-2.5 text-xs',
        lg: 'h-7 px-3 text-sm',
      },
    },

    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({ className, variant, size, asChild = false, ...props }: BadgeProps) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      className={cn(
        badgeVariants({
          variant,
          size,
        }),
        className,
      )}
      {...props}
    />
  );
}

Badge.displayName = 'Badge';

export { Badge, badgeVariants };
