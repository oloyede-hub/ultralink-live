'use client';
import { useState } from 'react';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { Button } from '@/components/ui/button';
import { CollaborationCasePicker } from '@/components/clinical-cases/collaboration-case-picker';
import { OperatorDashboardHeader } from '@/components/dashboard/operator/operator-dashboard-header';
import { OperatorMetrics } from '@/components/dashboard/operator/operator-metrics';
import { ExpertAssistanceHero } from '@/components/dashboard/operator/expert-assistance-hero';
import { OperatorCaseWorklist } from '@/components/dashboard/operator/operator-case-worklist';
import { UpcomingCollaborations } from '@/components/dashboard/operator/upcoming-collaborations';
import { AvailableExperts } from '@/components/dashboard/operator/available-experts';
import { useOperatorDashboard } from '@/components/dashboard/operator/use-operator-dashboard';
import {
  operatorTabs,
  type OperatorTab,
} from '@/components/dashboard/operator/operator-dashboard.types';
function OperatorWorkspaceDashboard({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const { data: user } = useCurrentUser();
  const [tab, setTab] = useState<OperatorTab>('all'),
    [page, setPage] = useState(1),
    [picker, setPicker] = useState<{ expertId?: string } | null>(null);
  const query = useOperatorDashboard(workspaceId, user?.id, tab, page);
  const section = {
    data: query.data,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
  };
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <OperatorDashboardHeader workspaceName={workspaceName} />
      {query.isError && query.data && (
        <div role="alert" className="text-sm text-amber-700">
          Updates are unavailable. Showing the last loaded data.
          <Button variant="link" onClick={section.retry}>
            Retry
          </Button>
        </div>
      )}
      <OperatorMetrics {...section} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]">
        <div className="min-w-0 space-y-4">
          <ExpertAssistanceHero onRequest={() => setPicker({})} />
          <OperatorCaseWorklist
            {...section}
            title="My Cases"
            workspaceId={workspaceId}
            worklist={query.data?.cases}
            tabs={operatorTabs}
            tab={tab}
            page={page}
            onTab={(value) => {
              setTab(value);
              setPage(1);
            }}
            onPage={setPage}
          />
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1">
          <UpcomingCollaborations {...section} />
          <AvailableExperts {...section} onRequest={(expertId) => setPicker({ expertId })} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Today&apos;s workload uses WAT. Refreshes every 15 seconds.
      </p>
      {picker && (
        <CollaborationCasePicker
          workspaceId={workspaceId}
          action="request-live-expert"
          expertId={picker.expertId}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
export function OperatorDashboard() {
  const { data } = useGetWorkspace();
  if (!data?.workspace || data.member?.role !== 'OPERATOR') return null;
  return (
    <OperatorWorkspaceDashboard
      key={data.workspace.id}
      workspaceId={data.workspace.id}
      workspaceName={data.workspace.name}
    />
  );
}
