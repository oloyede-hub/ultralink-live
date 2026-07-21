import { ArrowDown, BrainCircuit, ClipboardCheck, FileText, ScanHeart, Users } from 'lucide-react';

import { Section, SectionHeader } from '../../layout';
import { FadeInStagger, SlideUp } from '../../motion';

const workflow = [
  {
    icon: <ScanHeart className="size-6" />,
    title: 'Acquire',
    description: 'Capture ultrasound studies with a streamlined imaging workspace.',
  },
  {
    icon: <BrainCircuit className="size-6" />,
    title: 'Analyze',
    description: 'Future AI assistance highlights findings and supports clinical decisions.',
  },
  {
    icon: <ClipboardCheck className="size-6" />,
    title: 'Review',
    description: 'Validate measurements, annotations and imaging observations.',
  },
  {
    icon: <FileText className="size-6" />,
    title: 'Report',
    description: 'Generate structured reports quickly and consistently.',
  },
  {
    icon: <Users className="size-6" />,
    title: 'Collaborate',
    description: 'Share studies securely with colleagues for multidisciplinary care.',
  },
];

export function WorkflowSection(): React.JSX.Element {
  return (
    <Section spacing="xl">
      <SectionHeader
        badge="Workflow"
        title="Designed around the clinical workflow."
        description="Every feature in UltraLink supports the natural flow of patient care—from image acquisition to collaborative decision making."
      />
      <FadeInStagger>
        <div className="mx-auto mt-20 flex max-w-6xl flex-col items-center">
          {workflow.map((step, index) => (
            <div key={step.title} className="flex w-full max-w-3xl flex-col items-center">
              <div className="flex w-full items-center gap-6 rounded-3xl border bg-card p-8 transition-all duration-300 hover:border-primary/40 hover:shadow-xl">
                <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  {step.icon}
                </div>
                <SlideUp>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold">{step.title}</h3>

                    <p className="mt-2 text-muted-foreground leading-7">{step.description}</p>
                  </div>
                </SlideUp>
              </div>

              {index < workflow.length - 1 && <ArrowDown className="my-5 size-6 text-primary/40" />}
            </div>
          ))}
        </div>
      </FadeInStagger>
    </Section>
  );
}
