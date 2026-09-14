'use client';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner/loading-spiner';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import { assignmentApi, assignmentRoles, assignmentUrl } from './assignment.api';
import { ExpertIdentity } from './expert-identity';

export function CaseAssignments({ workspaceId, caseId }: { workspaceId: string; caseId: string }) {
  const userId = useAuthStore((state) => state.user?.id);
  const { canManage } = useCasePermissions(workspaceId);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['case-assignments', workspaceId, caseId],
    queryFn: () => assignmentApi.list(workspaceId, caseId),
    refetchInterval: 30_000,
  });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACCEPTED' | 'DECLINED' }) =>
      assignmentApi.respond(workspaceId, caseId, id, status),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['case-assignments', workspaceId, caseId] }),
        client.invalidateQueries({ queryKey: ['clinical-cases', workspaceId] }),
        client.invalidateQueries({ queryKey: ['clinical-case', workspaceId, caseId] }),
        client.invalidateQueries({ queryKey: ['collaboration-experts', workspaceId, caseId] }),
      ]),
  });
  return (
    <Card id="assignments" variant="outline" className="scroll-mt-6 space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Case assignments</h2>
        {canManage && (
          <Button asChild variant="outline" size="sm">
            <Link href={assignmentUrl(caseId, workspaceId)}>Assign Experts</Link>
          </Button>
        )}
      </div>
      {query.isPending ? (
        <LoadingSpinner />
      ) : query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Unable to load assignments.{' '}
          <Button variant="link" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </p>
      ) : !query.data.length ? (
        <p className="text-sm text-muted-foreground">No experts assigned yet.</p>
      ) : (
        <div className="divide-y divide-border">
          {query.data.map((record) => (
            <div key={record.id} className="space-y-3 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ExpertIdentity expert={record.expert} />
                <StatusBadge
                  variant={
                    record.status === 'ACCEPTED'
                      ? 'success'
                      : record.status === 'DECLINED'
                        ? 'danger'
                        : 'warning'
                  }
                  size="sm"
                >
                  {record.status.toLowerCase()}
                </StatusBadge>
              </div>
              <p className="text-sm text-primary">{assignmentRoles[record.role]}</p>
              {record.message && (
                <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                  {record.message}
                </p>
              )}
              {record.expert.userId === userId && record.status === 'PENDING' && (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: record.id, status: 'DECLINED' })}
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: record.id, status: 'ACCEPTED' })}
                  >
                    Accept assignment
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {respond.error && (
        <p role="alert" className="text-sm text-destructive">
          {collaborationError(respond.error)}
        </p>
      )}
    </Card>
  );
}
