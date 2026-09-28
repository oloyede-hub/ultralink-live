import { WORKSPACE_ROLE } from '@/constants/app';

export interface CreateWorkspaceDto {
  name: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
}

export interface JoinWorkspaceDto {
  token?: string;
  code?: string;
}

export interface WorkspaceInvitationDetails {
  workspaceName: string;
  email: string;
  role: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
  expiresAt: string;
  hasAccount: boolean;
}

export interface WorkspaceResponse {
  ownerId?: string | null;
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  ownerId: string | null;
}

export interface WorkspaceMemberSummary {
  id: string;
  role: string;
}

export interface WorkspaceMember {
  id: string;
  userId: string;
  role: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    professionalTitle: string | null;
  };
}

export interface WorkspaceBootstrapResponse {
  workspace: WorkspaceSummary;
  member: WorkspaceMemberSummary;
}

export interface InviteMemberDto {
  email: string;
  role: WORKSPACE_ROLE.MANAGER | WORKSPACE_ROLE.OPERATOR | WORKSPACE_ROLE.EXPERT;
}

export interface CreateWorkspaceInvitationResponse {
  id: string;
  email: string;
  role: WORKSPACE_ROLE.MANAGER | WORKSPACE_ROLE.OPERATOR | WORKSPACE_ROLE.EXPERT;
  expiresAt: string;
  code?: string;
}

export interface WorkspaceWithMembership {
  workspace: WorkspaceResponse;
  member: WorkspaceMemberSummary;
}
