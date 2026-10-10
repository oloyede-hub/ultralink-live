import Image from 'next/image';
import { Container } from '../../layout';
import { HeroContent } from './HeroContent';
import { HeroVisualization } from './HeroVisualization';
import { FeatureStrip } from './FeatureStrip';
export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="landing-hero relative isolate overflow-hidden bg-background text-foreground"
    >
      <Image
        src="/landing/hero-background.webp"
        alt=""
        fill
        sizes="100vw"
        preload
        className="hero-background pointer-events-none -z-10 object-cover object-center"
      />
      <Container className="relative pt-28 pb-8 sm:pt-40 lg:max-w-[1536px] lg:pt-44 lg:pb-10">
        <div className="grid min-w-0 items-center gap-10 lg:grid-cols-[1fr_1.08fr] lg:gap-0">
          <HeroContent />
          <HeroVisualization />
        </div>
        <FeatureStrip />
      </Container>
    </section>
  );
}
