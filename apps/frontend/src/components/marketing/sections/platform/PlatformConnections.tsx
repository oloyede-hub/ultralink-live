'use client';

import { motion } from 'framer-motion';

export function PlatformConnections(): React.JSX.Element {
  return (
    <svg
      className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      viewBox="0 0 1000 800"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="platform-line" x1="0%" x2="100%">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0" />

          <stop offset="50%" stopColor="#2563eb" stopOpacity=".9" />

          <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[
        ['500 120', '240 360'],
        ['500 120', '500 360'],
        ['500 120', '760 360'],
        ['240 360', '500 620'],
        ['500 360', '500 620'],
        ['760 360', '500 620'],
      ].map(([start, end], index) => (
        <motion.line
          key={index}
          x1={start.split(' ')[0]}
          y1={start.split(' ')[1]}
          x2={end.split(' ')[0]}
          y2={end.split(' ')[1]}
          stroke="url(#platform-line)"
          strokeWidth="2"
          strokeDasharray="10 8"
          initial={{
            pathLength: 0,
          }}
          whileInView={{
            pathLength: 1,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            delay: index * 0.15,
            duration: 1,
          }}
        />
      ))}
    </svg>
  );
}
