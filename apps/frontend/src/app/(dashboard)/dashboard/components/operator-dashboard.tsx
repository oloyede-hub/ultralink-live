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
import { greetUser } from '@/components/shared/weather/greetUsers';

export function OperatorDashboard(): React.JSX.Element {
  const user = 'Sarah';

  return (
    <DashboardLayout
      title={greetUser(user)}
      description="12 patients are currently waiting for consultation."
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
