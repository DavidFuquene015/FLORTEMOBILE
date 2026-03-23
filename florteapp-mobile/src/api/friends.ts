import { api } from './client';
import type { Friend, FriendRequest } from '../types/friend';

interface ListFriendsResponse {
  success: boolean;
  friends: Friend[];
}

interface ListRequestsResponse {
  success: boolean;
  requests: FriendRequest[];
}

/** Normaliza un amigo para tener siempre `id` (por si el API devuelve snake_case u otra clave). */
function normalizeFriend(raw: any): Friend {
  const id = raw?.id ?? raw?.friend_id ?? raw?.userId ?? '';
  return {
    id: String(id),
    firstName: raw?.firstName ?? raw?.first_name ?? '',
    lastName: raw?.lastName ?? raw?.last_name ?? '',
    email: raw?.email ?? '',
    avatarUrl: raw?.avatarUrl ?? raw?.avatar_url ?? null,
    headline: raw?.headline ?? null,
    role: raw?.role,
  };
}

export async function listFriends(): Promise<Friend[]> {
  const { data } = await api.get<ListFriendsResponse>('/friends');
  const list = Array.isArray(data?.friends) ? data.friends : [];
  return list.map(normalizeFriend);
}

export async function listFriendRequests(): Promise<FriendRequest[]> {
  const { data } = await api.get<ListRequestsResponse>('/friends/requests');
  return data.requests ?? [];
}

export async function acceptFriendRequest(requestId: string): Promise<void> {
  await api.post(`/friends/requests/${requestId}/accept`);
}

export async function rejectFriendRequest(requestId: string): Promise<void> {
  await api.post(`/friends/requests/${requestId}/reject`);
}

export async function sendFriendRequest(receiverId: string): Promise<void> {
  await api.post('/friends/requests', { receiverId });
}

export async function cancelFriendRequest(requestId: string): Promise<void> {
  await api.post(`/friends/requests/${requestId}/cancel`);
}
