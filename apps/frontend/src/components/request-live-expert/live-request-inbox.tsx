'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { liveExpertApi } from './request-live-expert.adapter';
import { useLiveUpdates } from './use-live-updates';

export function LiveRequestInbox() {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace?.id);
  const params = useSearchParams();
  const workspaceId = params.get('workspace') || currentWorkspace;
  const client = useQueryClient();
  const router = useRouter();
  useLiveUpdates(workspaceId);
  const requests = useQuery({
    queryKey: ['live-request', workspaceId, 'incoming'],
    queryFn: () => liveExpertApi.incoming(workspaceId!),
    enabled: Boolean(workspaceId),
    refetchInterval: 5000,
  });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'accepted' | 'declined' }) =>
      liveExpertApi.respond(workspaceId!, id, status),
    onSuccess: (request) => {
      client.setQueryData(['live-request', workspaceId, request.id], request);
      if (request.status === 'accepted' && request.sessionId)
        router.push(`/dashboard/live-sessions/${request.sessionId}?workspace=${workspaceId}`);
    },
    onSettled: () => {
      void requests.refetch();
    },
  });
  if (requests.isPending) return <AppLoading message="Loading incoming requests..." />;
  const visible = (requests.data || []).filter(
    (request) => request.status === 'pending' || request.sessionStatus !== 'ENDED',
  );
  const responseError = isAxiosError<{ message?: string }>(respond.error)
    ? respond.error.response?.data.message
    : undefined;
  return (
    <section className="mx-auto w-full max-w-lg space-y-6 py-4 sm:py-8">
      <SectionHeader
        title="Live expert requests"
        description="Review requests sent to you and join accepted sessions."
      />
      {requests.isError ? (
        <EmptyState
          title="Unable to load requests"
          description="Please try again."
          action={<Button onClick={() => void requests.refetch()}>Try again</Button>}
        />
      ) : visible.length ? (
        visible.map((request) => (
          <Card key={request.id} variant="outline" className="space-y-4 p-5">
            <div>
              <p className="font-semibold">{request.caseTitle}</p>
              <p className="mt-1 text-xs text-muted-foreground">{request.caseReference}</p>
            </div>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Requested by</dt>
                <dd>{request.requesterName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Expertise needed</dt>
                <dd>{request.expertise}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Type of help</dt>
                <dd>
                  {request.requestType === 'guidance'
                    ? 'Expert guidance'
                    : request.requestType === 'second-opinion'
                      ? 'Second opinion'
                      : 'Reporting assistance'}
                </dd>
              </div>
              {request.message && (
                <div>
                  <dt className="text-muted-foreground">Message</dt>
                  <dd className="whitespace-pre-wrap break-words">{request.message}</dd>
                </div>
              )}
            </dl>
            {request.status === 'pending' ? (
              <div className="flex justify-between gap-3">
                <Button
                  variant="outline"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: request.id, status: 'declined' })}
                >
                  Decline
                </Button>
                <Button
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: request.id, status: 'accepted' })}
                >
                  Accept request
                </Button>
              </div>
            ) : (
              request.sessionId && (
                <Button asChild className="w-full">
                  <Link
                    href={`/dashboard/live-sessions/${request.sessionId}?workspace=${workspaceId}`}
                  >
                    Join Live Session
                  </Link>
                </Button>
              )
            )}
          </Card>
        ))
      ) : (
        <EmptyState
          title="No incoming requests"
          description="Requests from your workspace will appear here when someone asks for your help."
        />
      )}
      {respond.error && (
        <p role="alert" className="text-sm text-destructive">
          {responseError || 'Unable to respond. Please try again.'}
        </p>
      )}
      <Button asChild variant="outline">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </section>
  );
}
