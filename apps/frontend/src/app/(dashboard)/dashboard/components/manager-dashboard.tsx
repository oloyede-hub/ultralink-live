'use client';
import { useState } from 'react';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { Button } from '@/components/ui/button';
import { CollaborationCasePicker } from '@/components/clinical-cases/collaboration-case-picker';
import { InviteMemberDialog } from '@/components/onboarding/dialog/InviteMemberDialog';
import { ClinicalDashboardHeader } from '@/components/dashboard/clinical-dashboard-header';
import { DashboardWorklist } from '@/components/dashboard/dashboard-worklist';
import {
  AttentionCases,
  ActiveCollaborations,
  TodaySchedule,
} from '@/components/dashboard/owner/operational-sections';
import { TeamOverview } from '@/components/dashboard/owner/recent-cases-and-team';
import { DashboardQuickActions } from '@/components/dashboard/owner/dashboard-quick-actions';
import { ManagerMetrics } from '@/components/dashboard/manager/manager-metrics';
import { useManagerDashboard } from '@/components/dashboard/manager/use-manager-dashboard';
import {
  managerTabs,
  type ManagerTab,
} from '@/components/dashboard/manager/manager-dashboard.types';
function ManagerWorkspaceDashboard({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const { data: user } = useCurrentUser();
  const [tab, setTab] = useState<ManagerTab>('all'),
    [page, setPage] = useState(1),
    [picker, setPicker] = useState<'assign' | 'schedule-collaboration' | null>(null),
    [invite, setInvite] = useState(false);
  const query = useManagerDashboard(workspaceId, user?.id, tab, page);
  const section = {
    workspaceId,
    data: query.data,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
  };
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <ClinicalDashboardHeader
        workspaceName={workspaceName}
        role="MANAGER"
        description="Coordinate today's cases, experts and team to keep collaborations moving smoothly."
      />
      {query.isError && query.data && (
        <div role="alert" className="text-sm text-amber-700">
          Updates are unavailable. Showing the last loaded data.
          <Button variant="link" onClick={section.retry}>
            Retry
          </Button>
        </div>
      )}
      <ManagerMetrics {...section} />
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="order-1">
          <AttentionCases {...section} />
        </div>
        <div className="order-2">
          <ActiveCollaborations {...section} />
        </div>
        <div className="order-6 md:col-span-2 xl:order-3 xl:col-span-1">
          <TeamOverview {...section} onInvite={() => setInvite(true)} />
        </div>
        <div className="order-3 md:col-span-2 xl:order-4 xl:col-span-3">
          <DashboardQuickActions
            onAssign={() => setPicker('assign')}
            onSchedule={() => setPicker('schedule-collaboration')}
            onInvite={() => setInvite(true)}
          />
        </div>
        <div className="order-5 min-w-0 md:col-span-2 xl:order-5">
          <DashboardWorklist
            {...section}
            title="Recent & Unassigned Cases"
            worklist={query.data?.cases}
            tabs={managerTabs}
            tab={tab}
            page={page}
            assignment
            onTab={(value) => {
              setTab(value);
              setPage(1);
            }}
            onPage={setPage}
          />
        </div>
        <div className="order-4 md:col-span-2 xl:order-6 xl:col-span-1">
          <TodaySchedule {...section} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Today&apos;s schedule uses WAT. Refreshes every 15 seconds.
      </p>
      {picker && (
        <CollaborationCasePicker
          workspaceId={workspaceId}
          action={picker}
          onClose={() => setPicker(null)}
        />
      )}
      {invite && <InviteMemberDialog open onOpenChange={setInvite} />}
    </div>
  );
}
export function ManagerDashboard() {
  const { data } = useGetWorkspace();
  if (!data?.workspace || data.member?.role !== 'MANAGER') return null;
  return (
    <ManagerWorkspaceDashboard
      key={data.workspace.id}
      workspaceId={data.workspace.id}
      workspaceName={data.workspace.name}
    />
  );
}
