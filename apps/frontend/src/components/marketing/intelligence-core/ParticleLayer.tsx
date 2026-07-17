'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

interface Particle {
  left: number;
  top: number;
  duration: number;
  delay: number;
}

export function ParticleLayer(): React.JSX.Element {
  const particles = [
    { left: 8, top: 15, duration: 3.2, delay: 0.2 },
    { left: 14, top: 42, duration: 4.1, delay: 1.1 },
    { left: 28, top: 66, duration: 2.8, delay: 0.6 },
    { left: 36, top: 22, duration: 3.7, delay: 1.4 },
    { left: 45, top: 78, duration: 4.5, delay: 0.9 },
    { left: 57, top: 30, duration: 3.1, delay: 0.4 },
    { left: 66, top: 60, duration: 4.2, delay: 1.8 },
    { left: 75, top: 18, duration: 3.5, delay: 0.7 },
    { left: 83, top: 48, duration: 2.9, delay: 1.3 },
    { left: 91, top: 74, duration: 4.4, delay: 0.5 },
    { left: 20, top: 88, duration: 3.3, delay: 1.6 },
    { left: 52, top: 12, duration: 2.7, delay: 0.3 },
    { left: 63, top: 90, duration: 3.9, delay: 1.2 },
    { left: 10, top: 55, duration: 4.6, delay: 0.8 },
    { left: 32, top: 8, duration: 3.4, delay: 1.7 },
    { left: 71, top: 40, duration: 2.6, delay: 0.1 },
    { left: 88, top: 28, duration: 4.0, delay: 1.5 },
    { left: 96, top: 58, duration: 3.6, delay: 0.6 },
  ];

  return (
    <>
      {particles.map((particle, index) => (
        <motion.div
          key={index}
          animate={{
            y: [0, -18, 0],
            opacity: [0.25, 1, 0.25],
          }}
          transition={{
            repeat: Infinity,
            duration: particle.duration,
            delay: particle.delay,
          }}
          style={{
            left: `${particle.left}%`,
            top: `${particle.top}%`,
          }}
          className="absolute h-1.5 w-1.5 rounded-full bg-primary"
        />
      ))}
    </>
  );
}
