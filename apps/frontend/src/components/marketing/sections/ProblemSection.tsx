import { FileText, Clock3, Activity, Database } from 'lucide-react';

import { Section, SectionHeader } from '../layout';
import { FeatureCard } from '../feature-card';
import { Reveal, SlideUp } from '../motion';

const problems = [
  {
    icon: <FileText className="size-6" />,
    title: 'Manual Reporting',
    description:
      'Radiologists spend valuable time creating repetitive reports instead of focusing on clinical decisions.',
  },
  {
    icon: <Clock3 className="size-6" />,
    title: 'Delayed Collaboration',
    description:
      'Clinical teams often wait for reports and image reviews before making critical decisions.',
  },
  {
    icon: <Activity className="size-6" />,
    title: 'Disconnected Imaging',
    description:
      'Ultrasound studies, measurements, annotations and consultation notes exist across multiple systems.',
  },
  {
    icon: <Database className="size-6" />,
    title: 'Fragmented Patient Data',
    description:
      'Patient history, imaging studies and reports are difficult to access from a single workflow.',
  },
];

export function ProblemSection(): React.JSX.Element {
  return (
    <SlideUp>
      <Section id="problems" spacing="xl">
        <SectionHeader
          badge="Challenges"
          title="Healthcare imaging shouldn't feel fragmented."
          description="Modern imaging teams deserve coordinated workflows that connect operators and imaging experts into one seamless experience."
        />
        <Reveal>
          <div className="mt-16 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
            {problems.map((problem) => (
              <FeatureCard key={problem.title} {...problem} />
            ))}
          </div>
        </Reveal>
      </Section>
    </SlideUp>
  );
}
