// import { create } from 'zustand'

// interface AuthState {
//   accessToken: string | null;
//   isAuthenticated: boolean;
//   setAccessToken: (accessToken: string) => void;
//   clearAuth: () => void;
// }

// export const useAuthStore = create<AuthState>((set) => ({
//   accessToken: null,
//   isAuthenticated: false,
//   setAccessToken: (accessToken) => {
//     set({
//       accessToken,
//       isAuthenticated: true,
//     })
//   },
//   clearAuth: () => {
//     set({
//       accessToken: null,
//       isAuthenticated: true,
//     })
//   },
// }));

import { create } from 'zustand';

import type { AuthUser, WorkspaceSummary, WorkspaceMemberSummary } from '../types';

interface AuthState {
  accessToken: string | null;

  user: AuthUser | null;

  workspace: WorkspaceSummary | null;

  member: WorkspaceMemberSummary | null;

  setAccessToken: (token: string | null) => void;

  setUser: (user: AuthUser | null) => void;

  setWorkspace: (workspace: WorkspaceSummary | null) => void;

  setMember: (member: WorkspaceMemberSummary | null) => void;

  clearAuth: () => void;

  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,

  user: null,

  workspace: null,

  member: null,

  setAccessToken: (accessToken) =>
    set({
      accessToken,
    }),

  setUser: (user) =>
    set({
      user,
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
