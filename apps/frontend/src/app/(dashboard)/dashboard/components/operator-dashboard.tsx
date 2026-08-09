import * as React from 'react';

import {
  operatorMetrics,
  operatorNotifications,
  operatorQuickActions,
  uploadedFiles,
  waitingPatients,
  expertPresence,
} from '@/data/operator';

import { MetricCard } from '@/components/dashboard/metric-card';
import { ActionTile } from '@/components/dashboard/action-tile';
import { Widget } from '@/components/dashboard/widget';
import { ActivityItem } from '@/components/dashboard/activity-item';
import { PresenceItem } from '@/components/dashboard/presence-item';
import { NotificationItem } from '@/components/dashboard/notification-item';
import { FileItem } from '@/components/dashboard/file-item';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { greetUser } from '@/components/shared/weather/greetUsers';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { Card } from '@/components/shared/Card';

export function OperatorDashboard(): React.JSX.Element {
  const { data: user } = useCurrentUser();
  const { data: workspace, isLoading: workspaceLoading } = useGetWorkspace();

  const userName = `${user?.firstName} ${user?.lastName}`;
  const workspaceName = workspace?.workspace?.name;

  return (
    <DashboardLayout
      title={greetUser(userName)}
      description={
        workspaceName
          ? `Working in ${workspaceName}`
          : '12 patients are currently waiting for consultation.'
      }
      metrics={
        <>
          {operatorMetrics.map((metric) => (
            <MetricCard
              key={metric.operatorMetricId}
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
          {operatorQuickActions.map((action) => (
            <ActionTile
              key={action.operatorActionId}
              title={action.title}
              description={action.description}
              href={action.href}
              icon={<action.icon className="size-5" />}
            />
          ))}
        </>
      }
    >
      {/* Waiting Patients */}
      <Widget
        title="Waiting Patients"
        description="Patients awaiting assignment"
        className="xl:col-span-7"
      >
        <div className="space-y-3">
          {waitingPatients.map((patient) => (
            <ActivityItem
              key={patient.activityId}
              name={patient.name}
              description={patient.description}
              time={patient.time}
            />
          ))}
        </div>
      </Widget>

      <Widget
        title="Workspace Summary"
        description="Built from the backend workspace endpoint"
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
              <p className="text-sm text-muted-foreground">Workspace</p>
              <p className="mt-2 text-lg font-semibold">{workspace.workspace.name}</p>
            </Card>
            <Card variant="outline" className="p-4">
              <p className="text-sm text-muted-foreground">Your role</p>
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

      {/* Experts Online */}
      <Widget title="Experts Online" description="Available specialists" className="xl:col-span-5">
        <div className="space-y-3">
          {expertPresence.map((expert) => (
            <PresenceItem
              key={expert.presenceId}
              name={expert.name}
              role={expert.role}
              organization={expert.organization}
              status={expert.status}
            />
          ))}
        </div>
      </Widget>

      {/* Notifications */}
      <Widget title="Notifications" description="Recent platform events" className="xl:col-span-6">
        <div className="space-y-3">
          {operatorNotifications.map((notification) => (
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

      {/* Recent Uploads */}
      <Widget title="Recent Uploads" description="Latest medical imaging" className="xl:col-span-6">
        <div className="space-y-3">
          {uploadedFiles.map((file) => (
            <FileItem
              key={file.fileId}
              name={file.name}
              size={file.size}
              uploadedBy={file.uploadedBy}
              uploadedAt={file.uploadedAt}
            />
          ))}
        </div>
      </Widget>
    </DashboardLayout>
  );
}
