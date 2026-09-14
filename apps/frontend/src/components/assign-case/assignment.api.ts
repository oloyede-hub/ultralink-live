import { api } from '@/lib/axios';
import type { ExpertProfile } from '@/components/request-live-expert/request-live-expert.types';

export interface AssignmentExpert extends ExpertProfile {
  hospital: string | null;
  country: string | null;
  available: boolean;
  assigned: boolean;
}
export type AssignmentRole = 'expert-reviewer' | 'consulting-expert';
export interface ExpertSelection {
  expert: AssignmentExpert;
  role: AssignmentRole;
  message: string;
}
export interface AssignmentRecord {
  id: string;
  memberId: string;
  role: AssignmentRole;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED';
  requestId: string | null;
  expert: ExpertProfile;
  assignedAt: string;
}
export interface DiscussionMessage {
  id: string;
  content: string;
  createdAt: string;
  sender: { firstName: string; lastName: string };
}
export const assignmentRoles: Record<AssignmentRole, string> = {
  'expert-reviewer': 'Expert reviewer',
  'consulting-expert': 'Consulting expert',
};
export const assignmentUrl = (caseId: string, workspaceId: string) =>
  `/dashboard/cases/${caseId}/assign?workspace=${workspaceId}`;
const root = (workspaceId: string, caseId: string) => `/workspaces/${workspaceId}/cases/${caseId}`;
export const assignmentApi = {
  async experts(workspaceId: string, caseId: string) {
    return (await api.get<AssignmentExpert[]>(`${root(workspaceId, caseId)}/assignment-experts`))
      .data;
  },
  async list(workspaceId: string, caseId: string) {
    return (await api.get<AssignmentRecord[]>(`${root(workspaceId, caseId)}/assignments`)).data;
  },
  async send(workspaceId: string, caseId: string, requestId: string, selected: ExpertSelection[]) {
    return (
      await api.post<AssignmentRecord[]>(`${root(workspaceId, caseId)}/assignments/batch`, {
        requestId,
        experts: selected.map(({ expert, role, message }) => ({
          expertId: expert.id,
          role,
          message,
        })),
      })
    ).data;
  },
  async respond(workspaceId: string, caseId: string, id: string, status: 'ACCEPTED' | 'DECLINED') {
    return api.post(`${root(workspaceId, caseId)}/assignments/${id}/respond`, { status });
  },
  async discussion(workspaceId: string, caseId: string) {
    return (await api.get<DiscussionMessage[]>(`${root(workspaceId, caseId)}/discussion`)).data;
  },
  async message(workspaceId: string, caseId: string, content: string) {
    return api.post(`${root(workspaceId, caseId)}/discussion`, { content });
  },
};
