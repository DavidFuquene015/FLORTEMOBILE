import { api } from './client';
import type { Notification } from '../types/notification';

interface ListNotificationsResponse {
  success: boolean;
  notifications: Notification[];
}

export async function listNotifications(limit = 50): Promise<Notification[]> {
  const { data } = await api.get<ListNotificationsResponse>('/notifications', {
    params: { limit },
  });
  return data.notifications ?? [];
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await api.post(`/notifications/${id}/read`);
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await api.post('/notifications/read-all');
}
