import { create } from 'zustand';

import type { AuthUser, WorkspaceSummary, WorkspaceMemberSummary, Profile } from '../types';
import { Workspace } from '@/components/layouts/app-logo';
import { WorkspaceResponse, WorkspaceWithMembership } from '@/features/workspace/types';

interface AuthState {
  accessToken: string | null;

  user: AuthUser | null;

  workspaces: WorkspaceWithMembership[] | null;
  currentWorkspace: WorkspaceResponse | null;

  member: WorkspaceMemberSummary | null;
  currentMember: WorkspaceMemberSummary | null;

  profile: Profile | null;

  setAccessToken: (token: string | null) => void;

  setUser: (user: AuthUser | null) => void;

  setWorkspaces: (workspaces: WorkspaceWithMembership[]) => void;
  setCurrentWorkspace: (workspace: WorkspaceResponse, member: WorkspaceMemberSummary) => void;

  setMember: (member: WorkspaceMemberSummary | null) => void;

  setProfile: (profile: Profile | null) => void;

  clearAuth: () => void;

  logout: () => void;
}

const initialAuthState = {
  accessToken: null,
  user: null,
  workspaces: null,
  currentWorkspace: null,
  member: null,
  currentMember: null,
  profile: null,
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,

  user: null,

  workspaces: null,
  member: null,

  currentWorkspace: null,

  currentMember: null,

  profile: null,

  setAccessToken: (accessToken) =>
    set({
      accessToken,
    }),

  setUser: (user) =>
    set({
      user,
    }),

  setProfile: (profile) =>
    set({
      profile,
    }),

  setWorkspaces: (workspaces) =>
    set({
      workspaces,
    }),

  setCurrentWorkspace: (currentWorkspace, currentMember) =>
    set({
      currentWorkspace,
      currentMember,
    }),

  setMember: (member) =>
    set({
      member,
    }),

  clearAuth: () => set(initialAuthState),

  logout: () => set(initialAuthState),
}));
