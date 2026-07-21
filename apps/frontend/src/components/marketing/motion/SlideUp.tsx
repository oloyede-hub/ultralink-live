'use client';

import { motion } from 'framer-motion';
import { slideUp } from './variants';

interface SlideUpProps {
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly delay?: number;
}

export function SlideUp({ children, className, delay = 0 }: SlideUpProps): React.JSX.Element {
  return (
    <motion.div
      variants={slideUp}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.25,
      }}
      transition={{
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
