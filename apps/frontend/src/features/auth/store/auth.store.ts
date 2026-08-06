import { create } from 'zustand';

import type { AuthUser, WorkspaceSummary, WorkspaceMemberSummary, Profile } from '../types';

interface AuthState {
  accessToken: string | null;

  user: AuthUser | null;

  workspace: WorkspaceSummary | null;

  member: WorkspaceMemberSummary | null;

  profile: Profile | null;

  setAccessToken: (token: string | null) => void;

  setUser: (user: AuthUser | null) => void;

  setWorkspace: (workspace: WorkspaceSummary | null) => void;

  setMember: (member: WorkspaceMemberSummary | null) => void;

  setProfile: (profile: Profile | null) => void;

  clearAuth: () => void;

  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,

  user: null,

  workspace: null,

  member: null,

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

  setWorkspace: (workspace) =>
    set({
      workspace,
    }),

  setMember: (member) =>
    set({
      member,
    }),

  clearAuth: () =>
    set({
      accessToken: null,
      user: null,
      workspace: null,
      member: null,
    }),

  logout: () =>
    set({
      accessToken: null,
      user: null,
      workspace: null,
      member: null,
    }),
}));
