import { api } from '@/lib/axios';
export type HubSectionName = 'active' | 'upcoming' | 'requests' | 'recent';
export interface HubItem {
  id: string;
  kind: 'session' | 'scheduled' | 'request';
  workspaceId: string;
  workspaceName: string;
  caseId: string;
  caseTitle: string;
  caseReference: string;
  examination: string;
  priority: string;
  status:
    'WAITING' | 'ACTIVE' | 'ENDED' | 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';
  sessionId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  experts: { id: string; name: string; avatarUrl: string | null }[];
  canJoin: boolean;
  canViewSession: boolean;
  canRespond: boolean;
  canReviewRequest: boolean;
  incoming: boolean;
  expertise: string;
  requesterName: string;
}
export interface HubPage {
  items: HubItem[];
  total: number;
  page: number;
  pageSize: number;
}
export const getHubSection = (
  workspaceId: string,
  section: HubSectionName,
  page: number,
  signal?: AbortSignal,
) =>
  api
    .get<HubPage>('/workspaces/' + workspaceId + '/live-collaboration', {
      params: { section, page },
      signal,
    })
    .then((r) => r.data);
export const hubDate = (value: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
export const caseHref = (item: HubItem) =>
  '/dashboard/cases/' + item.caseId + '?workspace=' + item.workspaceId;
export const roomHref = (item: HubItem) =>
  '/dashboard/live-sessions/' + item.sessionId + '?workspace=' + item.workspaceId;
export function requestHref(item: HubItem) {
  if (
    !item.canReviewRequest ||
    (item.kind === 'request' && item.incoming && item.status !== 'PENDING')
  )
    return caseHref(item);
  if (item.kind === 'scheduled')
    return (
      '/dashboard/cases/' +
      item.caseId +
      '/schedule-collaboration?workspace=' +
      item.workspaceId +
      '&request=' +
      item.id
    );
  return item.incoming
    ? '/dashboard/live-requests?workspace=' + item.workspaceId
    : '/dashboard/cases/' +
        item.caseId +
        '/request-live-expert?workspace=' +
        item.workspaceId +
        '&request=' +
        item.id;
}
