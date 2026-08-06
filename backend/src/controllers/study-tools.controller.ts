import { Request, Response, NextFunction } from 'express';
import { studyToolsService } from '../services/study-tools.service';
import { AuthenticatedRequest, QuizGenerateDto, SummaryDto, SubmitQuizDto } from '../types';
import { sendSuccess, sendCreated } from '../utils/response';

export class StudyToolsController {
  async generateSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const dto = req.body as SummaryDto;

      const summary = await studyToolsService.generateSummary(userId, dto);
      sendSuccess(res, { summary });
    } catch (err) {
      next(err);
    }
  }

  async generateFlashcards(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { documentId, count } = req.body as { documentId: string; count?: number };

      const flashcards = await studyToolsService.generateFlashcards(userId, documentId, count);
      sendSuccess(res, { flashcards });
    } catch (err) {
      next(err);
    }
  }

  async generateQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const dto = req.body as QuizGenerateDto;

      const quiz = await studyToolsService.generateQuiz(userId, dto);
      sendCreated(res, quiz, 'Quiz generated');
    } catch (err) {
      next(err);
    }
  }

  async submitQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { quizId } = req.params;
      const body = req.body as Omit<SubmitQuizDto, 'quizId'>;

      const result = await studyToolsService.submitQuiz(userId, { ...body, quizId });
      sendSuccess(res, result, 'Quiz submitted successfully');
    } catch (err) {
      next(err);
    }
  }

  async generateBulletNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { documentId } = req.body as { documentId: string };

      const notes = await studyToolsService.generateBulletNotes(userId, documentId);
      sendSuccess(res, { notes });
    } catch (err) {
      next(err);
    }
  }

  async getUserQuizzes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const quizzes = await studyToolsService.getUserQuizzes(userId);
      sendSuccess(res, quizzes);
    } catch (err) {
      next(err);
    }
  }

  async getQuizResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const results = await studyToolsService.getQuizResults(userId);
      sendSuccess(res, results);
    } catch (err) {
      next(err);
    }
  }
}

export const studyToolsController = new StudyToolsController();
