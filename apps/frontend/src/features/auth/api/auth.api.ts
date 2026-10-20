import { api, refreshAccessToken } from '@/lib/axios';

import type {
  AuthResponse,
  LoginDto,
  RegisterDto,
  RegisterResponse,
  User,
  VerifyEmailDto,
} from '../types';

export const authApi = {
  login: async (data: LoginDto): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);

    return response.data;
  },

  register: async (data: RegisterDto): Promise<RegisterResponse> => {
    const response = await api.post<RegisterResponse>('/auth/register', data);

    return response.data;
  },
  verifyEmail: async (data: VerifyEmailDto): Promise<{ message: string }> => {
    const response = await api.get<{ message: string }>('/auth/verify', { params: data });

    return response.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  refresh: async (): Promise<Pick<AuthResponse, 'accessToken' | 'tokenType'>> => ({
    accessToken: await refreshAccessToken(),
    tokenType: 'Bearer',
  }),

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');

    return response.data;
  },
};
