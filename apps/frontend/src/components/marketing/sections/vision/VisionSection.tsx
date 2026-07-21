import { BrainCircuit, ScanHeart, Activity, Microscope } from 'lucide-react';

import { Section, SectionHeader } from '../../layout';
import { FadeInStagger, Reveal, SectionTransition, SlideUp } from '../../motion';

const roadmap = [
  {
    title: 'Today',
    subtitle: 'Ultrasound Workspace',
    description:
      'A collaborative platform for ultrasound acquisition, reporting and clinical communication.',
    icon: <ScanHeart className="size-6" />,
  },
  {
    title: 'Next',
    subtitle: 'AI Clinical Assistant',
    description:
      'Explainable AI that supports image interpretation, quality assurance and clinical decision making.',
    icon: <BrainCircuit className="size-6" />,
  },
  {
    title: 'Future',
    subtitle: 'Connected Imaging',
    description:
      'Expand beyond ultrasound into a unified imaging platform connecting radiology, cardiology and point-of-care diagnostics.',
    icon: <Activity className="size-6" />,
  },
  {
    title: 'Vision',
    subtitle: 'Healthcare Intelligence',
    description:
      'A secure ecosystem where imaging, AI and collaboration work together to improve patient care worldwide.',
    icon: <Microscope className="size-6" />,
  },
];

export function VisionSection(): React.JSX.Element {
  return (
    <SectionTransition>
      <Section spacing="xl">
        <SlideUp>
          <SectionHeader
            badge="Vision"
            title="Building the future of clinical intelligence."
            description="UltraLink begins with ultrasound, but our vision extends to a connected ecosystem where imaging, collaboration and explainable AI work together."
          />
        </SlideUp>
        <div className="relative mx-auto mt-20 max-w-5xl">
          <div className="absolute left-8 top-0 bottom-0 w-px bg-border" />
          <FadeInStagger>
            <div className="space-y-12">
              {roadmap.map((item) => (
                <Reveal key={item.title}>
                  <div className="relative flex gap-8">
                    <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border bg-primary text-primary-foreground shadow-lg">
                      {item.icon}
                    </div>

                    <div className="flex-1 rounded-3xl border bg-card p-8">
                      <span className="text-sm font-medium text-primary">{item.title}</span>

                      <h3 className="mt-2 text-2xl font-semibold">{item.subtitle}</h3>

                      <p className="mt-4 leading-7 text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </FadeInStagger>
        </div>
      </Section>
    </SectionTransition>
  );
}
