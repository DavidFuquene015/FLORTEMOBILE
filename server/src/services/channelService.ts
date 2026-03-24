import type { Express } from 'express';
import { channelRepository } from '../repositories/channelRepository';
import { groupRepository } from '../repositories/groupRepository';
import { AppError } from '../utils/appError';
import { Channel, ChannelMessage, CreateChannelInput, CreateChannelMessageInput } from '../types/channel';
import { uploadBuffer } from './cloudinaryService';

async function requireChannelMember(channelId: string, userId: string): Promise<void> {
  const channel = await channelRepository.findById(channelId);
  if (!channel) {
    throw new AppError('Canal no encontrado', 404);
  }
  const group = await groupRepository.findById(channel.communityId);
  if (!group) {
    throw new AppError('Comunidad no encontrada', 404);
  }
  const role = await groupRepository.getMemberRole(channel.communityId, userId);
  if (!role && group.createdBy !== userId) {
    throw new AppError('No eres miembro de esta comunidad', 403);
  }
}

export const channelService = {
  async createChannel(input: CreateChannelInput): Promise<Channel> {
    if (!input.name.trim()) {
      throw new AppError('El nombre del canal es obligatorio', 400);
    }

    // Verificar que la comunidad existe
    const community = await groupRepository.findById(input.communityId);
    if (!community) {
      throw new AppError('Comunidad no encontrada', 404);
    }

    // Verificar que el nombre no esté duplicado en la misma comunidad
    const existingChannels = await channelRepository.listByCommunity(input.communityId);
    const nameExists = existingChannels.some(c => c.name.toLowerCase() === input.name.toLowerCase());
    if (nameExists) {
      throw new AppError('Ya existe un canal con ese nombre en esta comunidad', 400);
    }

    return await channelRepository.createChannel(input);
  },

  async listChannels(communityId: string): Promise<Channel[]> {
    return await channelRepository.listByCommunity(communityId);
  },

  async getChannel(id: string): Promise<Channel | null> {
    return await channelRepository.findById(id);
  },

  async deleteChannel(id: string): Promise<void> {
    const channel = await channelRepository.findById(id);
    if (!channel) {
      throw new AppError('Canal no encontrado', 404);
    }
    await channelRepository.deleteChannel(id);
  },

  async uploadAttachment(channelId: string, userId: string, file: Express.Multer.File): Promise<string> {
    await requireChannelMember(channelId, userId);
    if (!file.buffer?.length) {
      throw new AppError('Archivo vacío', 400);
    }
    return uploadBuffer(file.buffer, 'channels', {
      mimetype: file.mimetype,
      filename: file.originalname
    });
  },

  async createMessage(input: CreateChannelMessageInput): Promise<ChannelMessage> {
    await requireChannelMember(input.channelId, input.senderId);
    if (!input.content?.trim() && !input.attachmentUrl) {
      throw new AppError('El mensaje debe tener contenido o un archivo adjunto', 400);
    }
    let attachmentUrl = input.attachmentUrl;
    if (attachmentUrl?.startsWith('data:')) {
      const { uploadDataUrl } = await import('./cloudinaryService');
      attachmentUrl = await uploadDataUrl(attachmentUrl, 'channels') ?? attachmentUrl;
    }

    return await channelRepository.createMessage({
      ...input,
      attachmentUrl: attachmentUrl ?? input.attachmentUrl
    });
  },

  async listMessages(
    channelId: string,
    viewerId: string | undefined,
    limit: number = 100,
    offset: number = 0
  ): Promise<ChannelMessage[]> {
    const channel = await channelRepository.findById(channelId);
    if (!channel) {
      throw new AppError('Canal no encontrado', 404);
    }
    if (viewerId) {
      await requireChannelMember(channelId, viewerId);
    }

    return await channelRepository.listMessages(channelId, limit, offset);
  },

  async deleteMessage(id: string): Promise<void> {
    const message = await channelRepository.findMessageById(id);
    if (!message) {
      throw new AppError('Mensaje no encontrado', 404);
    }
    await channelRepository.deleteMessage(id);
  }
};















