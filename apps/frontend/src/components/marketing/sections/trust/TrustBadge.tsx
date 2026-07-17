'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ScaleIn } from '../../motion';

interface TrustBadgeProps {
  readonly item: {
    icon: React.ElementType;
    title: string;
    description: string;
    accent: string;
  };
}

const accentMap = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-emerald-500/10 text-emerald-600',
  warning: 'bg-amber-500/10 text-amber-600',
  info: 'bg-cyan-500/10 text-cyan-600',
};

export function TrustBadge({ item }: TrustBadgeProps): React.JSX.Element {
  const Icon = item.icon;

  return (
    <ScaleIn delay={0.1}>
      <div
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-2xl',
          accentMap[item.accent as keyof typeof accentMap],
        )}
      >
        <Icon className="size-7" />
      </div>

      <h3 className="mt-6 text-lg font-semibold">{item.title}</h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">{item.description}</p>
    </ScaleIn>
  );
}
