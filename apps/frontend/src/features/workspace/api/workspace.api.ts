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
  WorkspaceInvitationDetails,
} from '../types';

export const workspaceApi = {
  uploadLogo(file: File) {
    const body = new FormData();
    body.append('logo', file);
    return api.post<{ logoUrl: string }>('/workspaces/logo-upload', body).then((res) => res.data);
  },
  create(data: CreateWorkspaceDto) {
    return api.post<WorkspaceResponse>('/workspaces', data).then((res) => res.data);
  },
  join(data: JoinWorkspaceDto) {
    return api
      .post<WorkspaceResponse>('/workspace-invitations/accept', data)
      .then((res) => res.data);
  },
  getInvitation(token: string) {
    return api
      .get<WorkspaceInvitationDetails>(`/workspace-invitations/${encodeURIComponent(token)}`)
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

  suggestInviteeEmails(workspaceId: string, query: string, signal?: AbortSignal) {
    return api
      .get<{ email: string }[]>(`/workspaces/${workspaceId}/invitations/email-suggestions`, {
        params: { q: query },
        signal,
      })
      .then((response) => response.data);
  },

  inviteMemberToWorkspace(workspaceId: string, data: InviteMemberDto) {
    return api.post<CreateWorkspaceInvitationResponse>(
      `/workspaces/${workspaceId}/invitations`,
      data,
    );
  },
};
