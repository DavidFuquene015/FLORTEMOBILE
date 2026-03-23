import { api } from './client';
import type { Group, CreateGroupPayload } from '../types/group';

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

export async function uploadGroupIcon(groupId: string, uri: string): Promise<Group> {
  const formData = new FormData();
  const name = uri.split('/').pop() ?? 'image.jpg';
  formData.append('icon', {
    uri,
    name,
    type: 'image/jpeg',
  } as any);
  const { data } = await api.post<GroupResponse>(`/groups/${groupId}/icon`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  if (!data?.group) throw new Error('No se pudo subir el icono');
  return data.group;
}
