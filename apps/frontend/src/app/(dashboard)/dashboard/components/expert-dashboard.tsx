import * as React from 'react';

import { ActionTile } from '@/components/dashboard/action-tile';
import { ActivityItem } from '@/components/dashboard/activity-item';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { MetricCard } from '@/components/dashboard/metric-card';
import { NotificationItem } from '@/components/dashboard/notification-item';
import { Widget } from '@/components/dashboard/widget';

import { Card } from '@/components/shared/Card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';

import {
  aiSuggestions,
  expertMetrics,
  expertQuickActions,
  notifications,
  recentActivities,
  upcomingConsultations,
} from '@/data/expert';
import { greetUser } from '@/components/shared/weather/greetUsers';

export function ExpertDashboard(): React.JSX.Element {
  const { data: user } = useCurrentUser();
  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace();

  const userName = `${user?.firstName} ${user?.lastName}`;
  const workspaceName = workspace?.workspace?.name;

  return (
    <DashboardLayout
      title={greetUser(userName)}
      description={
        workspaceName ? `Workspace: ${workspaceName}` : 'You have 4 consultations scheduled today.'
      }
      metrics={
        <>
          {expertMetrics.map((metric) => (
            <MetricCard
              key={metric.metricId}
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
          {expertQuickActions.map((action) => (
            <ActionTile
              key={action.actionId}
              title={action.title}
              description={action.description}
              href={action.href}
              icon={<action.icon className="size-5" />}
            />
          ))}
        </>
      }
    >
      {/* Upcoming Consultations */}
      <Widget
        title="Upcoming Consultations"
        description="Today's schedule"
        className="xl:col-span-7"
      >
        <div className="space-y-3">
          {upcomingConsultations.map((consultation) => (
            <ActivityItem
              key={consultation.consultationId}
              name={consultation.name}
              description={consultation.description}
              time={consultation.time}
            />
          ))}
        </div>
      </Widget>

      <Widget
        title="Workspace Summary"
        description="Loaded from backend workspace endpoint"
        className="xl:col-span-5"
      >
        {workspaceLoading ? (
          <EmptyState
            title="Loading workspace"
            description="Fetching workspace details from the backend."
          />
        ) : workspace?.workspace ? (
          <div className="space-y-4">
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Workspace name</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.name}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Workspace slug</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.slug}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Your workspace role</p>
              <p className="mt-2 text-lg font-semibold">{workspace.member?.role ?? 'Unknown'}</p>
            </Card>
          </div>
        ) : (
          <EmptyState
            title="Workspace unavailable"
            description="Could not load workspace details from the backend."
          />
        )}
      </Widget>

      {/* Notifications */}
      <Widget title="Notifications" description="Latest updates" className="xl:col-span-5">
        <div className="space-y-3">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.notificationId}
              title={notification.title}
              description={notification.description}
              time={notification.time}
              unread={notification.unread}
            />
          ))}
        </div>
      </Widget>

      {/* Recent Activity */}
      <Widget title="Recent Activity" description="Latest actions" className="xl:col-span-7">
        <div className="space-y-3">
          {recentActivities.map((activity) => (
            <ActivityItem
              key={activity.activityId}
              name={activity.name}
              description={activity.description}
              time={activity.time}
            />
          ))}
        </div>
      </Widget>

      {/* AI Suggestions */}
      <Widget
        title="AI Suggestions"
        description="Review before confirming diagnosis"
        className="xl:col-span-5"
      >
        <div className="space-y-4">
          {aiSuggestions.map((suggestion) => (
            <Card key={suggestion.suggestionId} variant="medical" className="p-4">
              <h4 className="font-semibold">{suggestion.title}</h4>

              <p className="mt-2 text-sm text-muted-foreground">{suggestion.description}</p>
            </Card>
          ))}
        </div>
      </Widget>
    </DashboardLayout>
  );
}
