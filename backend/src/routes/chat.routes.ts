import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createChatValidator,
  sendMessageValidator,
  chatIdValidator,
} from '../validators/chat.validator';

const router = Router();

router.use(authenticate);

// POST /api/chats
router.post('/', createChatValidator, validate, chatController.createChat.bind(chatController));

// GET /api/chats
router.get('/', chatController.getUserChats.bind(chatController));

// GET /api/chats/:chatId
router.get('/:chatId', chatIdValidator, validate, chatController.getChatHistory.bind(chatController));

// POST /api/chats/:chatId/messages
router.post(
  '/:chatId/messages',
  sendMessageValidator,
  validate,
  chatController.sendMessage.bind(chatController)
);

// DELETE /api/chats/:chatId
router.delete('/:chatId', chatIdValidator, validate, chatController.deleteChat.bind(chatController));

export default router;
