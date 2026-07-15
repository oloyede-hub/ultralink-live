import * as React from 'react';
import { Loader2 } from 'lucide-react';

import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const spinnerVariants = cva('animate-spin text-primary', {
  variants: {
    size: {
      sm: 'size-4',
      md: 'size-6',
      lg: 'size-8',
      xl: 'size-10',
    },
  },

  defaultVariants: {
    size: 'md',
  },
});

export interface LoadingSpinnerProps
  extends React.HTMLAttributes<SVGSVGElement>, VariantProps<typeof spinnerVariants> {}

function LoadingSpinner({ size, className, ...props }: LoadingSpinnerProps): React.JSX.Element {
  return (
    <Loader2
      data-slot="loading-spinner"
      className={cn(spinnerVariants({ size }), className)}
      {...props}
    />
  );
}

LoadingSpinner.displayName = 'LoadingSpinner';

export { LoadingSpinner };
