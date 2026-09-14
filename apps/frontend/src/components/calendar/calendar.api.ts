import { api } from '@/lib/axios';

export type CalendarView = 'day' | 'week' | 'month' | 'list';
export type CalendarScope = 'mine' | 'all' | 'assigned' | 'created';
export interface CalendarPerson {
  id: string;
  name: string;
  avatarUrl: string | null;
}
export interface CalendarEvent {
  id: string;
  type: 'SCHEDULED_COLLABORATION' | 'LIVE_COLLABORATION';
  title: string;
  startAt: string;
  endAt: string | null;
  status: string;
  workspaceId: string;
  caseId: string;
  caseTitle: string;
  caseReference: string;
  createdBy: CalendarPerson;
  participants: CalendarPerson[];
  assignedUserIds: string[];
  message: string;
  collaborationId: string | null;
  sessionId: string | null;
  canJoin: boolean;
  canCancel: boolean;
  canManageRequest: boolean;
}
export const eventTypes = {
  SCHEDULED_COLLABORATION: 'Scheduled collaboration',
  LIVE_COLLABORATION: 'Live collaboration',
};
export const eventStatuses: Record<string, string> = {
  pending: 'Pending confirmation',
  confirmed: 'Confirmed',
  active: 'Live now',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  expired: 'Expired',
  waiting: 'Waiting',
};
export function getCalendar(
  workspaceId: string,
  params: {
    start: string;
    end: string;
    scope: CalendarScope;
    type?: string;
    status?: string;
  },
  signal?: AbortSignal,
) {
  return api
    .get<{ events: CalendarEvent[] }>(`/workspaces/${workspaceId}/calendar`, { params, signal })
    .then((r) => r.data);
}
