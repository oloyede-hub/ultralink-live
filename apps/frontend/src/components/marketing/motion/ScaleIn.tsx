'use client';

import { motion } from 'framer-motion';
import { scaleIn } from './variants';

interface ScaleInProps {
  readonly children: React.ReactNode;
  readonly className?: string;
  delay?: number;
}

export function ScaleIn({ children, className, delay }: ScaleInProps): React.JSX.Element {
  return (
    <motion.div
      variants={scaleIn}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once: true,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
