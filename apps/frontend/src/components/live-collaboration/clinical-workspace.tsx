import { useState, type ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import type { LocalSources, RemoteSource } from '@/features/live-collaboration/types/media.types';
import type {
  Annotation,
  FramePair,
  Point,
} from '@/features/live-collaboration/types/annotation.types';
import { useAnnotations } from '@/features/live-collaboration/hooks/use-annotations';
import { UltrasoundViewer } from './ultrasound-viewer';
import { ClinicalCapturePanel } from './clinical-capture-panel';
import { SessionPanel } from './session-panel';
import { CapturePlaceholder } from './capture-placeholder';
import { MeasurementPanel } from './measurement-panel';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import type { NetworkStats } from '@/features/live-collaboration/types/media.types';
import type { Tool } from '@/features/live-collaboration/types/annotation.types';
import { OperatorWorkspace } from './operator-workspace';
import { ExpertWorkspace } from './expert-workspace';
export function ClinicalWorkspace({
  operator,
  expert,
  sources,
  remote,
  preflight,
  controls,
  session,
  userId,
  network,
  socket,
  joined,
  workspaceId,
  sessionId,
}: {
  operator: boolean;
  expert: boolean;
  sources: LocalSources;
  remote: RemoteSource[];
  preflight: ReactNode;
  controls: ReactNode;
  session: LiveSessionRoom;
  userId: string;
  network: NetworkStats;
  socket: Socket | null;
  joined: boolean;
  workspaceId: string;
  sessionId: string;
}) {
  const [tool, setTool] = useState<Tool>('pointer');
  const [dimensions, setDimensions] = useState({ width: 1280, height: 720 });
  const annotations = useAnnotations(socket, joined);
  const [captureLocked, setCaptureLocked] = useState(false);
  const [frozen, setFrozen] = useState<FramePair | null>(null),
    [frozenItems, setFrozenItems] = useState<Annotation[]>([]);
  const ultrasound = operator
    ? sources.ultrasound
    : remote.find((item) => item.kind === 'ultrasound')?.stream;
  const probe =
    remote.find((item) => item.kind === 'probe' && item.peer.role === 'AUXILIARY')?.stream ||
    (operator ? sources.probe : remote.find((item) => item.kind === 'probe')?.stream);
  function command(kind: string, annotation?: Annotation, point?: Point) {
    if (!expert || !joined || captureLocked) return;
    if (!frozen) {
      annotations.send(kind, annotation, point);
      return;
    }
    if (kind === 'add' && annotation)
      setFrozenItems((old) => (old.length < 100 ? [...old, annotation] : old));
    if (kind === 'undo') setFrozenItems((old) => old.slice(0, -1));
    if (kind === 'clear') setFrozenItems([]);
  }
  const viewer = (
    <UltrasoundViewer
      showTools={expert}
      tool={tool}
      onTool={setTool}
      onDimensions={setDimensions}
      operator={operator}
      canCapture={joined}
      stream={ultrasound}
      probe={probe}
      items={frozen ? frozenItems : annotations.items}
      pointer={frozen ? null : annotations.pointer}
      canAnnotate={expert && joined}
      locked={captureLocked}
      frozen={frozen}
      onCapture={(pair) => {
        setCaptureLocked(false);
        setFrozen(pair);
        setFrozenItems([...annotations.items]);
      }}
      onCommand={command}
    />
  );
  const capture = frozen ? (
    <ClinicalCapturePanel
      key={frozen.requestId}
      pair={frozen}
      items={frozenItems}
      workspaceId={workspaceId}
      sessionId={sessionId}
      enabled={joined}
      onLock={() => setCaptureLocked(true)}
    />
  ) : (
    <CapturePlaceholder />
  );
  const clinicalPanel = (
    <SessionPanel
      session={session}
      workspaceId={workspaceId}
      joined={joined}
      network={network}
      userId={userId}
      expert={expert}
      capture={capture}
      measurements={
        <>
          <MeasurementPanel
            items={frozen ? frozenItems : annotations.items}
            width={frozen?.ultrasound.canvas.width || dimensions.width}
            height={frozen?.ultrasound.canvas.height || dimensions.height}
            onMeasure={() => setTool('measure')}
            enabled={expert && joined && !!ultrasound && !captureLocked}
          />
          {annotations.error && (
            <p role="alert" className="text-xs text-destructive">
              {annotations.error}
            </p>
          )}
        </>
      }
    />
  );
  return operator ? (
    <OperatorWorkspace
      sources={{ ...sources, probe }}
      remote={remote}
      viewer={viewer}
      preflight={preflight}
      controls={controls}
      panel={
        <div className="space-y-2">
          {clinicalPanel}
          {frozen && capture}
        </div>
      }
    />
  ) : (
    <>
      <div className="px-2 pt-2">
        {preflight && (
          <details className="rounded-lg border border-border bg-card p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Prepare your camera and microphone to join
            </summary>
            <div className="mt-3 max-w-sm">{preflight}</div>
          </details>
        )}
      </div>
      <ExpertWorkspace
        sources={sources}
        remote={remote}
        viewer={viewer}
        controls={controls}
        panel={clinicalPanel}
      />
    </>
  );
}
