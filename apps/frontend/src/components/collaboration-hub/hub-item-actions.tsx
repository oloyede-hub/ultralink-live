import Link from 'next/link';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useHubAction } from '@/features/live-collaboration/hooks/use-hub-action';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { caseHref, requestHref, roomHref, type HubItem } from './hub.utils';
export function HubItemActions({ item }: { item: HubItem }) {
  const action = useHubAction(item);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link
            href={
              item.kind === 'session'
                ? item.canViewSession && item.status === 'ENDED'
                  ? roomHref(item)
                  : caseHref(item)
                : requestHref(item)
            }
          >
            {item.canRespond ? 'Review' : 'View'}
          </Link>
        </Button>
        {item.canJoin &&
          (item.kind === 'session' ? (
            <Button asChild size="sm" className="flex-1">
              <Link href={roomHref(item)}>
                {item.status === 'ACTIVE' ? 'Rejoin Session' : 'Join Session'}
                <Video className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              leftIcon={<Video className="size-4" />}
              disabled={action.isPending}
              onClick={() => action.mutate('join')}
            >
              Join
            </Button>
          ))}
        {item.canRespond && (
          <>
            <Button size="sm" disabled={action.isPending} onClick={() => action.mutate('accepted')}>
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={action.isPending}
              onClick={() => action.mutate('declined')}
            >
              Decline
            </Button>
          </>
        )}
      </div>
      {action.error && (
        <p role="alert" className="text-xs text-destructive">
          {collaborationError(action.error)}
        </p>
      )}
    </div>
  );
}
