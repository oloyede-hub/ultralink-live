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
