import { Building2, ScanLine, Stethoscope } from 'lucide-react';
import { HeroActions } from './HeroActions';
import { HeroBadge } from './HeroBadge';
const audiences = [
  { icon: Building2, label: 'Clinics & Diagnostic Centres' },
  { icon: ScanLine, label: 'Ultrasound Operators' },
  { icon: Stethoscope, label: 'Imaging Experts' },
];
export function HeroContent() {
  return (
    <div className="relative z-10 min-w-0 max-w-[680px] lg:pb-12">
      <HeroBadge />
      <h1
        id="hero-heading"
        className="text-balance text-[clamp(2.4rem,3.8vw,4rem)] font-bold leading-[1.08] tracking-[-0.045em]"
      >
        Expert ultrasound support, <span className="text-primary">anywhere.</span>
      </h1>
      <p className="mt-6 max-w-[620px] text-base leading-7 sm:leading-8 text-muted-foreground sm:text-lg">
        Connect ultrasound operators with remote imaging experts through live ultrasound streaming,
        video communication, interactive annotations and coordinated clinical workflows.
      </p>
      <HeroActions />
      <ul
        aria-label="Built for"
        className="mt-8 grid grid-cols-1 gap-3 text-xs font-medium sm:grid-cols-3 sm:gap-4 lg:mt-10 text-muted-foreground"
      >
        {audiences.map(({ icon: Icon, label }, index) => (
          <li
            key={label}
            className={
              index
                ? 'flex items-center gap-2 sm:border-l sm:border-border sm:pl-4'
                : 'flex items-center gap-2'
            }
          >
            <Icon
              aria-hidden="true"
              className="size-9 shrink-0 rounded-full border border-border bg-card/70 p-2 text-primary"
            />
            <span className="min-w-0 leading-5">{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
