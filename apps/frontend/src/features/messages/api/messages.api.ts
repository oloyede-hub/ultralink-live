import { api } from '@/lib/axios';
import type { CreateMessageDto, WorkspaceMessage } from '../types';

export const messagesApi = {
  list(workspaceId: string, participantId?: string) {
    return api
      .get<WorkspaceMessage[]>(`/workspaces/${workspaceId}/messages`, {
        params: participantId ? { participantId } : undefined,
      })
      .then((response) => response.data);
  },

  create(workspaceId: string, data: CreateMessageDto) {
    return api
      .post<WorkspaceMessage>(`/workspaces/${workspaceId}/messages`, data)
      .then((response) => response.data);
  },
};
