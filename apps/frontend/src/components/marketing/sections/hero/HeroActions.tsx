import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

export function HeroActions(): React.JSX.Element {
  return (
    <div className="mt-10 flex flex-col gap-4 sm:flex-row">
      <Button size="lg" className="gap-2">
        Book a Demo
        <ArrowRight className="size-4" />
      </Button>

      <Button variant="outline" size="lg">
        Explore Platform
      </Button>
    </div>
  );
}
