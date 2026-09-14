'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { collaborationApi, watDate, watTime } from './collaboration.api';
import { useCollaborationUpdates } from './use-collaboration-updates';
export function CaseCollaborations({
  workspaceId,
  caseId,
  canSchedule = true,
}: {
  workspaceId: string;
  caseId: string;
  canSchedule?: boolean;
}) {
  useCollaborationUpdates(workspaceId);
  const query = useQuery({
    queryKey: ['collaborations', workspaceId, 'case', caseId],
    queryFn: () => collaborationApi.list(workspaceId, caseId),
    refetchInterval: 15000,
  });
  return (
    <Card variant="outline" className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Scheduled collaborations</h3>
        {canSchedule && (
          <Button asChild variant="outline" size="sm">
            <Link
              href={`/dashboard/cases/${caseId}/schedule-collaboration?workspace=${workspaceId}`}
            >
              <CalendarDays />
              Schedule Collaboration
            </Link>
          </Button>
        )}
      </div>
      {query.isPending ? (
        <p className="text-sm text-muted-foreground">Loading collaborations...</p>
      ) : query.isError ? (
        <p className="text-sm text-destructive">
          Unable to load requests.{' '}
          <Button variant="link" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </p>
      ) : query.data?.length ? (
        <ul className="divide-y divide-border">
          {query.data.map((request) => (
            <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">{request.expert.name}</p>
                <p className="text-xs text-muted-foreground">
                  {watDate(request.startsAt)} · {watTime(request.startsAt)} WAT
                </p>
                <Badge
                  variant={
                    request.status === 'accepted'
                      ? 'success'
                      : request.status === 'pending'
                        ? 'warning'
                        : 'ghost'
                  }
                  className="capitalize"
                >
                  {request.status === 'accepted' ? 'Confirmed' : request.status}
                </Badge>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link
                  href={`/dashboard/cases/${caseId}/schedule-collaboration?workspace=${workspaceId}&request=${request.id}`}
                >
                  View request
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Your collaboration requests for this case will appear here.
        </p>
      )}
    </Card>
  );
}
