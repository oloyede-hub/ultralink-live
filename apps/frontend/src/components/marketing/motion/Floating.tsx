'use client';

import { motion } from 'framer-motion';

interface FloatingProps {
  readonly children: React.ReactNode;
  readonly className?: string;
}

export function Floating({ children, className }: FloatingProps): React.JSX.Element {
  return (
    <motion.div
      animate={{
        y: [0, -12, 0],
      }}
      transition={{
        repeat: Infinity,
        duration: 4,
        ease: 'easeInOut',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
