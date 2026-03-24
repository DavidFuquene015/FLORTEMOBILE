import { Router } from 'express';
import { chatController } from '../controllers/chatController';
import { requireAuth } from '../middleware/authMiddleware';
import { chatAttachmentUpload } from '../config/storage';

const router = Router();

router.post('/', requireAuth, chatController.createChat);
router.get('/', requireAuth, chatController.listChats);
router.get('/:chatId/messages', requireAuth, chatController.getMessages);
router.post(
  '/:chatId/messages/attachment',
  requireAuth,
  chatAttachmentUpload.single('file'),
  chatController.uploadAttachment
);
router.post('/:chatId/messages', requireAuth, chatController.sendMessage);
router.delete('/:chatId/messages/:messageId', requireAuth, chatController.deleteMessage);
router.delete('/:chatId', requireAuth, chatController.deleteChat);

export default router;
