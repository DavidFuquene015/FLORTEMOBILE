import { isAxiosError } from 'axios';
import { apiClient } from './apiClient';
import { Chat, CreateChatPayload, Message, SendMessagePayload } from '../types/chat';

const toIso = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  return String(value);
};

/** Normaliza respuestas REST (camelCase o snake_case) y fechas serializadas. */
const normalizeChat = (raw: Record<string, unknown>): Chat | null => {
  const id = String(raw.id ?? '');
  if (!id) return null;
  const lastAt = raw.lastMessageAt ?? raw.last_message_at;
  const lastMsg = raw.lastMessage ?? raw.last_message;
  return {
    id,
    name: (raw.name as string | null | undefined) ?? null,
    isGroup: Boolean(raw.isGroup ?? raw.is_group),
    createdBy: String(raw.createdBy ?? raw.created_by ?? ''),
    createdAt: toIso(raw.createdAt ?? raw.created_at),
    lastMessageAt: lastAt != null && lastAt !== '' ? toIso(lastAt) : null,
    lastMessage: lastMsg != null ? String(lastMsg) : null
  };
};

const normalizeMessage = (raw: Record<string, unknown>): Message | null => {
  const id = String(raw.id ?? '');
  if (!id) return null;
  return {
    id,
    chatId: String(raw.chatId ?? raw.chat_id ?? ''),
    senderId: String(raw.senderId ?? raw.sender_id ?? ''),
    content: String(raw.content ?? ''),
    attachmentUrl: (raw.attachmentUrl ?? raw.attachment_url ?? null) as string | null,
    sharedPostId: (raw.sharedPostId ?? raw.shared_post_id ?? null) as string | null,
    createdAt: toIso(raw.createdAt ?? raw.created_at)
  };
};

export const chatService = {
  async listChats(): Promise<Chat[]> {
    const { data } = await apiClient.get<{ success: boolean; chats?: unknown[] }>('/chats');
    if (!Array.isArray(data?.chats)) return [];
    const list: Chat[] = [];
    for (const item of data.chats) {
      if (item && typeof item === 'object') {
        const c = normalizeChat(item as Record<string, unknown>);
        if (c) list.push(c);
      }
    }
    return list;
  },

  async createChat(payload: CreateChatPayload): Promise<Chat> {
    const { data } = await apiClient.post<{ success: boolean; chat?: unknown }>('/chats', payload);
    const raw = data?.chat;
    if (!raw || typeof raw !== 'object') {
      throw new Error('El servidor no devolvió el chat. Intenta de nuevo.');
    }
    const chat = normalizeChat(raw as Record<string, unknown>);
    if (!chat) {
      throw new Error('El servidor devolvió un chat inválido. Intenta de nuevo.');
    }
    return chat;
  },

  async listMessages(chatId: string): Promise<Message[]> {
    const { data } = await apiClient.get<{ success: boolean; messages?: unknown[] }>(`/chats/${chatId}/messages`);
    if (!Array.isArray(data?.messages)) return [];
    const list: Message[] = [];
    for (const item of data.messages) {
      if (item && typeof item === 'object') {
        const m = normalizeMessage(item as Record<string, unknown>);
        if (m) list.push(m);
      }
    }
    return list;
  },

  async sendMessage(chatId: string, payload: SendMessagePayload): Promise<Message> {
    const { data } = await apiClient.post<{ success: boolean; message: unknown }>(`/chats/${chatId}/messages`, payload);
    const raw = data?.message;
    if (!raw || typeof raw !== 'object') {
      throw new Error('El servidor no devolvió el mensaje.');
    }
    const message = normalizeMessage(raw as Record<string, unknown>);
    if (!message) {
      throw new Error('El servidor devolvió un mensaje inválido.');
    }
    return message;
  },

  async deleteChat(chatId: string): Promise<void> {
    await apiClient.delete(`/chats/${chatId}`);
  },

  async deleteMessage(chatId: string, messageId: string): Promise<void> {
    await apiClient.delete(`/chats/${chatId}/messages/${messageId}`);
  }
};

export function getChatApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    if (body?.message && typeof body.message === 'string') return body.message;
    if (error.response?.status === 401) return 'Sesión expirada o no válida. Vuelve a iniciar sesión.';
    if (error.response?.status === 403) return 'No tienes permiso para esta acción.';
    if (error.response?.status === 404) return 'Recurso no encontrado.';
    if (error.response?.status === 500) return 'Error en el servidor. Revisa la base de datos y los logs del API.';
    return error.message || 'Error de red al contactar el servidor.';
  }
  if (error instanceof Error) return error.message;
  return 'Error desconocido.';
}
