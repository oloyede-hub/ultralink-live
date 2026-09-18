import type { HubItem } from '@/features/live-collaboration/types/hub.types';
export type {
  HubItem,
  HubSectionName,
  HubPage,
} from '@/features/live-collaboration/types/hub.types';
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
