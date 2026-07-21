'use client';

import { motion } from 'framer-motion';
import { fadeIn } from './variants';

interface FadeInProps {
  readonly children: React.ReactNode;
  readonly delay?: number;
  readonly className?: string;
}

export function FadeIn({ children, delay = 0, className }: FadeInProps): React.JSX.Element {
  return (
    <motion.div
      variants={fadeIn}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.3,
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
