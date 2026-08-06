import { Quiz, QuizResult } from '@prisma/client';
import prisma from '../config/database';
import { DifficultyLevel, QuizType } from '../types';

export class QuizRepository {
  async create(data: {
    userId: string;
    documentId: string;
    type: QuizType;
    title: string;
    questions: object;
    difficulty: DifficultyLevel;
  }): Promise<Quiz> {
    return prisma.quiz.create({ data });
  }

  async findById(id: string): Promise<Quiz | null> {
    return prisma.quiz.findUnique({ where: { id } });
  }

  async findByUserId(userId: string): Promise<Quiz[]> {
    return prisma.quiz.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { document: { select: { title: true } } },
    });
  }

  async findByDocumentId(documentId: string): Promise<Quiz[]> {
    return prisma.quiz.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createResult(data: {
    quizId: string;
    userId: string;
    score: number;
    total: number;
    percentage: number;
    answers: object;
    timeTakenSecs?: number;
  }): Promise<QuizResult> {
    return prisma.quizResult.create({ data });
  }

  async findResultsByUserId(userId: string): Promise<QuizResult[]> {
    return prisma.quizResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { quiz: { select: { title: true, type: true } } },
    });
  }

  async getAverageScore(userId: string): Promise<number> {
    const result = await prisma.quizResult.aggregate({
      where: { userId },
      _avg: { percentage: true },
    });
    return result._avg.percentage ?? 0;
  }

  async countByUserId(userId: string): Promise<number> {
    return prisma.quiz.count({ where: { userId } });
  }
}

export const quizRepository = new QuizRepository();
