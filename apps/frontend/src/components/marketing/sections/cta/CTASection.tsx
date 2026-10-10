import Link from 'next/link';
import { ArrowRight, CalendarDays } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Section } from '../../layout';
import { FadeIn, FadeInStagger, SlideUp } from '../../motion';

export function CTASection(): React.JSX.Element {
  return (
    <Section id="request-demo" className="scroll-mt-24" spacing="xl">
      <div className="relative overflow-hidden rounded-[2rem] border border-[var(--cta-border)] bg-[var(--cta-background)] px-8 py-20 text-center text-white md:px-16">
        {/* Background Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.15),transparent_60%)]" />

        <div className="relative mx-auto max-w-3xl">
          <SlideUp>
            <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1 text-sm font-medium">
              Bring expert guidance into your workflow
            </span>

            <h2 className="mt-6 text-4xl font-bold tracking-tight md:text-5xl">
              See UltraLink Live in action.
            </h2>
          </SlideUp>
          <FadeIn>
            <p className="mt-6 text-lg leading-8 text-white/80">
              Explore live ultrasound streaming, remote examination guidance and coordinated
              clinical case management.
            </p>
          </FadeIn>

          <FadeInStagger>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="bg-white text-blue-700 hover:bg-blue-50"
                leftIcon={<CalendarDays className="size-5" />}
              >
                <Link href="mailto:buorecode@gmail.com?subject=UltraLink%20Live%20Demo%20Request">
                  Request a Demo
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:bg-white hover:text-blue-700"
                rightIcon={<ArrowRight className="size-5" />}
              >
                <Link href="#how-it-works">See How It Works</Link>
              </Button>
            </div>
          </FadeInStagger>
        </div>
      </div>
    </Section>
  );
}
