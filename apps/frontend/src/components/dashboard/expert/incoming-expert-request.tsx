import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, CircleAlert, Clock3, MessageSquare, UserRound, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { useHubAction } from '@/features/live-collaboration/hooks/use-hub-action';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { caseHref, DashboardSection, focusClass, SectionState } from '../dashboard-section';
import type { ExpertSectionProps, IncomingRequest } from './expert-dashboard.types';
import { PriorityBadge } from './expert-case-presentation';

function RequestCard({ item, now }: { item: IncomingRequest; now: number }) {
  const action = useHubAction(item);
  const seconds = Math.max(0, Math.ceil((new Date(item.expiresAt).getTime() - now) / 1000));
  const canRespond = item.canRespond && seconds > 0;
  return (
    <div className="rounded-xl border border-destructive/20 bg-destructive/[0.025] p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <StatusBadge variant="danger" size="sm">
          LIVE REQUEST
        </StatusBadge>
        <span className="flex items-center gap-1 text-xs tabular-nums text-destructive">
          <Clock3 aria-hidden className="size-3" />
          Expires in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
        </span>
      </div>
      <Link
        href={caseHref(item.workspaceId, item.caseId)}
        className={`rounded text-lg font-semibold ${focusClass}`}
      >
        {item.caseReference}
      </Link>
      <p className="mt-1 text-sm font-medium">{item.examination}</p>
      <div className="mt-2">
        <PriorityBadge priority={item.priority} />
      </div>
      {item.clinicalQuestion && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">
          {item.clinicalQuestion}
        </p>
      )}
      <div className="mt-4 space-y-2 text-xs leading-5 text-muted-foreground">
        <p className="flex gap-2">
          <Building2 aria-hidden className="mt-0.5 size-4 shrink-0" />
          {item.workspaceName}
        </p>
        <p className="flex gap-2">
          <UserRound aria-hidden className="mt-0.5 size-4 shrink-0" />
          Requested by {item.requesterName}
        </p>
        {item.message && (
          <p className="flex gap-2">
            <MessageSquare aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span className="whitespace-pre-wrap break-words">{item.message}</span>
          </p>
        )}
        <p>
          Requested{' '}
          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          disabled={action.isPending || !canRespond}
          onClick={() => action.mutate('declined')}
        >
          Decline
        </Button>
        <Button
          disabled={action.isPending || !canRespond}
          onClick={() => action.mutate('accepted')}
          leftIcon={<Video aria-hidden className="size-4" />}
        >
          {action.isPending ? 'Responding...' : 'Accept & Join'}
        </Button>
      </div>
      {action.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {collaborationError(action.error)}
        </p>
      )}
    </div>
  );
}

export function IncomingExpertRequest({ data, loading, failed, retry }: ExpertSectionProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const request = data?.incomingRequests?.find((item) => new Date(item.expiresAt).getTime() > now);
  return (
    <DashboardSection title="Live Expert Request" href="/dashboard/live-requests">
      <SectionState
        loading={loading}
        failed={failed || data?.incomingRequests === null}
        retry={retry}
        rows={3}
      >
        {request ? (
          <>
            <RequestCard key={request.id} item={request} now={now} />
            {(data?.metrics?.liveRequests ?? 0) > 1 && (
              <Link
                href="/dashboard/live-requests"
                className={`mt-3 inline-block rounded text-xs font-medium text-primary ${focusClass}`}
              >
                View all incoming requests &rarr;
              </Link>
            )}
          </>
        ) : (
          <p className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
            <CircleAlert aria-hidden className="size-4 text-primary" />
            No incoming expert requests.
          </p>
        )}
      </SectionState>
    </DashboardSection>
  );
}
