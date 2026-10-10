'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';
import type { PlatformNode as PlatformNodeType } from './platform.types';

interface PlatformNodeProps {
  readonly node: PlatformNodeType;
  readonly active?: boolean;
}

const accentClasses = {
  primary: {
    ring: 'ring-primary/20',
    icon: 'bg-primary/10 text-primary',
    glow: 'group-hover:shadow-primary/20',
    dot: 'bg-primary',
  },
  success: {
    ring: 'ring-success/20',
    icon: 'bg-success/10 text-success',
    glow: 'group-hover:shadow-success/20',
    dot: 'bg-success',
  },
  warning: {
    ring: 'ring-warning/20',
    icon: 'bg-warning/10 text-warning',
    glow: 'group-hover:shadow-warning/20',
    dot: 'bg-warning',
  },
  info: {
    ring: 'ring-info/20',
    icon: 'bg-info/10 text-info',
    glow: 'group-hover:shadow-info/20',
    dot: 'bg-info',
  },
};

export function PlatformNode({ node, active = false }: PlatformNodeProps): React.JSX.Element {
  const Icon = node.icon;

  const accent = accentClasses[node.accent];

  return (
    <motion.article
      whileHover={{
        y: -6,
        scale: 1.02,
      }}
      transition={{
        duration: 0.25,
      }}
      className={cn(
        'group relative overflow-hidden rounded-3xl',
        'border border-border/60',
        'bg-card/90 backdrop-blur-xl',
        'p-6',
        'shadow-sm',
        'transition-all duration-300',
        'hover:border-primary/30',
        'hover:shadow-2xl',
        accent.glow,
        active && 'ring-2',
        active && accent.ring,
      )}
    >
      {/* background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,.08),transparent_65%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative flex items-start justify-between">
        <div className={cn('flex h-14 w-14 items-center justify-center rounded-2xl', accent.icon)}>
          <Icon className="size-7" />
        </div>

        <ArrowUpRight className="size-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
      </div>

      <div className="relative mt-8">
        <h3 className="text-xl font-semibold tracking-tight">{node.title}</h3>

        <p className="mt-3 text-sm leading-7 text-muted-foreground">{node.description}</p>
      </div>

      <div className="relative mt-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn('h-2.5 w-2.5 rounded-full', accent.dot)} />

          <span className="text-xs font-medium text-muted-foreground">Connected</span>
        </div>

        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
          {node.connections.length} Links
        </span>
      </div>
    </motion.article>
  );
}
