import type { ReactNode } from 'react';
import { MediaTile } from './media-tile';
import type { LocalSources, RemoteSource } from './media.types';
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
      className={
        'grid items-start gap-3 ' +
        (preflight
          ? '2xl:grid-cols-[17rem_minmax(0,1fr)_18rem]'
          : 'xl:grid-cols-[minmax(0,1fr)_19rem]')
      }
    >
      {preflight && <div>{preflight}</div>}
      <div className="min-w-0 space-y-3">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,4fr)_minmax(10rem,1fr)]">
          {viewer}
          <div className="space-y-3">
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
