export type NotificationType =
  | 'WORKSPACE_INVITATION'
  | 'CASE_ASSIGNED'
  | 'CASE_UNASSIGNED'
  | 'CASE_UPDATED'
  | 'CASE_CLOSED'
  | 'LIVE_SESSION_STARTED'
  | 'LIVE_SESSION_INVITATION'
  | 'LIVE_SESSION_ENDED'
  | 'NEW_CASE_MESSAGE'
  | 'NEW_CASE_ATTACHMENT'
  | 'REPORT_SUBMITTED'
  | 'REPORT_FINALIZED'
  | 'SYSTEM';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}
