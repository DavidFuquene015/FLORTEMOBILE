import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';
import { notifyAuthFailure } from './authFailure';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120_000,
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

function authHeaderFromToken(accessToken: string): string {
  return accessToken.startsWith('JWT ') || accessToken.startsWith('Bearer ')
    ? accessToken
    : `Bearer ${accessToken}`;
}

api.interceptors.request.use(async (config) => {
  const headers = AxiosHeaders.from(config.headers ?? {});
  const accessToken = await AsyncStorage.getItem('accessToken');
  if (accessToken) {
    headers.set('Authorization', authHeaderFromToken(accessToken));
  }
  // Android + Axios: si se fija Content-Type en multipart sin boundary, la petición falla con "Network Error".
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    headers.delete('Content-Type');
  }
  config.headers = headers;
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
      const retryHeaders = AxiosHeaders.from(originalRequest.headers ?? {});
      retryHeaders.set('Authorization', authHeaderFromToken(newToken));
      if (typeof FormData !== 'undefined' && originalRequest.data instanceof FormData) {
        retryHeaders.delete('Content-Type');
      }
      originalRequest.headers = retryHeaders;
      return api(originalRequest);
    }

    return Promise.reject(error);
  },
);

/**
 * PUT multipart con `fetch`: en Android, Axios a veces devuelve "Network Error" con FormData
 * aunque el interceptor quite Content-Type; `fetch` deja que RN genere el boundary correcto.
 */
export async function putFormData<T>(relativePath: string, buildFormData: () => FormData): Promise<T> {
  const base = API_BASE_URL.replace(/\/$/, '');
  const path = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const url = `${base}${path}`;

  const doFetch = (auth: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (auth) headers.Authorization = authHeaderFromToken(auth);
    return fetch(url, { method: 'PUT', headers, body: buildFormData() });
  };

  let token = await AsyncStorage.getItem('accessToken');
  let res = await doFetch(token);
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) res = await doFetch(newToken);
  }

  const text = await res.text();
  let body: unknown = {};
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text.slice(0, 200) };
    }
  }
  if (!res.ok) {
    const msg =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof (body as { message: unknown }).message === 'string'
        ? (body as { message: string }).message
        : `Error ${res.status}`;
    const err = new Error(msg) as Error & { response?: { status: number; data: unknown } };
    err.response = { status: res.status, data: body };
    throw err;
  }
  return body as T;
}

/** POST multipart con `fetch` (mismo motivo que `putFormData` en Android). */
export async function postFormData<T>(relativePath: string, buildFormData: () => FormData): Promise<T> {
  const base = API_BASE_URL.replace(/\/$/, '');
  const path = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const url = `${base}${path}`;

  const doFetch = (auth: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (auth) headers.Authorization = authHeaderFromToken(auth);
    return fetch(url, { method: 'POST', headers, body: buildFormData() });
  };

  let token = await AsyncStorage.getItem('accessToken');
  let res = await doFetch(token);
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) res = await doFetch(newToken);
  }

  const text = await res.text();
  let body: unknown = {};
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text.slice(0, 200) };
    }
  }
  if (!res.ok) {
    const msg =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof (body as { message: unknown }).message === 'string'
        ? (body as { message: string }).message
        : `Error ${res.status}`;
    const err = new Error(msg) as Error & { response?: { status: number; data: unknown } };
    err.response = { status: res.status, data: body };
    throw err;
  }
  return body as T;
}

export { api };
