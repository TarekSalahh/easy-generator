import axios, { AxiosError } from 'axios';
import type { ApiError } from '@/types/auth.types';

const TOKEN_KEY = 'auth_token';

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  remove: (): void => localStorage.removeItem(TOKEN_KEY),
};

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    // Only auto-redirect when a previously authenticated session expires.
    // A 401 on /sign-in or /sign-up is just a validation failure — let the
    // page handler display it instead of wiping the form and redirecting.
    const isAuthEndpoint = /\/auth\/(sign-in|sign-up)$/.test(
      error.config?.url ?? '',
    );
    if (error.response?.status === 401 && !isAuthEndpoint && tokenStorage.get()) {
      tokenStorage.remove();
      window.location.href = '/sign-in';
    }
    return Promise.reject(error);
  },
);

export function extractErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response?.data) {
    const { message } = error.response.data;
    if (Array.isArray(message)) return message[0];
    if (typeof message === 'string') return message;
  }
  return 'Something went wrong. Please try again.';
}
