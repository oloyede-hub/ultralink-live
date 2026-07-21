import * as React from 'react';
import { cn } from '@/lib/utils';

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly children: React.ReactNode;
  readonly size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizes = {
  sm: 'max-w-4xl',
  md: 'max-w-5xl',
  lg: 'max-w-6xl',
  xl: 'max-w-7xl',
};

export function Container({
  children,
  size = 'xl',
  className,
  ...props
}: ContainerProps): React.JSX.Element {
  return (
    <div className={cn('mx-auto w-full px-6 lg:px-8', sizes[size], className)} {...props}>
      {children}
    </div>
  );
}
