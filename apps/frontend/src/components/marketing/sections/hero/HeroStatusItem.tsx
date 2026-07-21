'use client';

import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeroStatusItemProps {
  title: string;
  status: string;
  color: string;
}

export function HeroStatusItem({ title, status, color }: HeroStatusItemProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="
      group
      flex
      items-center
      gap-3
      rounded-full
      border
      border-border/60
      bg-background/70
      px-5
      py-3
      backdrop-blur-xl
      "
    >
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          repeat: Infinity,
          duration: 2,
        }}
        className={`
        h-2.5
        w-2.5
        rounded-full
        bg-emerald-500
        shadow-lg
        shadow-emerald-500/50
        `}
      />

      <div className="flex flex-col">
        <span className="text-sm font-semibold">{title}</span>

        <span className="text-xs text-muted-foreground">{status}</span>
      </div>

      <CheckCircle2 className={`ml-auto size-4 ${color}`} />
    </motion.div>
  );
}
