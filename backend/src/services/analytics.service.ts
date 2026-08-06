import { documentRepository } from '../repositories/document.repository';
import { chatRepository } from '../repositories/chat.repository';
import { quizRepository } from '../repositories/quiz.repository';
import { DashboardStats } from '../types';
import prisma from '../config/database';

export class AnalyticsService {
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const [totalDocuments, totalChats, totalQuizzes, avgQuizScore] = await Promise.all([
      documentRepository.countByUserId(userId),
      chatRepository.countByUserId(userId),
      quizRepository.countByUserId(userId),
      quizRepository.getAverageScore(userId),
    ]);

    // Recent activity (last 10 items across all types)
    const [recentDocs, recentChats, recentQuizResults] = await Promise.all([
      prisma.document.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { title: true, createdAt: true },
      }),
      prisma.chat.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: { title: true, createdAt: true },
      }),
      prisma.quizResult.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: { score: true, total: true, createdAt: true },
      }),
    ]);

    const recentActivity = [
      ...recentDocs.map((d) => ({
        type: 'UPLOAD' as const,
        description: `Uploaded "${d.title}"`,
        createdAt: d.createdAt,
      })),
      ...recentChats.map((c) => ({
        type: 'CHAT' as const,
        description: `Chat: "${c.title}"`,
        createdAt: c.createdAt,
      })),
      ...recentQuizResults.map((r) => ({
        type: 'QUIZ' as const,
        description: `Quiz result: ${r.score}/${r.total}`,
        createdAt: r.createdAt,
      })),
    ]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10);

    return {
      totalDocuments,
      totalChats,
      totalQuizzes,
      avgQuizScore: Math.round(avgQuizScore),
      recentActivity,
    };
  }
}

export const analyticsService = new AnalyticsService();
