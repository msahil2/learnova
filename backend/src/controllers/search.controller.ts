import { Request, Response, NextFunction } from 'express';
import { searchService } from '../services/search.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export class SearchController {
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const query = req.query.q as string;
      const mode = (req.query.mode as string) ?? 'hybrid';
      const topK = parseInt((req.query.topK as string) ?? '8', 10);

      let result;
      if (mode === 'semantic') {
        result = await searchService.semanticSearch(userId, query, topK);
      } else if (mode === 'keyword') {
        result = await searchService.keywordSearch(userId, query, topK);
      } else {
        result = await searchService.hybridSearch(userId, query, topK);
      }

      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
}

export const searchController = new SearchController();
