import type { ReactNode } from 'react';
import type { LocalSources, RemoteSource } from '@/features/live-collaboration/types/media.types';
import { MediaTile } from '../media-tile';

export function MediaStage({
  viewer,
  rail,
  sources,
  remote,
  expert = false,
}: {
  viewer: ReactNode;
  rail?: ReactNode;
  sources: LocalSources;
  remote: RemoteSource[];
  expert?: boolean;
}) {
  const cameras = remote.filter((item) => item.kind === 'camera');
  const secondary = sources.probe || sources.camera || cameras.length > 0;
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 gap-3" data-media-stage>
      {rail}
      <div className="relative flex min-h-0 min-w-0 flex-1 gap-3">
        {viewer}
        {secondary && (
          <aside
            aria-label="Secondary video feeds"
            className={
              'absolute bottom-3 right-3 z-10 flex max-h-[45%] w-36 flex-col gap-3 overflow-y-auto no-scrollbar rounded-2xl shadow-2xl sm:w-52 ' +
              (expert
                ? 'xl:static xl:max-h-none xl:w-[18%] xl:min-w-44 xl:max-w-64 xl:shrink-0 xl:border xl:border-border xl:bg-card xl:p-1.5'
                : '2xl:w-60')
            }
          >
            {sources.probe && (
              <MediaTile stream={sources.probe} title="Probe Camera" overlay muted />
            )}
            {cameras.map((item) => (
              <MediaTile
                key={item.peer.id}
                stream={item.stream}
                title={item.peer.name}
                overlay
                muted
              />
            ))}
            {sources.camera && <MediaTile stream={sources.camera} title="You" overlay muted />}
          </aside>
        )}
      </div>
    </div>
  );
}
