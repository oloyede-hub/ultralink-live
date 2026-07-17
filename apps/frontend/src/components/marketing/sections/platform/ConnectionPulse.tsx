'use client';

import { motion } from 'framer-motion';

interface ConnectionPulseProps {
  readonly x: number;
  readonly y: number;
}

export function ConnectionPulse({ x, y }: ConnectionPulseProps): React.JSX.Element {
  return (
    <motion.div
      className="absolute h-3 w-3 rounded-full bg-primary shadow-lg shadow-primary/40"
      style={{
        left: x,
        top: y,
      }}
      animate={{
        scale: [1, 1.8, 1],
        opacity: [0.4, 1, 0.4],
      }}
      transition={{
        repeat: Infinity,
        duration: 2,
      }}
    />
  );
}
