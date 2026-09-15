import type { ReactNode } from 'react';
import { MediaTile } from './media-tile';
import type { LocalSources, RemoteSource } from './media.types';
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
    <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-3">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,4fr)_minmax(10rem,1fr)]">
          {viewer}
          <div className="space-y-3">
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
