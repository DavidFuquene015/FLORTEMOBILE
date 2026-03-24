import { api, postFormData } from './client';
import type {
  Channel,
  ChannelMessage,
  CreateChannelPayload,
  CreateChannelMessagePayload,
} from '../types/channel';

interface ListChannelsResponse {
  success: boolean;
  channels: Channel[];
}

interface ChannelResponse {
  success: boolean;
  channel: Channel;
}

interface ListMessagesResponse {
  success: boolean;
  messages: ChannelMessage[];
}

interface MessageResponse {
  success: boolean;
  message: ChannelMessage;
}

export async function listChannels(communityId: string): Promise<Channel[]> {
  const { data } = await api.get<ListChannelsResponse>(`/groups/${communityId}/channels`);
  return Array.isArray(data?.channels) ? data.channels : [];
}

export async function getChannel(channelId: string): Promise<Channel> {
  const { data } = await api.get<ChannelResponse>(`/groups/channels/${channelId}`);
  if (!data?.channel) throw new Error('Canal no encontrado');
  return data.channel;
}

export async function createChannel(payload: CreateChannelPayload): Promise<Channel> {
  const { data } = await api.post<ChannelResponse>(
    `/groups/${payload.communityId}/channels`,
    payload
  );
  if (!data?.channel) throw new Error('No se pudo crear el canal');
  return data.channel;
}

export async function deleteChannel(channelId: string): Promise<void> {
  await api.delete(`/groups/channels/${channelId}`);
}

export async function listChannelMessages(
  channelId: string,
  limit = 100,
  offset = 0
): Promise<ChannelMessage[]> {
  const { data } = await api.get<ListMessagesResponse>(
    `/groups/channels/${channelId}/messages`,
    { params: { limit, offset } }
  );
  return Array.isArray(data?.messages) ? data.messages : [];
}

export async function createChannelMessage(
  channelId: string,
  payload: CreateChannelMessagePayload
): Promise<ChannelMessage> {
  const { data } = await api.post<MessageResponse>(
    `/groups/channels/${channelId}/messages`,
    payload
  );
  if (!data?.message) throw new Error('No se pudo enviar el mensaje');
  return data.message;
}

export async function deleteChannelMessage(messageId: string): Promise<void> {
  await api.delete(`/groups/channels/messages/${messageId}`);
}

export async function uploadChannelAttachment(
  channelId: string,
  uri: string,
  mimeType: string,
  fileName: string
): Promise<string> {
  const data = await postFormData<{ success: boolean; url?: string }>(
    `/groups/channels/${channelId}/messages/attachment`,
    () => {
      const fd = new FormData();
      fd.append('file', { uri, type: mimeType, name: fileName } as any);
      return fd;
    }
  );
  if (!data?.url) throw new Error('No se obtuvo URL del adjunto');
  return data.url;
}
