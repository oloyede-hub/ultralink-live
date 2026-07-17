'use client';

import { motion } from 'framer-motion';

interface FloatingNodeProps {
  label: string;
  x: number;
  y: number;
  color: string;
}

export function FloatingNode({ label, x, y, color }: FloatingNodeProps) {
  return (
    <motion.div
      animate={{
        y: [0, -10, 0],
      }}
      transition={{
        repeat: Infinity,
        // eslint-disable-next-line react-hooks/purity
        duration: 4 + Math.random() * 2,
      }}
      className="absolute"
      style={{
        left: `calc(50% + ${x}px)`,
        top: `calc(50% + ${y}px)`,
      }}
    >
      <div
        className="
        rounded-full
        border
        bg-background
        px-5
        py-3
        shadow-xl
        backdrop-blur
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="h-3 w-3 rounded-full"
            style={{
              background: color,
            }}
          />

          <span className="text-sm font-medium">{label}</span>
        </div>
      </div>
    </motion.div>
  );
}
