'use client';

import { motion } from 'framer-motion';
import { staggerContainer } from './variants';

interface FadeInStaggerProps {
  readonly children: React.ReactNode;
  readonly className?: string;
}

export function FadeInStagger({ children, className }: FadeInStaggerProps): React.JSX.Element {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.2,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
