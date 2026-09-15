import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { liveExpertApi } from '@/components/request-live-expert/request-live-expert.adapter';
import {
  collaborationApi,
  collaborationError,
} from '@/components/schedule-collaboration/collaboration.api';
import { caseHref, requestHref, roomHref, type HubItem } from './hub.api';
export function HubItemActions({ item }: { item: HubItem }) {
  const router = useRouter(),
    client = useQueryClient();
  const action = useMutation({
    mutationFn: async (choice: 'join' | 'accepted' | 'declined') => {
      if (choice === 'join') return collaborationApi.join(item.workspaceId, item.id);
      return item.kind === 'scheduled'
        ? collaborationApi.respond(item.workspaceId, item.id, choice)
        : liveExpertApi.respond(item.workspaceId, item.id, choice);
    },
    onSuccess: (result, choice) => {
      void client.invalidateQueries({ queryKey: ['collaboration-hub'] });
      void client.invalidateQueries({ queryKey: ['calendar'] });
      void client.invalidateQueries({ queryKey: ['collaborations'] });
      void client.invalidateQueries({ queryKey: ['live-request'] });
      if (
        result.sessionId &&
        (choice === 'join' || (choice === 'accepted' && item.kind === 'request'))
      )
        router.push(
          '/dashboard/live-sessions/' + result.sessionId + '?workspace=' + item.workspaceId,
        );
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: ['collaboration-hub'] });
    },
  });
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
