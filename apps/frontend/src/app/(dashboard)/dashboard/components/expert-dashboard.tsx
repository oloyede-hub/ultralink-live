'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { ExpertDashboardHeader } from '@/components/dashboard/expert/expert-dashboard-header';
import { ExpertMetrics } from '@/components/dashboard/expert/expert-metrics';
import { IncomingExpertRequest } from '@/components/dashboard/expert/incoming-expert-request';
import {
  ExpertTodaySchedule,
  PendingReviews,
  RecentCollaborations,
} from '@/components/dashboard/expert/expert-work-sections';
import { ExpertAssignedCases } from '@/components/dashboard/expert/expert-assigned-cases';
import { useExpertDashboard } from '@/components/dashboard/expert/use-expert-dashboard';
import type { ExpertTab } from '@/components/dashboard/expert/expert-dashboard.types';

function ExpertWorkspaceDashboard({
  workspaceId,
  workspaceName,
  role,
}: {
  workspaceId: string;
  workspaceName: string;
  role: string;
}) {
  const { data: user } = useCurrentUser();
  const [tab, setTab] = useState<ExpertTab>('all');
  const [page, setPage] = useState(1);
  const query = useExpertDashboard(workspaceId, user?.id, tab, page);
  const section = {
    workspaceId,
    data: query.data,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
  };
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <ExpertDashboardHeader
        workspaceName={workspaceName}
        role={role}
        data={query.data}
        stale={query.isError}
      />
      {query.isError && query.data && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-amber-700">
          Updates are unavailable. Showing the last loaded worklist.
          <Button variant="link" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
      <ExpertMetrics {...section} />
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <IncomingExpertRequest {...section} />
        </div>
        <ExpertTodaySchedule {...section} />
        <PendingReviews {...section} />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <ExpertAssignedCases
          {...section}
          tab={tab}
          page={page}
          onTab={(next) => {
            setTab(next);
            setPage(1);
          }}
          onPage={setPage}
        />
        <RecentCollaborations {...section} />
      </div>
      {query.data && (
        <p className="text-xs text-muted-foreground">
          Today&apos;s schedule uses WAT. Updated{' '}
          {new Date(query.data.generatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          . Refreshes every 15 seconds.
        </p>
      )}
    </div>
  );
}
export function ExpertDashboard() {
  const { data } = useGetWorkspace();
  if (!data?.workspace || data.member?.role !== 'EXPERT') return null;
  return (
    <ExpertWorkspaceDashboard
      key={data.workspace.id}
      workspaceId={data.workspace.id}
      workspaceName={data.workspace.name}
      role={data.member.role}
    />
  );
}
