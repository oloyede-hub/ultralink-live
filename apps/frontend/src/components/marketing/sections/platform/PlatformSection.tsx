import { Section } from '../../layout';
import { PlatformGrid } from './PlatformGrid';
import { PlatformTimeline } from './PlatformTimeline';
import { PlatformConnections } from './PlatformConnections';
import { PlatformBackground } from './PlatformBackground';
import { ConnectionPulse } from './ConnectionPulse';

export function PlatformSection(): React.JSX.Element {
  return (
    <Section id="platform" className="scroll-mt-24" spacing="xl">
      <div className="mx-auto max-w-3xl text-center">
        <span className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          PLATFORM
        </span>

        <h2 className="mt-6 text-5xl font-bold tracking-tight">
          One Connected Platform.
          <br />
          Every Clinical Workflow.
        </h2>

        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          Live ultrasound, expert guidance, reporting and case management in one collaborative
          workspace.
        </p>
      </div>

      <div className="relative mt-24 overflow-hidden rounded-[40px] border bg-background/50 p-12 backdrop-blur-xl">
        <PlatformBackground />

        <PlatformConnections />

        {/* Small animated activity indicators */}
        <ConnectionPulse x={490} y={115} />
        <ConnectionPulse x={240} y={360} />
        <ConnectionPulse x={760} y={360} />

        <PlatformGrid />

        <PlatformTimeline />
      </div>
    </Section>
  );
}
