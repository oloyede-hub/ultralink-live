import { Radio } from 'lucide-react';
export function HeroBadge() {
  return (
    <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-2 text-xs font-semibold text-foreground sm:text-sm">
      <Radio aria-hidden="true" className="size-4 shrink-0" />
      Real-Time Ultrasound Collaboration
    </span>
  );
}
