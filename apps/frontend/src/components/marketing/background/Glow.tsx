'use client';

import { motion } from 'framer-motion';

export function Glow() {
  return (
    <motion.div
      animate={{
        scale: [1, 1.08, 1],
      }}
      transition={{
        repeat: Infinity,
        duration: 8,
        ease: 'easeInOut',
      }}
      className="
      absolute
      left-1/2
      top-32
      h-[650px]
      w-[650px]
      -translate-x-1/2
      rounded-full
      bg-primary/15
      blur-[150px]
      "
    />
  );
}
