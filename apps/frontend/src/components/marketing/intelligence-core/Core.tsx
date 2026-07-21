'use client';

import { motion } from 'framer-motion';

export function Core() {
  return (
    <motion.div
      animate={{
        scale: [1, 1.08, 1],
      }}
      transition={{
        repeat: Infinity,
        duration: 4,
        ease: 'easeInOut',
      }}
      className="
      relative
      flex
      h-40
      w-40
      items-center
      justify-center
      rounded-full
      border
      border-primary/40
      bg-background
      shadow-2xl
      "
    >
      <motion.div
        animate={{
          scale: [1, 1.15, 1],
        }}
        transition={{
          repeat: Infinity,
          duration: 2,
        }}
        className="
        h-20
        w-20
        rounded-full
        bg-primary
        shadow-[0_0_80px_rgba(37,99,235,.45)]
        "
      />

      <div
        className="
        absolute
        inset-0
        rounded-full
        border
        border-primary/20
        "
      />
    </motion.div>
  );
}
