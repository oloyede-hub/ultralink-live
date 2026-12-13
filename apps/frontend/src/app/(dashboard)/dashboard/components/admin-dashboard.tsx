import * as React from 'react';

import {
  adminMetrics,
  adminQuickActions,
  hospitalActivity,
  onlineUsers,
  platformAlerts,
  auditLogs,
} from '@/data/dashboard-admin';

import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { MetricCard } from '@/components/dashboard/metric-card';
import { ActionTile } from '@/components/dashboard/action-tile';
import { Widget } from '@/components/dashboard/widget';
import { ActivityItem } from '@/components/dashboard/activity-item';
import { PresenceItem } from '@/components/dashboard/presence-item';
import { NotificationItem } from '@/components/dashboard/notification-item';
import { FileItem } from '@/components/dashboard/file-item';
import { greetUser } from '@/components/shared/weather/greetUsers';

export function AdminDashboard(): React.JSX.Element {
  const user = 'Administrator';
  return (
    <DashboardLayout
      title={greetUser(user)}
      description="Here's an overview of the UltraLink Live platform."
      metrics={
        <>
          {adminMetrics.map((metric) => (
            <MetricCard
              key={metric.adminMetricId}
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
          {adminQuickActions.map((action) => (
            <ActionTile
              key={action.adminActionId}
              title={action.title}
              description={action.description}
              href={action.href}
              icon={<action.icon className="size-5" />}
            />
          ))}
        </>
      }
    >
      {/* Hospital Activity */}
      <Widget
        title="Hospital Activity"
        description="Consultations across connected hospitals"
        className="xl:col-span-7"
      >
        <div className="space-y-3">
          {hospitalActivity.map((activity) => (
            <ActivityItem
              key={activity.activityId}
              name={activity.name}
              description={activity.description}
              time={activity.time}
            />
          ))}
        </div>
      </Widget>

      {/* Online Users */}
      <Widget
        title="Online Users"
        description="Current platform presence"
        className="xl:col-span-5"
      >
        <div className="space-y-3">
          {onlineUsers.map((user) => (
            <PresenceItem
              key={user.presenceId}
              name={user.name}
              role={user.role}
              organization={user.organization}
              status={user.status}
            />
          ))}
        </div>
      </Widget>

      {/* Platform Alerts */}
      <Widget title="Platform Alerts" description="System notifications" className="xl:col-span-6">
        <div className="space-y-3">
          {platformAlerts.map((alert) => (
            <NotificationItem
              key={alert.notificationId}
              title={alert.title}
              description={alert.description}
              time={alert.time}
              unread={alert.unread}
            />
          ))}
        </div>
      </Widget>

      {/* Audit Logs */}
      <Widget title="Audit Logs" description="Recent platform records" className="xl:col-span-6">
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <FileItem
              key={log.fileId}
              name={log.name}
              size={log.size}
              uploadedBy={log.uploadedBy}
              uploadedAt={log.uploadedAt}
            />
          ))}
        </div>
      </Widget>
    </DashboardLayout>
  );
}
