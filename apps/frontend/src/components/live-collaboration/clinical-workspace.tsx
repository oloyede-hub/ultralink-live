import { useState, type ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import type { LocalSources, RemoteSource } from './media.types';
import type { Annotation, FramePair, Point } from './annotation.types';
import { useAnnotations } from './use-annotations';
import { UltrasoundViewer } from './ultrasound-viewer';
import { ClinicalCapturePanel } from './clinical-capture-panel';
import { SavedCaptures } from './saved-captures';
import { OperatorWorkspace } from './operator-workspace';
import { ExpertWorkspace } from './expert-workspace';
export function ClinicalWorkspace({
  operator,
  expert,
  sources,
  remote,
  preflight,
  controls,
  panel,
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
  panel: ReactNode;
  socket: Socket | null;
  joined: boolean;
  workspaceId: string;
  sessionId: string;
}) {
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
  const clinicalPanel = (
    <div className="space-y-3">
      {frozen && (
        <ClinicalCapturePanel
          key={frozen.requestId}
          pair={frozen}
          items={frozenItems}
          workspaceId={workspaceId}
          sessionId={sessionId}
          enabled={joined}
          onLock={() => setCaptureLocked(true)}
        />
      )}
      {expert && !frozen && (
        <p className="rounded-lg bg-slate-800 p-3 text-xs text-slate-300">
          Freeze or capture the ultrasound to add a clinical note and save key frames. Measurements
          are uncalibrated pixels.
        </p>
      )}
      {annotations.error && (
        <p role="alert" className="text-xs text-red-300">
          {annotations.error}
        </p>
      )}
      {panel}
      <SavedCaptures workspaceId={workspaceId} sessionId={sessionId} />
    </div>
  );
  return operator ? (
    <OperatorWorkspace
      sources={{ ...sources, probe }}
      remote={remote}
      viewer={viewer}
      preflight={preflight}
      controls={controls}
      panel={clinicalPanel}
    />
  ) : (
    <>
      <div className="mb-3 max-w-sm">{preflight}</div>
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
