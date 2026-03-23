import { api } from './client';
import type { Profile, UpdateProfilePayload } from '../types/profile';

interface ProfileResponse {
  success: boolean;
  profile: Profile;
}

export async function getProfile(): Promise<Profile> {
  const { data } = await api.get<ProfileResponse>('/profile/me');
  return data.profile;
}

/** Perfil público de otro usuario (para ver perfil desde el feed, etc.). */
export async function getPublicProfile(userId: string): Promise<Profile> {
  const { data } = await api.get<ProfileResponse>(`/profile/${userId}`);
  return data.profile;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<Profile> {
  const { data } = await api.put<ProfileResponse>('/profile/me', payload);
  return data.profile;
}

/**
 * Sube una nueva foto de perfil (URI de imagen desde cámara/galería).
 * En React Native se envía como multipart/form-data con el campo 'avatar'.
 */
export async function updateAvatar(uri: string, mimeType: string = 'image/jpeg'): Promise<Profile> {
  const formData = new FormData();
  const name = uri.split('/').pop() || 'avatar.jpg';
  (formData as any).append('avatar', {
    uri,
    type: mimeType,
    name,
  });
  const { data } = await api.put<ProfileResponse>('/profile/me/avatar', formData);
  return data.profile;
}
