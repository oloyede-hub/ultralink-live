'use client';

import { motion } from 'framer-motion';

interface RevealProps {
  readonly children: React.ReactNode;
  readonly className?: string;
}

export function Reveal({ children, className }: RevealProps): React.JSX.Element {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 24,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.25,
      }}
      transition={{
        duration: 0.5,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
