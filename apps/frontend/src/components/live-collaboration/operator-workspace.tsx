import type { ReactNode } from 'react';
import { MediaTile } from './media-tile';
import type { LocalSources, RemoteSource } from '@/features/live-collaboration/types/media.types';
export function OperatorWorkspace({
  sources,
  viewer,
  remote,
  preflight,
  panel,
  controls,
}: {
  sources: LocalSources;
  viewer: ReactNode;
  remote: RemoteSource[];
  preflight?: ReactNode;
  panel: ReactNode;
  controls: ReactNode;
}) {
  return (
    <div
      data-workspace-role="operator"
      className={
        'grid items-start gap-2 p-2 ' +
        (preflight
          ? 'xl:grid-cols-[15rem_minmax(0,1fr)_19rem] 2xl:grid-cols-[17rem_minmax(0,1fr)_20rem]'
          : 'xl:grid-cols-[minmax(0,1fr)_20rem]')
      }
    >
      {preflight && <aside className="min-w-0">{preflight}</aside>}
      <div className="clinical-console min-w-0 space-y-2 rounded-lg border border-border bg-background p-2 text-foreground">
        <div className="grid items-stretch gap-2 md:grid-cols-[minmax(0,3fr)_minmax(9rem,1fr)]">
          {viewer}
          <div className="grid min-w-0 content-start gap-2 sm:grid-cols-2 md:grid-cols-1">
            <MediaTile stream={sources.probe} title="Probe Camera" muted />
            <MediaTile stream={sources.camera} title="You (Operator)" muted />
            {remote
              .filter((item) => item.kind === 'camera')
              .map((item) => (
                <MediaTile key={item.peer.id} stream={item.stream} title={item.peer.name} muted />
              ))}
          </div>
        </div>
        {controls}
      </div>
      {panel}
    </div>
  );
}
