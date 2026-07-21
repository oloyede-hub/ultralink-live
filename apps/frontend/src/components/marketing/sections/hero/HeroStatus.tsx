'use client';

import { FadeInStagger, Reveal } from '@/components/marketing/motion';
import { heroStatus } from './hero.data';
import { HeroStatusItem } from './HeroStatusItem';

export function HeroStatus() {
  return (
    <FadeInStagger className="mt-10">
      <div
        className="
        relative
        overflow-hidden
        rounded-3xl
        border
        border-border/60
        bg-background/60
        p-4
        backdrop-blur-xl
        "
      >
        <div
          className="
          pointer-events-none
          absolute
          inset-0
          overflow-hidden
          "
        >
          <div
            className="
            absolute
            left-[-20%]
            top-0
            h-full
            w-1/4
            animate-[scan_8s_linear_infinite]
            bg-linear-to-r
            from-transparent
            via-primary/10
            to-transparent
            "
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {heroStatus.map((item) => (
            <Reveal key={item.title}>
              <HeroStatusItem title={item.title} status={item.status} color={item.color} />
            </Reveal>
          ))}
        </div>
      </div>
    </FadeInStagger>
  );
}
