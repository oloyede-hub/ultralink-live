'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Bell, CalendarCheck, Check, Info, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
import { CollaborationSummary } from './collaboration-summary';
import {
  collaborationApi,
  collaborationError,
  watTime,
  type Collaboration,
} from './collaboration.api';
export function CollaborationStatus({
  request,
  clinicalCase,
}: {
  request: Collaboration;
  clinicalCase: ClinicalCaseRecord;
}) {
  const userId = useAuthStore((state) => state.user?.id),
    client = useQueryClient(),
    router = useRouter();
  const expert = request.expert.userId === userId,
    accepted = request.status === 'accepted',
    pending = request.status === 'pending';
  const update = useMutation({
    mutationFn: (action: 'accepted' | 'declined' | 'cancel') =>
      action === 'cancel'
        ? collaborationApi.cancel(request.workspaceId, request.id)
        : collaborationApi.respond(request.workspaceId, request.id, action),
    onSuccess: (value) => {
      client.setQueryData(['collaborations', request.workspaceId, 'request', request.id], value);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['collaborations', request.workspaceId] });
    },
  });
  const calendar = useMutation({
    mutationFn: () => collaborationApi.calendar(request.workspaceId, request.id),
  });
  const join = useMutation({
    mutationFn: () => collaborationApi.join(request.workspaceId, request.id),
    onSuccess: ({ sessionId }) =>
      router.push(`/dashboard/live-sessions/${sessionId}?workspace=${request.workspaceId}`),
  });
  const error = update.error || calendar.error || join.error;
  return (
    <div className="space-y-6">
      <header className="space-y-4 text-center">
        <IconContainer
          variant={accepted ? 'success' : pending ? 'primary' : 'secondary'}
          size="xl"
          className="mx-auto size-24 rounded-full [&>svg]:size-12"
        >
          {accepted ? <Check /> : pending ? <Send /> : <XCircle />}
        </IconContainer>
        <h1 className="font-heading text-2xl font-semibold">
          {accepted
            ? 'Collaboration Confirmed!'
            : pending
              ? expert
                ? 'Collaboration Request'
                : 'Request Sent'
              : `Request ${request.status}`}
        </h1>
        <p className="text-sm text-muted-foreground">
          {accepted
            ? expert
              ? 'You have accepted this collaboration request.'
              : `${request.expert.name} has accepted your request.`
            : pending
              ? expert
                ? `${request.requesterName} would like to collaborate with you.`
                : 'Your collaboration request has been sent.'
              : 'You can choose another expert or time.'}
        </p>
      </header>
      {pending && !expert && (
        <ol className="py-3">
          {[
            ['Request sent', `${request.expert.name} has been notified.`],
            ['Expert notified', 'Waiting for response...'],
            [
              'Session will be confirmed',
              "You'll be notified when the expert accepts or declines this request.",
            ],
          ].map(([title, description], index) => (
            <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
              {index < 2 && (
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-7 h-full w-px bg-border"
                />
              )}
              <span
                className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2 ${index === 0 ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40 bg-background'}`}
              >
                {index === 0 && <Check className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <p className="text-sm font-semibold">{title}</p>
                  {index === 0 && (
                    <span className="text-xs text-muted-foreground">
                      {watTime(request.createdAt)}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {(accepted || expert) && (
        <CollaborationSummary
          startsAt={request.startsAt}
          expert={request.expert}
          clinicalCase={clinicalCase}
        />
      )}
      {expert && request.message && (
        <Card variant="outline" className="space-y-2 p-4">
          <p className="text-sm font-medium">Message from requester</p>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {request.message}
          </p>
        </Card>
      )}
      {pending && expert && (
        <div className="flex justify-between gap-3">
          <Button
            variant="outline"
            disabled={update.isPending}
            onClick={() => update.mutate('declined')}
          >
            Decline
          </Button>
          <Button disabled={update.isPending} onClick={() => update.mutate('accepted')}>
            {update.isPending ? 'Saving...' : 'Accept request'}
          </Button>
        </div>
      )}
      {pending && !expert && (
        <Card variant="medical" className="flex items-start gap-3 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <p className="text-sm leading-relaxed">
            You can view and manage this request from the case details page.
          </p>
        </Card>
      )}
      {accepted && (
        <>
          <Card
            variant="outline"
            className="flex items-center gap-3 border-success/20 bg-success/5 p-4"
          >
            <Bell className="size-6 shrink-0 text-success" />
            <p className="text-sm">
              An in-app reminder will be sent 15 minutes before the session.
            </p>
          </Card>
          <Button
            className="w-full"
            size="lg"
            disabled={calendar.isPending}
            onClick={() => calendar.mutate()}
            leftIcon={<CalendarCheck />}
          >
            {calendar.isPending ? 'Preparing calendar...' : 'Add to Calendar'}
          </Button>
          {request.canJoin && (
            <Button
              className="w-full"
              variant="outline"
              disabled={join.isPending}
              onClick={() => join.mutate()}
              rightIcon={<ArrowRight />}
            >
              {join.isPending
                ? 'Opening...'
                : request.sessionStatus === 'ENDED'
                  ? 'View Session'
                  : 'Join Session'}
            </Button>
          )}
          {!request.canJoin && !request.sessionId && (
            <p className="text-center text-xs text-muted-foreground">
              The session room opens 10 minutes before your scheduled time.
            </p>
          )}
        </>
      )}
      <Button asChild variant="outline" className="w-full" size="lg">
        <Link href={`/dashboard/cases/${request.caseId}?workspace=${request.workspaceId}`}>
          View Case {accepted && <ArrowRight />}
        </Link>
      </Button>
      {request.canCancel && !expert && (
        <Button
          variant="outline"
          className="w-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
          size="lg"
          disabled={update.isPending}
          onClick={() => update.mutate('cancel')}
        >
          <XCircle />
          {update.isPending ? 'Cancelling...' : 'Cancel Request'}
        </Button>
      )}
      {!pending && !accepted && !expert && (
        <Button asChild className="w-full">
          <Link
            href={`/dashboard/cases/${request.caseId}/schedule-collaboration?workspace=${request.workspaceId}`}
          >
            Schedule another collaboration
          </Link>
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {collaborationError(error)}
        </p>
      )}
    </div>
  );
}
