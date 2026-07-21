import { Badge } from '@/components/ui/badge';
import * as React from 'react';

interface SectionHeaderProps {
  readonly badge?: string;

  readonly title: string;

  readonly description?: string;

  readonly align?: 'left' | 'center';
}

export function SectionHeader({
  badge,
  title,
  description,
  align = 'center',
}: SectionHeaderProps): React.JSX.Element {
  return (
    <div className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : 'text-left'}`}>
      {badge && (
        <Badge variant="secondary" className="mb-4">
          {badge}
        </Badge>
      )}

      <h2 className="text-balance text-4xl font-bold tracking-tight lg:text-5xl">{title}</h2>

      {description && <p className="mt-6 text-lg leading-8 text-muted-foreground">{description}</p>}
    </div>
  );
}
