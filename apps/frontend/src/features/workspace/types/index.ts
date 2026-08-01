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

export interface WorkspaceResponse {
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

export interface WorkspaceBootstrapResponse {
  workspace: WorkspaceSummary;
  member: WorkspaceMemberSummary;
}
