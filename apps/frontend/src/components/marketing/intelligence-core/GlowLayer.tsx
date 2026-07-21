'use client';

import { motion } from 'framer-motion';

export function GlowLayer() {
  return (
    <>
      <motion.div
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.5, 0.8, 0.5],
        }}
        transition={{
          repeat: Infinity,
          duration: 5,
          ease: 'easeInOut',
        }}
        className="
        absolute
        left-1/2
        top-1/2
        h-[320px]
        w-[320px]
        -translate-x-1/2
        -translate-y-1/2
        rounded-full
        bg-primary/20
        blur-[120px]
        "
      />

      <motion.div
        animate={{
          scale: [1.1, 0.95, 1.1],
        }}
        transition={{
          repeat: Infinity,
          duration: 7,
        }}
        className="
        absolute
        left-1/2
        top-1/2
        h-[500px]
        w-[500px]
        -translate-x-1/2
        -translate-y-1/2
        rounded-full
        bg-cyan-400/10
        blur-[150px]
        "
      />
    </>
  );
}
