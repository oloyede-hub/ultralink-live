import { HomeSessionGate } from '@/components/auth/home-session-gate';
import { Hero } from '@/components/marketing/sections/hero';
import { Navbar } from '@/components/marketing/navigation';
import { ProblemSection } from '@/components/marketing/sections';
import { PlatformSection } from '@/components/marketing/sections/platform';
import { WorkflowSection } from '@/components/marketing/sections/workflow';
import { WhyUltraLinkSection } from '@/components/marketing/sections/why-ultralink';
import { VisionSection } from '@/components/marketing/sections/vision';
import { CTASection } from '@/components/marketing/sections/cta';
import { Footer } from '@/components/marketing/sections/footer';
import { TrustSection } from '@/components/marketing/sections/trust';

export default function Home() {
  return (
    <HomeSessionGate>
      <div className="marketing-site bg-background text-foreground">
        <Navbar />
        <main className="landing-page">
          <Hero />
          <TrustSection />
          <ProblemSection />
          <PlatformSection />
          <WorkflowSection />
          <WhyUltraLinkSection />
          <VisionSection />
          <CTASection />
        </main>
        <Footer />
      </div>
    </HomeSessionGate>
  );
}
