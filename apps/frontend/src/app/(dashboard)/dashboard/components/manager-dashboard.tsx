import * as React from 'react';

import { ActionTile } from '@/components/dashboard/action-tile';
import { ActivityItem } from '@/components/dashboard/activity-item';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { MetricCard } from '@/components/dashboard/metric-card';
import { PresenceItem } from '@/components/dashboard/presence-item';
import { Widget } from '@/components/dashboard/widget';
import { Card } from '@/components/shared/Card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { greetUser } from '@/components/shared/weather/greetUsers';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';

import {
  managerMetrics,
  managerQuickActions,
  managerTeamMembers,
  turnaroundStats,
  expertWorkload,
  unassignedCases,
} from '@/data/dashboard-manager';

type StatusBadgeVariant = 'neutral' | 'warning' | 'primary' | 'success' | 'danger' | 'info';

const priorityVariant = (priority: string): StatusBadgeVariant => {
  switch (priority.toLowerCase()) {
    case 'urgent':
      return 'danger';
    case 'high':
      return 'warning';
    case 'normal':
      return 'primary';
    default:
      return 'neutral';
  }
};

export function ManagerDashboard(): React.JSX.Element {
  const { data: user } = useCurrentUser();
  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace();

  const fullName = `${user?.firstName} ${user?.lastName}`;
  const workspaceName = workspace?.workspace?.name;
  const workspaceRole = workspace?.member?.role;

  return (
    <DashboardLayout
      title={greetUser(fullName)}
      description={
        workspaceName ? `Managing ${workspaceName} workspace.` : 'What needs attention right now?'
      }
      metrics={
        <>
          {managerMetrics.map((metric) => (
            <MetricCard
              key={metric.managerMetricId}
              title={metric.title}
              value={metric.value}
              subtitle={metric.subtitle}
              icon={<metric.icon className="size-5" />}
              trend={metric.trend}
              data={metric.data}
            />
          ))}
        </>
      }
      actions={
        <>
          {managerQuickActions.map((action) => (
            <ActionTile
              key={action.managerActionId}
              title={action.title}
              description={action.description}
              href={action.href}
              icon={<action.icon className="size-5" />}
            />
          ))}
        </>
      }
    >
      <Widget
        title="Workspace Summary"
        description="Data loaded from the backend workspace endpoint"
        className="xl:col-span-7"
      >
        {workspaceLoading ? (
          <EmptyState
            title="Loading workspace"
            description="Fetching your workspace details from the backend."
          />
        ) : workspace?.workspace ? (
          <div className="grid gap-4">
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Workspace</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.name}</p>
              <p className="text-xs text-muted-foreground">{workspace.workspace.slug}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Your Role</p>
              <p className="mt-2 text-lg font-semibold">{workspaceRole ?? 'N/A'}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Workspace Owner</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.ownerId}</p>
            </Card>
          </div>
        ) : (
          <EmptyState
            title="Workspace data unavailable"
            description="We couldn't load workspace details from the backend."
          />
        )}
      </Widget>

      <Widget
        title="Unassigned Cases"
        description="Cases waiting for expert assignment"
        className="xl:col-span-7"
      >
        <div className="space-y-4">
          {unassignedCases.map((item) => (
            <Card key={item.caseId} variant="outline" className="p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge variant={priorityVariant(item.priority)}>
                    {item.priority}
                  </StatusBadge>
                  <span className="text-xs text-muted-foreground">Assign Expert</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Widget>

      <Widget
        title="Expert Workload"
        description="Active cases by expert"
        className="xl:col-span-5"
      >
        <div className="space-y-3">
          {expertWorkload.map((item) => (
            <Card key={item.workloadId} variant="outline" className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted-foreground">{item.note}</p>
                </div>
                <span className="text-sm font-semibold">{item.active} active</span>
              </div>
            </Card>
          ))}
        </div>
      </Widget>

      <Widget
        title="Turnaround Monitoring"
        description="Average response times"
        className="xl:col-span-6"
      >
        <div className="space-y-6">
          <div className="rounded-2xl border border-border p-5">
            <p className="text-sm text-muted-foreground">Today</p>
            <p className="mt-3 text-3xl font-semibold">{turnaroundStats.today}</p>
          </div>
          <div className="rounded-2xl border border-border p-5">
            <p className="text-sm text-muted-foreground">This week</p>
            <p className="mt-3 text-3xl font-semibold">{turnaroundStats.week}</p>
          </div>
          <div className="rounded-2xl border border-border p-5">
            <p className="text-sm text-muted-foreground">Cases exceeding target</p>
            <p className="mt-3 text-3xl font-semibold">{turnaroundStats.exceedingTarget}</p>
          </div>
        </div>
      </Widget>

      <Widget
        title="Team Management"
        description="Members you can manage today"
        className="xl:col-span-6"
      >
        <div className="space-y-3">
          {managerTeamMembers.map((member) => (
            <PresenceItem
              key={member.memberId}
              name={member.name}
              role={member.role}
              organization={member.organization}
              status={member.status}
            />
          ))}
        </div>
      </Widget>

      <Widget
        title="Recent Activity"
        description="Operational changes and status updates"
        className="xl:col-span-12"
      >
        <div className="space-y-3">
          <ActivityItem name="Operator" description="assigned case #1023" time="12 mins ago" />
          <ActivityItem
            name="Dr. Fatima"
            description="marked case #1019 as urgent"
            time="35 mins ago"
          />
          <ActivityItem
            name="System"
            description="4 cases are exceeding target turnaround time"
            time="1 hour ago"
          />
        </div>
      </Widget>
    </DashboardLayout>
  );
}
