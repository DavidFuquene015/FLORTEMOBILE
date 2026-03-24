import { api, putFormData } from './client';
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
export async function updateAvatar(
  uri: string,
  mimeType: string = 'image/jpeg',
  fileName: string = 'avatar.jpg'
): Promise<Profile> {
  let type = mimeType?.trim() || 'image/jpeg';
  if (type === 'image/heic' || type === 'image/heif') type = 'image/jpeg';
  const extFromMime =
    type === 'image/png' ? '.png' : type === 'image/webp' ? '.webp' : '.jpg';
  let name = fileName?.trim() || `avatar${extFromMime}`;
  if (!/\.(jpe?g|png|gif|webp)$/i.test(name)) {
    name = `avatar${extFromMime}`;
  }
  const data = await putFormData<ProfileResponse>('/profile/me/avatar', () => {
    const formData = new FormData();
    (formData as any).append('avatar', { uri, type, name });
    return formData;
  });
  return data.profile;
}
