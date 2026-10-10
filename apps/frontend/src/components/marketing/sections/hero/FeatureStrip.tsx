import { FolderHeart, Radio, UsersRound, Video } from 'lucide-react';
const features = [
  {
    icon: Radio,
    title: 'Live Ultrasound Streaming',
    description: 'High-quality, low-latency imaging.',
  },
  {
    icon: Video,
    title: 'Real-Time Communication',
    description: 'Voice, video and collaborative interaction.',
  },
  {
    icon: FolderHeart,
    title: 'Clinical Case Management',
    description: 'Organise, schedule and coordinate consultations.',
  },
  {
    icon: UsersRound,
    title: 'Role-Based Workspaces',
    description: 'Purpose-built workflows for healthcare teams.',
  },
];
export function FeatureStrip() {
  return (
    <section
      id="features"
      aria-label="Platform capabilities"
      className="relative z-10 mt-10 scroll-mt-24 rounded-3xl border border-border bg-card/95 px-6 text-foreground shadow-xl shadow-blue-900/5 lg:mt-12"
    >
      <div className="grid grid-cols-1 gap-8 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {features.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="flex min-w-0 items-start gap-4 lg:border-r lg:border-border lg:px-5 lg:first:pl-0 lg:last:border-0 lg:last:pr-0"
          >
            <Icon
              aria-hidden="true"
              className="size-12 shrink-0 rounded-full border border-primary/20 bg-primary/10 p-3 text-primary"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
