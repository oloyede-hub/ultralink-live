import Link from 'next/link';
import { ArrowRight, CalendarDays } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Section } from '../../layout';
import { FadeIn, FadeInStagger, SlideUp } from '../../motion';

export function CTASection(): React.JSX.Element {
  return (
    <Section spacing="xl">
      <div className="relative overflow-hidden rounded-[2rem] border bg-primary px-8 py-20 text-center text-primary-foreground md:px-16">
        {/* Background Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.15),transparent_60%)]" />

        <div className="relative mx-auto max-w-3xl">
          <SlideUp>
            <span className="rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-1 text-sm font-medium">
              Ready to Transform Clinical Imaging?
            </span>

            <h2 className="mt-6 text-4xl font-bold tracking-tight md:text-5xl">
              The future of medical imaging starts with UltraLink.
            </h2>
          </SlideUp>
          <FadeIn>
            <p className="mt-6 text-lg leading-8 text-primary-foreground/80">
              Join us as we build a connected platform for ultrasound, AI-assisted diagnosis,
              structured reporting and clinical collaboration.
            </p>
          </FadeIn>

          <FadeInStagger>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Button
                asChild
                size="lg"
                variant="secondary"
                leftIcon={<CalendarDays className="size-5" />}
              >
                <Link href="/contact">Book a Demo</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:bg-white hover:text-primary"
                rightIcon={<ArrowRight className="size-5" />}
              >
                <Link href="/about">Learn More</Link>
              </Button>
            </div>
          </FadeInStagger>
        </div>
      </div>
    </Section>
  );
}
