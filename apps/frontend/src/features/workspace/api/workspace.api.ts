import { api } from '@/lib/axios';

import type {
  CreateWorkspaceDto,
  JoinWorkspaceDto,
  WorkspaceBootstrapResponse,
  WorkspaceResponse,
  CreateWorkspaceInvitationResponse,
  InviteMemberDto,
  WorkspaceWithMembership,
  WorkspaceMember,
} from '../types';

export const workspaceApi = {
  create(data: CreateWorkspaceDto) {
    return api.post<WorkspaceResponse>('/workspaces', data).then((res) => res.data);
  },
  join(data: JoinWorkspaceDto) {
    return api
      .post<WorkspaceResponse>('/workspace-invitations/accept', data)
      .then((res) => res.data);
  },
  getMine() {
    return api.get<WorkspaceBootstrapResponse>('/workspaces/me');
  },

  getAllWorkspace() {
    return api.get<WorkspaceWithMembership[]>('/workspaces/all');
  },

  listMembers(workspaceId: string) {
    return api
      .get<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`)
      .then((response) => response.data);
  },

  inviteMemberToWorkspace(workspaceId: string, data: InviteMemberDto) {
    return api.post<CreateWorkspaceInvitationResponse>(
      `/workspaces/${workspaceId}/invitations`,
      data,
    );
  },
};
