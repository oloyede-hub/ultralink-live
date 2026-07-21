'use client';

import { Section } from '../../layout';
import { FadeIn, FadeInStagger, ScaleIn, SectionTransition, SlideUp } from '../../motion';
import { trustItems } from './trust.data';
import { TrustBadge } from './TrustBadge';

export function TrustSection(): React.JSX.Element {
  return (
    <SectionTransition>
      <FadeIn>
        <Section spacing="xl" background="muted">
          <div className="mx-auto max-w-3xl text-center">
            <SlideUp>
              <span className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
                Trusted Healthcare Intelligence
              </span>

              <h2 className="mt-6 text-5xl font-bold tracking-tight">
                Built for clinicians.
                <br />
                Engineered for confidence.
              </h2>
            </SlideUp>
            <FadeIn>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">
                Every layer of UltraLink is designed to help healthcare professionals work faster,
                collaborate better and make more informed clinical decisions.
              </p>
            </FadeIn>
          </div>
          <FadeInStagger>
            <div className="mt-20 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {trustItems.map((item) => (
                <TrustBadge key={item.title} item={item} />
              ))}
            </div>
          </FadeInStagger>
        </Section>
      </FadeIn>
    </SectionTransition>
  );
}
