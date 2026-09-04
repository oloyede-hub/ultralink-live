import { api } from '@/lib/axios';
import type { Notification } from '../types';

export const notificationsApi = {
  getAll() {
    return api.get<Notification[]>('/notifications').then((res) => res.data);
  },

  markAsRead(id: string) {
    return api.patch<Notification>(`/notifications/${id}/read`).then((res) => res.data);
  },

  markAllAsRead() {
    return api.patch<{ success: boolean }>('/notifications/read-all').then((res) => res.data);
  },

  clearAll() {
    return api.delete<{ success: boolean }>('/notifications').then((res) => res.data);
  },
};
