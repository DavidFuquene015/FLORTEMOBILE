import { api, postFormData } from './client';
import type { Group, CreateGroupPayload, GroupMemberProfile } from '../types/group';

interface ListGroupsResponse {
  success: boolean;
  groups: Group[];
}

interface GroupResponse {
  success: boolean;
  group: Group;
}

export async function listGroups(): Promise<Group[]> {
  const { data } = await api.get<ListGroupsResponse>('/groups');
  return Array.isArray(data?.groups) ? data.groups : [];
}

export async function listMyGroups(): Promise<Group[]> {
  const { data } = await api.get<ListGroupsResponse>('/groups/me');
  return Array.isArray(data?.groups) ? data.groups : [];
}

export async function getGroup(groupId: string): Promise<Group> {
  const { data } = await api.get<GroupResponse>(`/groups/${groupId}`);
  if (!data?.group) throw new Error('Comunidad no encontrada');
  return data.group;
}

export async function createGroup(payload: CreateGroupPayload): Promise<Group> {
  const { data } = await api.post<GroupResponse>('/groups', payload);
  if (!data?.group) throw new Error('No se pudo crear la comunidad');
  return data.group;
}

export async function updateGroup(
  groupId: string,
  payload: { name?: string; description?: string }
): Promise<Group> {
  const { data } = await api.patch<GroupResponse>(`/groups/${groupId}`, payload);
  if (!data?.group) throw new Error('No se pudieron guardar los cambios');
  return data.group;
}

export async function joinGroup(groupId: string): Promise<void> {
  await api.post(`/groups/${groupId}/join`);
}

export async function leaveGroup(groupId: string): Promise<void> {
  await api.post(`/groups/${groupId}/leave`);
}

export async function deleteGroup(groupId: string, password: string): Promise<void> {
  await api.delete(`/groups/${groupId}`, { data: { password } });
}

interface ListMembersResponse {
  success: boolean;
  members: GroupMemberProfile[];
}

export async function listGroupMembers(groupId: string): Promise<GroupMemberProfile[]> {
  const { data } = await api.get<ListMembersResponse>(`/groups/${groupId}/members`);
  return Array.isArray(data?.members) ? data.members : [];
}

function guessImageMime(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

export async function uploadGroupIcon(groupId: string, uri: string, mimeType?: string): Promise<Group> {
  const name = uri.split('/').pop()?.split('?')[0] ?? 'icon.jpg';
  const type = mimeType ?? guessImageMime(uri);
  const data = await postFormData<GroupResponse>(`/groups/${groupId}/icon`, () => {
    const formData = new FormData();
    formData.append('icon', { uri, name, type } as any);
    return formData;
  });
  if (!data?.group) throw new Error('No se pudo subir el icono');
  return data.group;
}

export async function uploadGroupCover(groupId: string, uri: string, mimeType?: string): Promise<Group> {
  const name = uri.split('/').pop()?.split('?')[0] ?? 'cover.jpg';
  const type = mimeType ?? guessImageMime(uri);
  const data = await postFormData<GroupResponse>(`/groups/${groupId}/cover`, () => {
    const formData = new FormData();
    formData.append('cover', { uri, name, type } as any);
    return formData;
  });
  if (!data?.group) throw new Error('No se pudo subir la portada');
  return data.group;
}
