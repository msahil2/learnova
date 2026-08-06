import { Request, Response, NextFunction } from 'express';
import { ragService } from '../services/rag.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendCreated } from '../utils/response';

export class ChatController {
  async createChat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { documentId, title } = req.body as { documentId: string; title?: string };

      const chat = await ragService.createChat(userId, documentId, title);
      sendCreated(res, chat, 'Chat created');
    } catch (err) {
      next(err);
    }
  }

  async sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { chatId } = req.params;
      const { question } = req.body as { question: string };

      const response = await ragService.askQuestion(chatId, userId, question);
      sendSuccess(res, response);
    } catch (err) {
      next(err);
    }
  }

  async getChatHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { chatId } = req.params;

      const chat = await ragService.getChatHistory(chatId, userId);
      sendSuccess(res, chat);
    } catch (err) {
      next(err);
    }
  }

  async getUserChats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const chats = await ragService.getUserChats(userId);
      sendSuccess(res, chats);
    } catch (err) {
      next(err);
    }
  }

  async deleteChat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { chatId } = req.params;

      await ragService.deleteChat(chatId, userId);
      sendSuccess(res, null, 'Chat deleted');
    } catch (err) {
      next(err);
    }
  }
}

export const chatController = new ChatController();
