import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { useHubAction } from '@/features/live-collaboration/hooks/use-hub-action';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import type { HubItem } from '@/features/live-collaboration/types/hub.types';
import { roomHref } from '@/components/collaboration-hub/hub.utils';
export function ScheduleAction({ item }: { item: HubItem }) {
  const action = useHubAction(item);
  if (!item.canJoin)
    return (
      <StatusBadge dot={false} size="sm" variant={item.status === 'ENDED' ? 'success' : 'warning'}>
        {item.status === 'ENDED'
          ? 'Completed'
          : item.status === 'PENDING'
            ? 'Pending confirmation'
            : item.status === 'ACTIVE'
              ? 'Live'
              : 'Scheduled'}
      </StatusBadge>
    );
  return (
    <div className="space-y-2">
      {item.kind === 'session' ? (
        <Button asChild size="sm" variant="outline">
          <Link href={roomHref(item)}>Join</Link>
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={action.isPending}
          onClick={() => action.mutate('join')}
        >
          {action.isPending ? 'Joining...' : 'Join'}
        </Button>
      )}
      {action.error && (
        <p role="alert" className="max-w-48 text-xs text-destructive">
          {collaborationError(action.error)}
        </p>
      )}
    </div>
  );
}
