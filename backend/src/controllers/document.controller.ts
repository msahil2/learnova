import { Request, Response, NextFunction } from 'express';
import { documentService } from '../services/document.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendCreated } from '../utils/response';

export class DocumentController {
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;

      if (!req.file) {
        res.status(400).json({ success: false, message: 'No PDF file provided' });
        return;
      }

      const document = await documentService.uploadDocument(userId, req.file);
      sendCreated(res, document, 'Document uploaded. Processing started in background.');
    } catch (err) {
      next(err);
    }
  }

  async getDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const page = parseInt((req.query.page as string) ?? '1', 10);
      const limit = parseInt((req.query.limit as string) ?? '10', 10);

      const result = await documentService.getDocuments(userId, page, limit);
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id } = req.params;

      const document = await documentService.getDocument(id, userId);
      sendSuccess(res, document);
    } catch (err) {
      next(err);
    }
  }

  async deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id } = req.params;

      await documentService.deleteDocument(id, userId);
      sendSuccess(res, null, 'Document deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  async getPresignedUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id } = req.params;

      const url = await documentService.getPresignedUrl(id, userId);
      sendSuccess(res, { url });
    } catch (err) {
      next(err);
    }
  }
}

export const documentController = new DocumentController();
