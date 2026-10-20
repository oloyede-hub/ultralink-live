import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
// import { env } from '@/config/env';

import { useAuthStore } from '@/features/auth/store/auth.store';
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;
  config.withCredentials = true;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

// One refresh per tab; Web Locks also serialize cookie rotation across tabs.
let refreshPromise: Promise<string> | null = null;

export function isAuthenticationError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const refresh = async () => {
      try {
        const response = await api.post<{ accessToken: string }>('/auth/refresh');
        const token = response.data.accessToken;
        useAuthStore.getState().setAccessToken(token);
        return token;
      } catch (error) {
        if (isAuthenticationError(error)) useAuthStore.getState().clearAuth();
        throw error;
      }
    };
    refreshPromise = (async (): Promise<string> => {
      if (typeof navigator !== 'undefined' && navigator.locks) {
        return await navigator.locks.request('ultralink-session-refresh', refresh);
      }
      return await refresh();
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & {
          _retry?: boolean;
        })
      | undefined;
    const isAuthRequest = ['/auth/login', '/auth/register', '/auth/refresh'].includes(
      originalRequest?.url ?? '',
    );
    if (
      !originalRequest ||
      !isAuthenticationError(error) ||
      originalRequest._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }
    originalRequest._retry = true;
    const currentToken = useAuthStore.getState().accessToken;
    // A concurrent request may already have renewed this request's stale token.
    const token =
      currentToken && originalRequest.headers.Authorization !== `Bearer ${currentToken}`
        ? currentToken
        : await refreshAccessToken();
    originalRequest.headers.Authorization = `Bearer ${token}`;
    return api(originalRequest);
  },
);
