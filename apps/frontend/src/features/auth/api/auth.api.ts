import { api } from '@/lib/axios';

import type { AuthResponse, LoginDto, RegisterDto, User, VerifyEmailDto } from '../types';

export const authApi = {
  login: async (data: LoginDto): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);

    return response.data;
  },

  register: async (data: RegisterDto): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);

    return response.data;
  },
  verifyEmail: async (data: VerifyEmailDto): Promise<AuthResponse> => {
    const response = await api.get<AuthResponse>('/auth/verify', { params: data });

    return response.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  refresh: async (): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/refresh');

    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');

    return response.data;
  },
};
