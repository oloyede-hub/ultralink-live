export type RequestType = 'guidance' | 'second-opinion' | 'reporting';
export type RequestLiveExpertStep = 'form' | 'experts' | 'confirmation';
export interface ExpertProfile {
  id: string;
  userId: string;
  name: string;
  title: string;
  profession: string;
  specialty: string;
  avatarUrl?: string | null;
  online: boolean;
}
export interface LiveExpertRequest {
  id: string;
  workspaceId: string;
  caseId: string;
  caseTitle: string;
  caseReference: string;
  requesterUserId: string;
  requesterName: string;
  expert: ExpertProfile;
  expertise: string;
  requestType: RequestType;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
  sessionId: string | null;
  sessionStatus?: 'WAITING' | 'ACTIVE' | 'ENDED';
  sessionStartedAt?: string;
  createdAt: string;
  expiresAt: string;
}
export interface CreateLiveExpertRequestInput {
  clientRequestId: string;
  expertId: string;
  expertise: string;
  requestType: RequestType;
  message: string;
}
export interface LiveSessionRoom {
  patientReference?: string | null;
  priority?: string;
  id: string;
  caseId: string;
  title: string;
  reference: string;
  status: 'WAITING' | 'ACTIVE' | 'ENDED';
  startedAt: string | null;
  endedAt: string | null;
  participants: {
    id: string;
    userId: string;
    name: string;
    role: string;
    online: boolean;
    joinedAt: string | null;
    avatarUrl?: string | null;
  }[];
}
export interface LiveSessionMessage {
  id: string;
  content: string;
  createdAt: string;
  sender: { id: string; firstName: string; lastName: string; avatarUrl?: string | null };
}
