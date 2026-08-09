import * as React from 'react';

import { ActionTile } from '@/components/dashboard/action-tile';
import { ActivityItem } from '@/components/dashboard/activity-item';
import { Card } from '@/components/shared/Card';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { MetricCard } from '@/components/dashboard/metric-card';
import { Widget } from '@/components/dashboard/widget';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { greetUser } from '@/components/shared/weather/greetUsers';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';

import {
  ownerMetrics,
  ownerQuickActions,
  ownerRecentActivity,
  ownerTeamTotals,
  ownerTeamWorkload,
  ownerWorkflowStages,
} from '@/data/dashboard-owner';

export function OwnerDashboard(): React.JSX.Element {
  const { data: user } = useCurrentUser();
  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace();

  const userName = user ? `${user.firstName} ${user.lastName}` : 'Sodiq';
  const workspaceName = workspace?.workspace?.name;
  const workspaceRole = workspace?.member?.role;

  return (
    <DashboardLayout
      title={greetUser(userName)}
      description={
        workspaceName
          ? `Managing workspace ${workspaceName}.`
          : "Here's what's happening in your workspace."
      }
      metrics={
        <>
          {ownerMetrics.map((metric) => (
            <MetricCard
              key={metric.ownerMetricId}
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
          {ownerQuickActions.map((action) => (
            <ActionTile
              key={action.ownerActionId}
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
        title="Workspace Overview"
        description="Workspace data from backend"
        className="xl:col-span-12"
      >
        {workspaceLoading ? (
          <EmptyState
            title="Loading workspace..."
            description="Fetching workspace details from the backend."
          />
        ) : workspace?.workspace ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Workspace</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.name}</p>
              <p className="text-xs text-muted-foreground">{workspace.workspace.slug}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Owner ID</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.ownerId ?? 'N/A'}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Your Role</p>
              <p className="mt-2 text-lg font-semibold">{workspaceRole ?? 'N/A'}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Members</p>
              <p className="mt-2 text-lg font-semibold">Data pending</p>
            </Card>
          </div>
        ) : (
          <EmptyState
            title="Workspace not available"
            description="We couldn't load your workspace details right now."
          />
        )}
      </Widget>

      <Widget
        title="Case Workflow"
        description="Incoming → Assigned → In Review → Reported → Completed"
        className="xl:col-span-7"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {ownerWorkflowStages.map((stage) => (
              <Card key={stage.workflowId} variant="outline" className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{stage.stage}</p>
                    <p className="mt-2 text-3xl font-semibold">{stage.value}</p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground/80">
                    {stage.progress}%
                  </span>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${stage.progress}%` }}
                  />
                </div>
              </Card>
            ))}
          </div>

          <p className="text-sm text-muted-foreground">
            The workflow view highlights where the case flow is slowing down so you can act early.
          </p>
        </div>
      </Widget>

      <Widget
        title="Team Overview"
        description="Active specialists and workload"
        className="xl:col-span-5"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Experts</p>
              <p className="mt-2 text-3xl font-semibold">{ownerTeamTotals.experts}</p>
            </div>
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Operators</p>
              <p className="mt-2 text-3xl font-semibold">{ownerTeamTotals.operators}</p>
            </div>
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Active</p>
              <p className="mt-2 text-3xl font-semibold">{ownerTeamTotals.active}</p>
            </div>
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Offline</p>
              <p className="mt-2 text-3xl font-semibold">{ownerTeamTotals.offline}</p>
            </div>
          </div>

          <div className="space-y-3">
            {ownerTeamWorkload.map((member) => (
              <Card key={member.memberId} variant="outline" className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-sm text-muted-foreground">{member.role}</p>
                  </div>
                  <p className="text-sm font-semibold text-foreground/90">{member.cases} cases</p>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${member.capacity}%` }}
                  />
                </div>
              </Card>
            ))}
          </div>
        </div>
      </Widget>

      <Widget
        title="Recent Activity"
        description="Workspace audit trail"
        className="xl:col-span-12"
      >
        <div className="space-y-3">
          {ownerRecentActivity.map((activity) => (
            <ActivityItem
              key={activity.activityId}
              name={activity.name}
              description={activity.description}
              time={activity.time}
            />
          ))}
        </div>
      </Widget>
    </DashboardLayout>
  );
}
