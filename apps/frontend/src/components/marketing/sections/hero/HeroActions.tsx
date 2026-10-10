import { Button } from '@/components/ui/button';
import { ArrowRight, CirclePlay } from 'lucide-react';
export function HeroActions() {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <Button
        asChild
        size="lg"
        className="bg-[var(--brand-button)] text-white shadow-lg shadow-blue-600/15 hover:bg-[var(--brand-button-hover)]"
      >
        <a href="mailto:buorecode@gmail.com?subject=UltraLink%20Live%20Demo%20Request">
          Request a Demo <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      </Button>
      <Button
        asChild
        variant="outline"
        size="lg"
        className="border-border bg-card/80 text-foreground hover:bg-accent"
      >
        <a href="#how-it-works">
          <CirclePlay aria-hidden="true" className="size-5" />
          See How It Works
        </a>
      </Button>
    </div>
  );
}
