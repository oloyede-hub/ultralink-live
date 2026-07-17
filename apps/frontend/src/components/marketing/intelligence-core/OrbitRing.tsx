'use client';

import { motion } from 'framer-motion';

export function OrbitRing() {
  return (
    <>
      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          repeat: Infinity,
          duration: 60,
          ease: 'linear',
        }}
        className="
        absolute
        left-1/2
        top-1/2
        h-[260px]
        w-[260px]
        -translate-x-1/2
        -translate-y-1/2
        rounded-full
        border
        border-primary/15
        "
      />

      <motion.div
        animate={{
          rotate: -360,
        }}
        transition={{
          repeat: Infinity,
          duration: 90,
          ease: 'linear',
        }}
        className="
        absolute
        left-1/2
        top-1/2
        h-[420px]
        w-[420px]
        -translate-x-1/2
        -translate-y-1/2
        rounded-full
        border
        border-cyan-400/10
        "
      />
    </>
  );
}
