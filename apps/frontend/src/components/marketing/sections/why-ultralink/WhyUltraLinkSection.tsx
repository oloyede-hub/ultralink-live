import { BrainCircuit, ShieldCheck, Zap, UsersRound, Layers3, Stethoscope } from 'lucide-react';
import { Section, SectionHeader } from '../../layout';
import { FeatureCard } from '../../feature-card';
import { FadeInStagger, ScaleIn, SlideUp } from '../../motion';

const advantages = [
  {
    icon: <Stethoscope className="size-6" />,
    title: 'Built for Clinicians',
    description:
      'Designed around real diagnostic imaging workflows instead of generic business software.',
  },
  {
    icon: <BrainCircuit className="size-6" />,
    title: 'AI-Ready Platform',
    description:
      "Today's collaboration platform becomes tomorrow's intelligent clinical assistant through explainable AI.",
  },
  {
    icon: <ShieldCheck className="size-6" />,
    title: 'Enterprise Security',
    description:
      'Security-first architecture with encrypted communication, role-based access and audit trails.',
  },
  {
    icon: <Zap className="size-6" />,
    title: 'Fast Performance',
    description:
      'Optimized for quick image loading and responsive workflows, even with large imaging studies.',
  },
  {
    icon: <UsersRound className="size-6" />,
    title: 'Collaborative Care',
    description:
      'Radiologists, sonographers and clinicians work together from a single shared workspace.',
  },
  {
    icon: <Layers3 className="size-6" />,
    title: 'Scalable Platform',
    description:
      'Start with ultrasound today and expand to other imaging modalities as your organization grows.',
  },
];

export function WhyUltraLinkSection(): React.JSX.Element {
  return (
    <Section spacing="xl">
      <SlideUp>
        <SectionHeader
          badge="Why UltraLink"
          title="Purpose-built for the future of medical imaging."
          description="More than an imaging viewer, UltraLink is a platform designed to modernize collaboration, reporting and AI-assisted clinical decision support."
        />
        <FadeInStagger>
          <div className="mt-16 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {advantages.map((item) => (
              <ScaleIn key={item.title}>
                <FeatureCard {...item} />
              </ScaleIn>
            ))}
          </div>
        </FadeInStagger>
      </SlideUp>
    </Section>
  );
}
