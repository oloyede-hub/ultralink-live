import { api } from '@/lib/axios';
import type {
  CreateLiveExpertRequestInput,
  ExpertProfile,
  LiveExpertRequest,
  LiveSessionMessage,
  LiveSessionRoom,
} from '@/features/live-collaboration/types/live-expert.types';

export const liveExpertApi = {
  available: (workspaceId: string, caseId: string) =>
    api
      .get<ExpertProfile[]>(`/workspaces/${workspaceId}/cases/${caseId}/available-experts`)
      .then((r) => r.data),
  create: (workspaceId: string, caseId: string, data: CreateLiveExpertRequestInput) =>
    api
      .post<LiveExpertRequest>(
        `/workspaces/${workspaceId}/cases/${caseId}/live-expert-requests`,
        data,
      )
      .then((r) => r.data),
  get: (workspaceId: string, id: string) =>
    api
      .get<LiveExpertRequest>(`/workspaces/${workspaceId}/live-expert-requests/${id}`)
      .then((r) => r.data),
  incoming: (workspaceId: string) =>
    api
      .get<LiveExpertRequest[]>(`/workspaces/${workspaceId}/live-expert-requests/incoming`)
      .then((r) => r.data),
  cancel: (workspaceId: string, id: string) =>
    api
      .post<LiveExpertRequest>(`/workspaces/${workspaceId}/live-expert-requests/${id}/cancel`)
      .then((r) => r.data),
  respond: (workspaceId: string, id: string, status: 'accepted' | 'declined') =>
    api
      .post<LiveExpertRequest>(`/workspaces/${workspaceId}/live-expert-requests/${id}/respond`, {
        status,
      })
      .then((r) => r.data),
  room: (workspaceId: string, id: string) =>
    api.get<LiveSessionRoom>(`/workspaces/${workspaceId}/live-sessions/${id}`).then((r) => r.data),
  join: (workspaceId: string, id: string) =>
    api
      .post<LiveSessionRoom>(`/workspaces/${workspaceId}/live-sessions/${id}/join`)
      .then((r) => r.data),
  end: (workspaceId: string, id: string) =>
    api
      .post<LiveSessionRoom>(`/workspaces/${workspaceId}/live-sessions/${id}/end`)
      .then((r) => r.data),
  messages: (workspaceId: string, id: string) =>
    api
      .get<LiveSessionMessage[]>(`/workspaces/${workspaceId}/live-sessions/${id}/messages`)
      .then((r) => r.data),
  send: (workspaceId: string, id: string, content: string) =>
    api
      .post<LiveSessionMessage>(`/workspaces/${workspaceId}/live-sessions/${id}/messages`, {
        content,
      })
      .then((r) => r.data),
};
