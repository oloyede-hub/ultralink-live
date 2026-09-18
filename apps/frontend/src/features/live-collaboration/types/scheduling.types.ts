import type { ExpertProfile } from './live-expert.types';
export interface SchedulingExpert extends ExpertProfile {
  assigned: boolean;
}
export interface Collaboration {
  id: string;
  caseId: string;
  workspaceId: string;
  caseTitle: string;
  caseReference: string;
  requesterUserId: string;
  requesterName: string;
  expert: ExpertProfile;
  startsAt: string;
  endsAt: string;
  message: string;
  timezone: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
  canJoin: boolean;
  canCancel: boolean;
  createdAt: string;
  sessionId: string | null;
  sessionStatus?: string;
}
