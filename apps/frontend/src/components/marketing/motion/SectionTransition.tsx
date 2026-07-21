'use client';

import { motion } from 'framer-motion';

interface SectionTransitionProps {
  readonly children: React.ReactNode;
}

export function SectionTransition({ children }: SectionTransitionProps): React.JSX.Element {
  return (
    <motion.div
      initial={{
        opacity: 0,
      }}
      whileInView={{
        opacity: 1,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: 0.8,
      }}
    >
      {children}
    </motion.div>
  );
}
