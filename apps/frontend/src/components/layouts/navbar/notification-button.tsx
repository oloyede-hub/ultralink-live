'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, CheckCheck, Loader2, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import type { Notification, NotificationType } from '@/features/notifications/types';

type NotificationFilter = 'all' | 'invites' | 'cases' | 'system';

const filters: { label: string; value: NotificationFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Invites', value: 'invites' },
  { label: 'Cases', value: 'cases' },
  { label: 'System', value: 'system' },
];

function getNotificationFilter(type: NotificationType): NotificationFilter {
  if (type === 'WORKSPACE_INVITATION' || type === 'LIVE_SESSION_INVITATION') {
    return 'invites';
  }

  if (type.startsWith('CASE_') || type.startsWith('NEW_CASE_')) {
    return 'cases';
  }

  return 'system';
}

function getNotificationBadge(notification: Notification) {
  if (getNotificationFilter(notification.type) === 'invites') {
    return { label: 'Invite', variant: 'primary' as const };
  }

  if (getNotificationFilter(notification.type) === 'cases') {
    return { label: 'Case', variant: 'warning' as const };
  }

  return { label: 'System', variant: 'ghost' as const };
}

function formatNotificationDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

export default function NotificationButton() {
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    isMarkingAllRead,
    clearHistory,
    isClearingHistory,
  } = useNotifications();
  const router = useRouter();
  const visibleNotifications = notifications.filter(
    (notification) =>
      activeFilter === 'all' || getNotificationFilter(notification.type) === activeFilter,
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <BellRing className="size-5" />

          {unreadCount > 0 && (
            <span
              aria-label={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
              className="absolute right-2 top-2 size-2 rounded-full bg-destructive"
            />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(25rem,calc(100vw-2rem))] overflow-hidden p-0">
        <PopoverHeader className="border-b px-4 pb-2 pt-3">
          <div className="flex items-center justify-between gap-3">
            <PopoverTitle className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-info" />
              Notifications
              <Badge variant="primary" size="sm">
                {unreadCount} new
              </Badge>
            </PopoverTitle>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => markAllAsRead()}
              disabled={isMarkingAllRead || unreadCount === 0}
              aria-label="Mark all notifications as read"
            >
              {isMarkingAllRead ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CheckCheck className="size-3.5" />
              )}
              Mark all read
            </Button>
          </div>

          <div
            className="mt-3 flex items-center gap-1"
            role="tablist"
            aria-label="Notification categories"
          >
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  activeFilter === filter.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </PopoverHeader>

        <div className="max-h-[min(26rem,60vh)] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center px-4 py-10 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" aria-label="Loading notifications" />
            </div>
          ) : visibleNotifications.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              {notifications.length === 0
                ? "You're all caught up."
                : 'No notifications in this category.'}
            </p>
          ) : (
            <div className="space-y-2 p-3">
              {visibleNotifications.map((notification) => {
                const badge = getNotificationBadge(notification);

                return (
                  <button
                    key={notification.id}
                    type="button"
                    className={`flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors hover:border-primary/50 hover:bg-muted/40 focus-visible:border-primary focus-visible:outline-none ${notification.isRead ? 'bg-card' : 'border-primary/40 bg-primary/5'}`}
                    onClick={() => {
                      if (!notification.isRead) {
                        markAsRead(notification.id);
                      }
                      const href = notification.data?.href;
                      if (
                        typeof href === 'string' &&
                        href.startsWith('/dashboard/') &&
                        !href.includes('\\')
                      ) {
                        router.push(href);
                      }
                    }}
                  >
                    <span className="flex items-start gap-2">
                      {!notification.isRead && (
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-info" />
                      )}
                      <span className="min-w-0 flex-1 text-sm font-semibold">
                        {notification.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatNotificationDate(notification.createdAt)}
                      </span>
                    </span>
                    <span className="pl-4 text-sm leading-5 text-muted-foreground">
                      {notification.body}
                    </span>
                    <span className="flex items-center gap-2 pl-4">
                      <Badge variant={badge.variant} size="sm">
                        {badge.label}
                      </Badge>
                      {notification.type === 'WORKSPACE_INVITATION' && (
                        <span className="text-xs text-muted-foreground">Action required</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground">
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => router.push('/settings')}
          >
            <Settings2 className="size-3.5" />
            Preferences
          </button>
          <button
            type="button"
            className="cursor-pointer hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => clearHistory()}
            disabled={isClearingHistory || notifications.length === 0}
          >
            {isClearingHistory ? 'Clearing...' : 'Clear history'}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
