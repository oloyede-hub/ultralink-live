import type { ReactNode } from 'react';
import { MediaTile } from './media-tile';
import type { LocalSources, RemoteSource } from '@/features/live-collaboration/types/media.types';
export function ExpertWorkspace({
  sources,
  viewer,
  remote,
  panel,
  controls,
}: {
  sources: LocalSources;
  viewer: ReactNode;
  remote: RemoteSource[];
  panel: ReactNode;
  controls: ReactNode;
}) {
  const probe = remote.find((item) => item.kind === 'probe');
  const operator = remote.find(
    (item) => item.kind === 'camera' && ['HOST', 'OPERATOR'].includes(item.peer.role),
  );
  return (
    <div
      data-workspace-role="expert"
      className="grid items-start gap-2 p-2 xl:grid-cols-[minmax(0,1fr)_23rem] 2xl:grid-cols-[minmax(0,1fr)_25rem]"
    >
      <div className="min-w-0 space-y-2 rounded-lg border border-border bg-background p-2">
        <div className="grid items-stretch gap-2 md:grid-cols-[minmax(0,3.6fr)_minmax(10rem,1fr)]">
          {viewer}
          <div className="grid min-w-0 content-start gap-2 sm:grid-cols-3 md:grid-cols-1">
            <MediaTile stream={probe?.stream} title="Probe Camera (Operator)" muted />
            <MediaTile stream={operator?.stream} title={operator?.peer.name || 'Operator'} muted />
            <MediaTile stream={sources.camera} title="You (Expert)" muted />
          </div>
        </div>
        {controls}
      </div>
      {panel}
    </div>
  );
}
