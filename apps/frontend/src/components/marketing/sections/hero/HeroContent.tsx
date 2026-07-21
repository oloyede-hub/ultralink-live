import { FadeInStagger, Floating, SlideUp } from '../../motion';
import { HeroActions } from './HeroActions';
import { HeroBadge } from './HeroBadge';
import { HeroStatus } from './HeroStatus';

export function HeroContent(): React.JSX.Element {
  return (
    <div className="max-w-xl">
      <SlideUp delay={0.1}>
        <HeroBadge />
      </SlideUp>
      <SlideUp delay={0.2}>
        <h1 className="text-balance text-5xl font-extrabold tracking-tight lg:text-7xl">
          Medical Imaging.
          <br />
          Clinical Intelligence.
          <br />
          Connected Care.
        </h1>
      </SlideUp>
      <FadeInStagger>
        <p className="mt-8 text-lg leading-8 text-muted-foreground">
          Transform ultrasound imaging into intelligent clinical decisions with AI-powered
          workflows, real-time collaboration, and enterprise-grade healthcare infrastructure.
        </p>
      </FadeInStagger>
      <Floating>
        <HeroActions />
      </Floating>
      <HeroStatus />
    </div>
  );
}
