import { Clock3, Radio, Wifi, Video } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Badge } from '@/components/ui/badge';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import type { NetworkStats } from '@/features/live-collaboration/types/media.types';
import { useSessionClock } from './use-session-clock';
export function SessionInfo({
  session,
  network,
}: {
  session: LiveSessionRoom;
  network: NetworkStats;
}) {
  const duration = useSessionClock(session.startedAt, session.endedAt);
  return (
    <Card variant="outline" size="sm">
      <h2 className="border-b border-border p-3 text-sm font-semibold">Session Info</h2>
      <dl className="space-y-4 p-4 text-xs">
        <div className="flex items-center gap-3">
          <Clock3 className="size-4 text-muted-foreground" />
          <dt className="flex-1 text-muted-foreground">Started at</dt>
          <dd>
            {session.startedAt
              ? new Date(session.startedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Not started'}
          </dd>
        </div>
        <div className="flex items-center gap-3">
          <Radio className="size-4 text-muted-foreground" />
          <dt className="flex-1 text-muted-foreground">Duration</dt>
          <dd className="tabular-nums">{duration}</dd>
        </div>
        <div className="flex items-center gap-3">
          <Wifi className="size-4 text-muted-foreground" />
          <dt className="flex-1 text-muted-foreground">Network</dt>
          <dd>
            <Badge
              size="sm"
              variant={network.quality === 'good' ? 'success' : 'ghost'}
              className="capitalize"
            >
              {network.quality}
            </Badge>
          </dd>
        </div>
        <div className="flex items-center gap-3">
          <Video className="size-4 text-muted-foreground" />
          <dt className="flex-1 text-muted-foreground">Recording</dt>
          <dd>
            <Badge size="sm" variant="ghost">
              Off
            </Badge>
          </dd>
        </div>
        {(network.latencyMs !== undefined || network.uploadKbps !== undefined) && (
          <div className="border-t border-border pt-3 text-muted-foreground">
            <dt>Media connection</dt>
            <dd className="mt-1">
              {network.uploadKbps !== undefined
                ? Math.round(network.uploadKbps) + ' kbps upload'
                : ''}
              {network.latencyMs !== undefined
                ? ' / ' + Math.round(network.latencyMs) + ' ms latency'
                : ''}
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
