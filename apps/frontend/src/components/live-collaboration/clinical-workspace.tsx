import { useRef, useState, type ReactNode } from 'react';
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
import { CollaborationRoom } from './room/collaboration-room';
import { MediaStage } from './room/media-stage';
import { CollaborationToolbar } from './room/collaboration-toolbar';
import { ClinicalToolRail } from './room/clinical-tool-rail';
import type { DrawerTab } from './room/collaboration-drawer';
import type { UltrasoundViewerHandle } from './ultrasound-viewer';
export function ClinicalWorkspace({
  operator,
  expert,
  sources,
  remote,
  onMore,
  onLeave,
  controls,
  session,
  userId,
  network,
  socket,
  joined,
  workspaceId,
  sessionId,
  tab,
  onTab,
}: {
  operator: boolean;
  expert: boolean;
  sources: LocalSources;
  remote: RemoteSource[];
  onMore?: () => void;
  onLeave: () => void;
  controls: ReactNode;
  session: LiveSessionRoom;
  userId: string;
  network: NetworkStats;
  socket: Socket | null;
  joined: boolean;
  workspaceId: string;
  sessionId: string;
  tab: DrawerTab | null;
  onTab: (tab: DrawerTab | null) => void;
}) {
  const viewerRef = useRef<UltrasoundViewerHandle>(null);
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
      ref={viewerRef}
      showTools={expert}
      tool={tool}
      onDimensions={setDimensions}
      operator={operator}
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
        if (pair) onTab('captures');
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
      tab={tab}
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
  const disabled = !joined || !ultrasound || captureLocked;
  const reason = captureLocked
    ? 'This capture is locked. Resume live to start a new frame.'
    : !joined
      ? 'Join the collaboration to use this tool.'
      : 'Waiting for an ultrasound source.';
  return (
    <CollaborationRoom
      operator={operator}
      tab={tab}
      onTab={onTab}
      panel={clinicalPanel}
      stage={
        <MediaStage
          expert={expert}
          viewer={viewer}
          sources={{ ...sources, probe }}
          remote={remote}
          rail={
            expert && (
              <ClinicalToolRail
                tool={tool}
                onTool={setTool}
                disabled={disabled}
                reason={reason}
                onCommand={command}
              />
            )
          }
        />
      }
      toolbar={
        <CollaborationToolbar
          controls={controls}
          onMore={onMore}
          onLeave={onLeave}
          expert={expert}
          canCapture={operator || expert}
          tool={tool}
          onTool={setTool}
          frozen={!!frozen}
          disabled={disabled}
          reason={reason}
          onCommand={command}
          onFreeze={() => viewerRef.current?.freeze()}
          onCapture={() => {
            if (!frozen) viewerRef.current?.freeze();
            else onTab('captures');
          }}
          tab={tab}
          onTab={onTab}
        />
      }
    />
  );
}
