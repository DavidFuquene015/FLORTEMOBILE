import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';
import { notifyAuthFailure } from './authFailure';

const api = axios.create({
  baseURL: API_BASE_URL,
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refreshToken = await AsyncStorage.getItem('refreshToken');
    if (!refreshToken) return null;
    try {
      const { data } = await axios.post<{
        success: boolean;
        user?: { id: string; firstName: string; lastName: string; email: string; role: string; isActive: boolean };
        tokens?: { accessToken: string; refreshToken: string };
      }>(`${API_BASE_URL}/auth/refresh`, { refreshToken });
      const tokens = data.tokens;
      const user = data.user;
      if (tokens?.accessToken && tokens?.refreshToken) {
        await AsyncStorage.multiSet([
          ['accessToken', tokens.accessToken],
          ['refreshToken', tokens.refreshToken],
        ]);
      }
      if (user) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      }
      return tokens?.accessToken ?? null;
    } catch {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'user']);
      notifyAuthFailure();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.request.use(async (config) => {
  const accessToken = await AsyncStorage.getItem('accessToken');
  if (accessToken) {
    // El backend acepta "JWT xxx" o "Bearer xxx"; devuelve tokens con prefijo "JWT "
    const token =
      accessToken.startsWith('JWT ') || accessToken.startsWith('Bearer ')
        ? accessToken
        : `Bearer ${accessToken}`;
    const headers = AxiosHeaders.from(config.headers ?? {});
    headers.set('Authorization', token);
    config.headers = headers;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryConfig;

    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/forgot-password');

    if (isAuthRoute || originalRequest?._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const newToken = await refreshAccessToken();
    if (newToken) {
      const token =
        newToken.startsWith('JWT ') || newToken.startsWith('Bearer ')
          ? newToken
          : `Bearer ${newToken}`;
      const retryHeaders = AxiosHeaders.from(originalRequest.headers ?? {});
      retryHeaders.set('Authorization', token);
      originalRequest.headers = retryHeaders;
      return api(originalRequest);
    }

    return Promise.reject(error);
  },
);

export { api };
