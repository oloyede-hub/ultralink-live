'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { Weather } from '@/components/shared/weather/weather';
import { CollaborationCasePicker } from '@/components/clinical-cases/collaboration-case-picker';
import { InviteMemberDialog } from '@/components/onboarding/dialog/InviteMemberDialog';
import { OwnerMetrics } from '@/components/dashboard/owner/owner-metrics';
import {
  ActiveCollaborations,
  AttentionCases,
  TodaySchedule,
} from '@/components/dashboard/owner/operational-sections';
import {
  RecentClinicalCases,
  TeamOverview,
} from '@/components/dashboard/owner/recent-cases-and-team';
import { DashboardQuickActions } from '@/components/dashboard/owner/dashboard-quick-actions';
import { useOwnerDashboard } from '@/components/dashboard/owner/use-owner-dashboard';

function OwnerWorkspaceDashboard({
  workspaceId,
  workspaceName,
  role,
}: {
  workspaceId: string;
  workspaceName: string;
  role: string;
}) {
  const { data: user } = useCurrentUser();
  const query = useOwnerDashboard(workspaceId);
  const [picker, setPicker] = useState<'request-live-expert' | 'schedule-collaboration' | null>(
    null,
  );
  const [invite, setInvite] = useState(false);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const section = {
    workspaceId,
    data: query.data,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
  };
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting}
            {user?.firstName ? `, ${user.firstName}` : ''} <span aria-hidden>&#128075;</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium">{workspaceName}</p>
            <span aria-hidden className="text-muted-foreground">
              &bull;
            </span>
            <StatusBadge variant="success" dot={false} size="sm">
              {role}
            </StatusBadge>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Monitor clinical activity, manage your team and keep collaborations moving.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-5 lg:justify-end">
          <Weather />
          <Button asChild>
            <Link href="/dashboard/create-case">
              <Plus aria-hidden className="size-4" />
              Create Case
            </Link>
          </Button>
        </div>
      </header>
      {query.isError && query.data && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-amber-700">
          Updates are unavailable. Showing the last loaded data.
          <Button variant="link" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
      <OwnerMetrics
        metrics={query.data?.metrics ?? null}
        loading={query.isPending}
        failed={section.failed || query.data?.metrics === null}
        retry={section.retry}
      />
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ActiveCollaborations {...section} />
        <AttentionCases {...section} />
        <TodaySchedule {...section} />
      </div>
      <DashboardQuickActions
        onRequest={() => setPicker('request-live-expert')}
        onSchedule={() => setPicker('schedule-collaboration')}
        onInvite={() => setInvite(true)}
      />
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <RecentClinicalCases {...section} />
        <TeamOverview {...section} onInvite={() => setInvite(true)} />
      </div>
      {query.data && (
        <p className="text-xs text-muted-foreground">
          Today&apos;s workload uses WAT. Updated{' '}
          {new Date(query.data.generatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          . Refreshes every 30 seconds.
        </p>
      )}
      {picker && (
        <CollaborationCasePicker
          workspaceId={workspaceId}
          action={picker}
          onClose={() => setPicker(null)}
        />
      )}
      {invite && <InviteMemberDialog open={invite} onOpenChange={setInvite} />}
    </div>
  );
}

export function OwnerDashboard() {
  const { data } = useGetWorkspace();
  if (!data?.workspace || data.member?.role !== 'OWNER') return null;
  return (
    <OwnerWorkspaceDashboard
      key={data.workspace.id}
      workspaceId={data.workspace.id}
      workspaceName={data.workspace.name}
      role={data.member.role}
    />
  );
}
