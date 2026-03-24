import { Request, Response } from 'express';
import { chatService } from '../services/chatService';
import { createChatSchema, sendMessageSchema } from '../validators/chatValidators';
import { AppError } from '../utils/appError';

export const chatController = {
  createChat: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const data = createChatSchema.parse(req.body);
    if (!data.memberIds?.length) {
      throw new AppError('Se necesita al menos un participante.', 400);
    }
    const chat = await chatService.createChat({
      ...data,
      createdBy: userId
    });
    res.status(201).json({ success: true, chat });
  },

  listChats: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const chats = await chatService.listUserChats(userId);
    res.json({ success: true, chats });
  },

  getMessages: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const { chatId } = req.params;
    const messages = await chatService.getMessages(chatId, userId);
    res.json({ success: true, messages });
  },

  uploadAttachment: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const { chatId } = req.params;
    const file = req.file;
    if (!file?.buffer?.length) {
      throw new AppError('No se recibió ningún archivo', 400);
    }
    const url = await chatService.uploadAttachment(chatId, userId, file);
    res.json({ success: true, url });
  },

  sendMessage: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const { chatId } = req.params;
    const data = sendMessageSchema.parse(req.body);
    const message = await chatService.sendMessage({
      chatId,
      senderId: userId,
      content: data.content?.trim() ?? '',
      attachmentUrl: data.attachmentUrl ?? undefined,
      sharedPostId: data.sharedPostId ?? undefined,
      replyToMessageId: data.replyToMessageId ?? undefined
    });
    res.status(201).json({ success: true, message });
  },

  deleteMessage: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const { chatId, messageId } = req.params;
    await chatService.deleteMessage(messageId, userId, chatId);
    res.json({ success: true });
  },

  deleteChat: async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) throw new AppError('Autenticación requerida', 401);
    const { chatId } = req.params;
    await chatService.deleteChat(chatId, userId);
    res.json({ success: true });
  }
};
