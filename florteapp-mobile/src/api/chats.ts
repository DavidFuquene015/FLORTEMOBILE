import { api, postFormData } from './client';
import type { Chat, Message, CreateChatPayload, SendMessagePayload } from '../types/chat';

interface ListChatsResponse {
  success: boolean;
  chats: Chat[];
}

interface GetMessagesResponse {
  success: boolean;
  messages: Message[];
}

interface CreateChatResponse {
  success: boolean;
  chat: Chat;
}

interface SendMessageResponse {
  success: boolean;
  message: Message;
}

export async function listChats(): Promise<Chat[]> {
  const { data } = await api.get<ListChatsResponse>('/chats');
  if (!data || !Array.isArray(data.chats)) return [];
  return data.chats;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function createChat(payload: CreateChatPayload): Promise<Chat> {
  const raw = Array.isArray(payload.memberIds) ? payload.memberIds : [];
  const memberIds: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const id = raw[i];
    if (id != null) {
      const s = String(id).trim();
      if (s) memberIds.push(s);
    }
  }
  if (memberIds.length === 0) {
    throw new Error('Se necesita al menos un participante.');
  }
  const invalidId = memberIds.find((id) => !UUID_REGEX.test(id));
  if (invalidId) {
    throw new Error('Uno de los IDs de participante no es válido. Prueba eligiendo de nuevo el contacto.');
  }
  const body = {
    isGroup: payload.isGroup ?? false,
    memberIds,
    ...(payload.name && payload.name.trim().length >= 2 ? { name: payload.name.trim() } : {}),
  };
  const { data } = await api.post<CreateChatResponse>('/chats', body);
  if (!data?.chat) {
    throw new Error('El servidor no devolvió el chat. Intenta de nuevo.');
  }
  return data.chat;
}

export async function getMessages(chatId: string): Promise<Message[]> {
  const { data } = await api.get<GetMessagesResponse>(`/chats/${chatId}/messages`);
  return data.messages ?? [];
}

export async function sendMessage(chatId: string, payload: SendMessagePayload): Promise<Message> {
  const { data } = await api.post<SendMessageResponse>(`/chats/${chatId}/messages`, payload);
  return data.message;
}

export async function uploadChatAttachment(
  chatId: string,
  uri: string,
  mimeType: string,
  fileName: string
): Promise<string> {
  const data = await postFormData<{ success: boolean; url?: string }>(
    `/chats/${chatId}/messages/attachment`,
    () => {
      const fd = new FormData();
      fd.append('file', { uri, type: mimeType, name: fileName } as any);
      return fd;
    }
  );
  if (!data?.url) throw new Error('No se obtuvo URL del adjunto');
  return data.url;
}

export async function deleteMessage(chatId: string, messageId: string): Promise<void> {
  await api.delete(`/chats/${chatId}/messages/${messageId}`);
}

export async function deleteChat(chatId: string): Promise<void> {
  await api.delete(`/chats/${chatId}`);
}
