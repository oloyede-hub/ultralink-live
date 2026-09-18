import { api } from '@/lib/axios';
import type { Collaboration, SchedulingExpert } from '../types/scheduling.types';
export const collaborationApi = {
  experts: (w: string, c: string) =>
    api
      .get<SchedulingExpert[]>(`/workspaces/${w}/cases/${c}/collaboration-experts`)
      .then((r) => r.data),
  slots: (w: string, c: string, expertId: string, date: string) =>
    api
      .get<{ startsAt: string; available: boolean }[]>(
        `/workspaces/${w}/cases/${c}/collaboration-slots`,
        { params: { expertId, date } },
      )
      .then((r) => r.data),
  create: (
    w: string,
    c: string,
    data: { clientRequestId: string; expertId: string; startsAt: string; message: string },
  ) =>
    api.post<Collaboration>(`/workspaces/${w}/cases/${c}/collaborations`, data).then((r) => r.data),
  get: (w: string, id: string) =>
    api.get<Collaboration>(`/workspaces/${w}/collaborations/${id}`).then((r) => r.data),
  list: (w: string, c: string) =>
    api.get<Collaboration[]>(`/workspaces/${w}/cases/${c}/collaborations`).then((r) => r.data),
  cancel: (w: string, id: string) =>
    api.post<Collaboration>(`/workspaces/${w}/collaborations/${id}/cancel`).then((r) => r.data),
  respond: (w: string, id: string, status: 'accepted' | 'declined') =>
    api
      .post<Collaboration>(`/workspaces/${w}/collaborations/${id}/respond`, { status })
      .then((r) => r.data),
  join: (w: string, id: string) =>
    api
      .post<{ sessionId: string }>(`/workspaces/${w}/collaborations/${id}/join`)
      .then((r) => r.data),
  calendar: async (w: string, id: string) => {
    const { data } = await api.get<Blob>(`/workspaces/${w}/collaborations/${id}/calendar`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(data),
      link = document.createElement('a');
    link.href = url;
    link.download = `collaboration-${id}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
