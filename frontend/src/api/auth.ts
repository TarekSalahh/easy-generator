import { apiClient } from './client';
import type { ApiResponse, AuthResult, User } from '@/types/auth.types';

export const authApi = {
  signUp: async (payload: {
    email: string;
    name: string;
    password: string;
  }): Promise<AuthResult> => {
    const { data } = await apiClient.post<ApiResponse<AuthResult>>(
      '/api/auth/sign-up',
      payload,
    );
    return data.data;
  },

  signIn: async (payload: {
    email: string;
    password: string;
  }): Promise<AuthResult> => {
    const { data } = await apiClient.post<ApiResponse<AuthResult>>(
      '/api/auth/sign-in',
      payload,
    );
    return data.data;
  },

  getProfile: async (): Promise<User> => {
    const { data } = await apiClient.get<ApiResponse<User>>('/api/auth/profile');
    return data.data;
  },
};
