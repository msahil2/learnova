import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export class AnalyticsController {
  async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const stats = await analyticsService.getDashboardStats(userId);
      sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
