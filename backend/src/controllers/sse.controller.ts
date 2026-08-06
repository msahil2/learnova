import { Request, Response } from 'express';
import { sseService } from '../services/sse.service';
import { AuthenticatedRequest } from '../types';
import { logger } from '../config/logger';

export class SseController {
  /**
   * GET /api/events
   * Opens a persistent SSE connection for the authenticated user.
   */
  subscribe(req: Request, res: Response): void {
    const { userId } = (req as AuthenticatedRequest).user;

    sseService.addClient(userId, res);

    // Clean up when the client disconnects
    req.on('close', () => {
      sseService.removeClient(userId, res);
    });

    req.on('error', (err) => {
      logger.warn(`[SSE] Request error for ${userId}`, { err });
      sseService.removeClient(userId, res);
    });
  }
}

export const sseController = new SseController();
