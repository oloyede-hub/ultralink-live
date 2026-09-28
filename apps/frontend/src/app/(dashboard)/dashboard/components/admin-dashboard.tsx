'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DashboardSection, SectionState } from '@/components/dashboard/dashboard-section';
import { AdminHeader } from '@/components/dashboard/admin/admin-header';
import { PlatformMetrics } from '@/components/dashboard/admin/platform-metrics';
import { PlatformActivityChart } from '@/components/dashboard/admin/platform-activity-chart';
import { DistributionChart } from '@/components/dashboard/admin/distribution-chart';
import {
  WorkspaceList,
  PlatformActivityFeed,
  TopWorkspaces,
} from '@/components/dashboard/admin/platform-lists';
import { SystemHealth } from '@/components/dashboard/admin/system-health';
import { useAdminQuery } from '@/components/dashboard/admin/use-admin-query';
import type { AdminDashboardDto, AdminRange } from '@/components/dashboard/admin/admin.types';
export function AdminDashboard() {
  const [range, setRange] = useState<AdminRange>({ range: '30' });
  const query = useAdminQuery<AdminDashboardDto>('/admin/dashboard', { ...range });
  const data = query.data;
  const shared = {
    loading: query.isPending,
    failed: query.isError && !data,
    retry: () => void query.refetch(),
  };
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <AdminHeader range={range} onRange={setRange} />
      {query.isError && (
        <div role="alert" className="text-sm text-destructive">
          {data
            ? 'Updates are unavailable. Showing the last loaded data.'
            : 'Unable to load the platform overview. Check the selected dates and try again.'}
          <Button variant="link" onClick={shared.retry}>
            Retry
          </Button>
        </div>
      )}
      <PlatformMetrics data={data} {...shared} />
      <p className="text-xs text-muted-foreground">
        {data ? `${data.range.from} to ${data.range.to} (UTC). ` : ''}Platform totals and current
        collaborations are all-time/current; charts and activity use the selected period.
      </p>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="order-1 min-w-0 md:col-span-2">
          <DashboardSection title="Platform Activity">
            <SectionState {...shared} failed={shared.failed || data?.activity === null} rows={3}>
              {data?.activity && <PlatformActivityChart items={data.activity} />}
            </SectionState>
          </DashboardSection>
        </div>
        <div className="order-5 min-w-0 xl:order-2">
          <DashboardSection title="Cases by Modality">
            <SectionState {...shared} failed={shared.failed || data?.modalityDistribution === null}>
              {data?.modalityDistribution && (
                <DistributionChart
                  items={data.modalityDistribution}
                  unit="Cases"
                  empty="No clinical case data available."
                />
              )}
            </SectionState>
          </DashboardSection>
        </div>
        <div className="order-3 min-w-0 md:col-span-2">
          <DashboardSection title="Recent Workspaces" href="/admin/workspaces">
            <SectionState
              {...shared}
              failed={shared.failed || data?.recentWorkspaces === null}
              rows={5}
            >
              {data?.recentWorkspaces && <WorkspaceList items={data.recentWorkspaces} />}
            </SectionState>
          </DashboardSection>
        </div>
        <div className="order-2 min-w-0 xl:order-4">
          <DashboardSection title="Recent Platform Activity" href="/admin/audit-logs">
            <SectionState
              {...shared}
              failed={shared.failed || data?.recentActivity === null}
              rows={5}
            >
              {data?.recentActivity && <PlatformActivityFeed items={data.recentActivity} />}
            </SectionState>
          </DashboardSection>
        </div>
        <div className="order-6 min-w-0 xl:order-5">
          <DashboardSection title="Workspace Memberships by Role">
            <SectionState
              {...shared}
              failed={shared.failed || data?.membershipRoleDistribution === null}
            >
              {data?.membershipRoleDistribution && (
                <DistributionChart
                  items={data.membershipRoleDistribution}
                  unit="Memberships"
                  empty="No workspace memberships yet."
                />
              )}
            </SectionState>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              One user may have several memberships and different roles across workspaces.
            </p>
          </DashboardSection>
        </div>
        <div className="order-4 min-w-0 xl:order-6">
          <SystemHealth />
        </div>
        <div className="order-7 min-w-0">
          <DashboardSection title="Top Workspaces by Cases" href="/admin/workspaces">
            <SectionState {...shared} failed={shared.failed || data?.topWorkspaces === null}>
              {data?.topWorkspaces && <TopWorkspaces items={data.topWorkspaces} />}
            </SectionState>
          </DashboardSection>
        </div>
      </div>
    </div>
  );
}
