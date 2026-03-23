import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './client';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
  isActive: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: AuthUser;
  tokens: AuthTokens;
}

interface LoginBody {
  email: string;
  password: string;
}

interface RegisterBody {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

interface ForgotPasswordBody {
  email: string;
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const { data } = await api.post<{ success: boolean } & AuthResult>('/auth/login', {
    email,
    password,
  } satisfies LoginBody);

  const { user, tokens } = data;

  await AsyncStorage.multiSet([
    ['accessToken', tokens.accessToken],
    ['refreshToken', tokens.refreshToken],
    ['user', JSON.stringify(user)],
  ]);

  return { user, tokens };
}

export async function register(payload: RegisterBody): Promise<AuthResult> {
  const { data } = await api.post<{ success: boolean } & AuthResult>(
    '/auth/register',
    payload satisfies RegisterBody,
  );

  const { user, tokens } = data;

  await AsyncStorage.multiSet([
    ['accessToken', tokens.accessToken],
    ['refreshToken', tokens.refreshToken],
    ['user', JSON.stringify(user)],
  ]);

  return { user, tokens };
}

export async function requestPasswordReset(email: string): Promise<void> {
  await api.post<{ success: boolean; message?: string }>('/auth/forgot-password', {
    email,
  } satisfies ForgotPasswordBody);
}

export async function logout(): Promise<void> {
  const refreshToken = await AsyncStorage.getItem('refreshToken');

  if (refreshToken) {
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // ignorar errores de logout en servidor
    }
  }

  await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'user']);
}

