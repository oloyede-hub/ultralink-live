import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Video, ExternalLink } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { collaborationApi } from '@/features/live-collaboration/api/scheduling.api';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { type CalendarEvent, eventTypes, eventStatuses } from './calendar.api';
import { dateLabel, timeLabel } from './calendar-dates';

export function CalendarEventDialog({
  event,
  timezone,
  onClose,
}: {
  event: CalendarEvent;
  timezone: string;
  onClose: () => void;
}) {
  const router = useRouter(),
    client = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const action = useMutation({
    mutationFn: async (kind: 'join' | 'cancel') => {
      if (kind === 'cancel') {
        if (!event.canCancel || !event.collaborationId) return;
        await collaborationApi.cancel(event.workspaceId, event.collaborationId);
        await client.invalidateQueries({ queryKey: ['calendar', event.workspaceId] });
        await client.invalidateQueries({ queryKey: ['collaborations', event.workspaceId] });
        onClose();
      } else if (event.canJoin) {
        const sessionId = event.collaborationId
          ? (await collaborationApi.join(event.workspaceId, event.collaborationId)).sessionId
          : event.sessionId;
        if (sessionId)
          router.push(`/dashboard/live-sessions/${sessionId}?workspace=${event.workspaceId}`);
      }
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !action.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{event.title}</DialogTitle>
          <DialogDescription>{eventTypes[event.type]}</DialogDescription>
        </DialogHeader>
        <Badge variant={event.status === 'pending' ? 'warning' : 'ghost'} className="w-fit">
          {eventStatuses[event.status] || event.status}
        </Badge>
        <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">Date</dt>
          <dd>{dateLabel(event.startAt, timezone)}</dd>
          <dt className="text-muted-foreground">Time</dt>
          <dd>
            {timeLabel(event.startAt, timezone)} –{' '}
            {event.endAt
              ? `${dateLabel(event.endAt, timezone)} ${timeLabel(event.endAt, timezone)}`
              : 'Ongoing'}
            <span className="block text-xs text-muted-foreground">{timezone}</span>
          </dd>
          <dt className="text-muted-foreground">Clinical case</dt>
          <dd>
            {event.caseTitle}
            <span className="block text-xs text-muted-foreground">{event.caseReference}</span>
          </dd>
          <dt className="text-muted-foreground">Created by</dt>
          <dd>{event.createdBy.name}</dd>
        </dl>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Participants</h3>
          {event.participants.map((participant) => (
            <div key={participant.id} className="flex items-center gap-2 text-sm">
              <Avatar className="size-8">
                <AvatarImage src={participant.avatarUrl || undefined} />
                <AvatarFallback>{participant.name.slice(0, 1)}</AvatarFallback>
              </Avatar>
              <span>
                {participant.name}
                {event.assignedUserIds.includes(participant.id) && (
                  <span className="block text-xs text-muted-foreground">Assigned participant</span>
                )}
              </span>
            </div>
          ))}
        </div>
        {event.message && (
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Message / notes</h3>
            <p className="whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{event.message}</p>
          </div>
        )}
        {action.error && (
          <p role="alert" className="text-sm text-destructive">
            {collaborationError(action.error)}
          </p>
        )}
        {confirmCancel ? (
          <div className="space-y-3 rounded-lg border border-destructive/30 p-3">
            <p className="text-sm">
              Cancel this collaboration request? The expert will be notified.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={action.isPending}
                onClick={() => setConfirmCancel(false)}
              >
                Keep request
              </Button>
              <Button
                variant="destructive"
                disabled={action.isPending}
                onClick={() => action.mutate('cancel')}
              >
                Confirm cancellation
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/dashboard/cases/${event.caseId}?workspace=${event.workspaceId}`}>
                View Case
              </Link>
            </Button>
            {event.canManageRequest && event.collaborationId && (
              <Button asChild variant="outline" leftIcon={<ExternalLink />}>
                <Link
                  href={`/dashboard/cases/${event.caseId}/schedule-collaboration?workspace=${event.workspaceId}&request=${event.collaborationId}`}
                >
                  View Request
                </Link>
              </Button>
            )}
            {event.canJoin && (
              <Button
                leftIcon={<Video />}
                disabled={action.isPending}
                onClick={() => action.mutate('join')}
              >
                Join Live Session
              </Button>
            )}
            {event.canCancel && (
              <Button
                variant="ghost"
                className="text-destructive"
                onClick={() => setConfirmCancel(true)}
              >
                Cancel Request
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
