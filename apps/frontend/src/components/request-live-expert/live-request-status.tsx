import Link from 'next/link';
import { requestError as errorMessage } from '@/features/live-collaboration/lib/collaboration.utils';
import {
  ArrowRight,
  Check,
  Clock3,
  Send,
  Users,
  UserRound,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CaseSummary } from './request-cards';
import { useLiveRequestFlow } from '@/features/live-collaboration/hooks/use-live-request-flow';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function LiveRequestStatus({
  flow,
  clinicalCase,
  caseId,
}: {
  flow: ReturnType<typeof useLiveRequestFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const { requestQuery, workspaceId, cancel, resetRequest } = flow;
  const request = requestQuery.data;
  if (requestQuery.isPending) return <AppLoading message="Loading live request..." />;
  if (!request || request.caseId !== caseId)
    return (
      <EmptyState
        title="Request unavailable"
        description="This request could not be loaded for this case."
        action={<Button onClick={() => void requestQuery.refetch()}>Try again</Button>}
      />
    );
  const accepted = request.status === 'accepted';
  const pending = request.status === 'pending';
  const ended = request.sessionStatus === 'ENDED';
  return (
    <section className="mx-auto w-full max-w-lg space-y-6 py-4 sm:py-8">
      <header className="space-y-3 text-center">
        <IconContainer
          variant={accepted ? 'success' : pending ? 'primary' : 'secondary'}
          size="xl"
          className="mx-auto size-20 rounded-full [&>svg]:size-10"
        >
          {accepted ? <Check /> : pending ? <Send /> : <XCircle />}
        </IconContainer>
        <h1 className="text-2xl font-semibold">
          {accepted
            ? ended
              ? 'Session ended'
              : 'Expert Accepted!'
            : pending
              ? 'Request sent'
              : `Request ${request.status}`}
        </h1>
        <p className="text-sm text-muted-foreground">
          {accepted
            ? `${request.expert.name} has accepted your request.`
            : pending
              ? `Waiting for ${request.expert.name} to respond.`
              : 'You can choose another available expert.'}
        </p>
      </header>
      <CaseSummary clinicalCase={clinicalCase} />
      {accepted ? (
        <>
          <Card
            variant="outline"
            className="flex items-center gap-3 border-success/20 bg-success/5 p-4"
          >
            <IconContainer variant="success" size="lg">
              <MessageSquare />
            </IconContainer>
            <div>
              <p className="text-sm font-semibold">
                {ended ? 'This session has ended.' : 'Your live session is ready.'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ended
                  ? 'You can still view the conversation.'
                  : 'Join the session to start collaborating.'}
              </p>
            </div>
          </Card>
          {request.sessionId && (
            <Button asChild className="w-full" size="lg">
              <Link href={`/dashboard/live-sessions/${request.sessionId}?workspace=${workspaceId}`}>
                {ended ? 'View session' : 'Join Live Session'} <ArrowRight />
              </Link>
            </Button>
          )}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Session details</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <UserRound className="size-4" />
                Expert
              </dt>
              <dd>{request.expert.name}</dd>
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Clock3 className="size-4" />
                {request.sessionStatus === 'WAITING' ? 'Ready since' : 'Started'}
              </dt>
              <dd>
                {request.sessionStartedAt
                  ? new Date(request.sessionStartedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Not started'}
              </dd>
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Users className="size-4" />
                Participants
              </dt>
              <dd>
                <Badge variant={ended ? 'ghost' : 'success'}>{ended ? 'Ended' : 'Ready'}</Badge>
              </dd>
            </dl>
          </div>
        </>
      ) : pending ? (
        <Card variant="medical" className="space-y-3 p-4">
          <p className="text-sm">
            The expert can accept or decline. This request expires at{' '}
            {new Date(request.expiresAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            .
          </p>
          <Button variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending ? 'Cancelling...' : 'Cancel Request'}
          </Button>
          {cancel.error && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(cancel.error)}
            </p>
          )}
        </Card>
      ) : (
        <Button className="w-full" onClick={resetRequest}>
          Choose Another Expert
        </Button>
      )}
      <Button asChild variant="outline" className="w-full">
        <Link href={`/dashboard/cases/${caseId}`}>View Case Details</Link>
      </Button>
    </section>
  );
}
