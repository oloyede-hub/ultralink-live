import { HeroBackground } from '../../background/Herobackground';
import { Section } from '../../layout';
import { FadeIn, SectionTransition } from '../../motion';
import { HeroContent } from './HeroContent';
import { HeroVisualization } from './HeroVisualization';

export function Hero(): React.JSX.Element {
  return (
    <SectionTransition>
      <FadeIn>
        <Section spacing="xl" className="relative overflow-hidden pt-40">
          <HeroBackground />
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <HeroContent />

            <HeroVisualization />
          </div>
        </Section>
      </FadeIn>
    </SectionTransition>
  );
}
