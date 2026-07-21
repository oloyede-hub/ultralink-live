import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from './Container';

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  readonly children: React.ReactNode;

  readonly background?: 'transparent' | 'surface' | 'muted' | 'primary';

  readonly spacing?: 'sm' | 'md' | 'lg' | 'xl';

  readonly containerSize?: 'sm' | 'md' | 'lg' | 'xl';
}

const spacing = {
  sm: 'py-16',
  md: 'py-24',
  lg: 'py-32',
  xl: 'py-40',
};

const backgrounds = {
  transparent: 'bg-transparent',
  surface: 'bg-background',
  muted: 'bg-muted/40',
  primary: 'bg-primary text-primary-foreground',
};

export function Section({
  children,
  className,
  background = 'surface',
  spacing: space = 'lg',
  containerSize = 'xl',
  ...props
}: SectionProps): React.JSX.Element {
  return (
    <section className={cn(backgrounds[background], spacing[space], className)} {...props}>
      <Container size={containerSize}>{children}</Container>
    </section>
  );
}
