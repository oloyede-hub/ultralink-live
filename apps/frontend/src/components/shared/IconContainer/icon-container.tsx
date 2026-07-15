import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const iconContainerVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-lg border transition-colors duration-200',
  {
    variants: {
      variant: {
        primary: 'border-primary/15 bg-primary/10 text-primary',

        secondary: 'border-border bg-muted text-muted-foreground',

        success: 'border-success/20 bg-success/10 text-success',

        warning: 'border-warning/20 bg-warning/10 text-warning',

        danger: 'border-destructive/20 bg-destructive/10 text-destructive',

        medical: 'border-primary/20 bg-primary/5 text-primary',

        ghost: 'border-transparent bg-transparent text-muted-foreground',
      },

      size: {
        xs: 'size-6 [&>svg]:size-3',
        sm: 'size-8 [&>svg]:size-4',
        md: 'size-10 [&>svg]:size-5',
        lg: 'size-12 [&>svg]:size-6',
        xl: 'size-14 [&>svg]:size-7',
      },
    },

    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface IconContainerProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof iconContainerVariants> {}

function IconContainer({
  className,
  variant,
  size,
  children,
  ...props
}: IconContainerProps): React.JSX.Element {
  return (
    <div
      data-slot="icon-container"
      className={cn(iconContainerVariants({ variant, size }), className)}
      {...props}
    >
      {children}
    </div>
  );
}

IconContainer.displayName = 'IconContainer';

export { IconContainer };
