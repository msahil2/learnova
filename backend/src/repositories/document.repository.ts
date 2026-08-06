import { Document, DocumentStatus } from '@prisma/client';
import prisma from '../config/database';
import { PaginatedResult } from '../types';

export class DocumentRepository {
  async create(data: {
    userId: string;
    title: string;
    originalName: string;
    s3Key: string;
    s3Url: string;
  }): Promise<Document> {
    return prisma.document.create({ data });
  }

  async findById(id: string): Promise<Document | null> {
    return prisma.document.findUnique({ where: { id } });
  }

  async findByIdAndUserId(id: string, userId: string): Promise<Document | null> {
    return prisma.document.findFirst({ where: { id, userId } });
  }

  async findByUserId(
    userId: string,
    page = 1,
    limit = 10
  ): Promise<PaginatedResult<Document>> {
    const skip = (page - 1) * limit;

    const [items, total] = await prisma.$transaction([
      prisma.document.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.document.count({ where: { userId } }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStatus(
    id: string,
    status: DocumentStatus,
    extra?: {
      pageCount?: number;
      wordCount?: number;
      faissIndexPath?: string;
    }
  ): Promise<Document> {
    return prisma.document.update({
      where: { id },
      data: { status, ...extra },
    });
  }

  async delete(id: string): Promise<Document> {
    return prisma.document.delete({ where: { id } });
  }

  async countByUserId(userId: string): Promise<number> {
    return prisma.document.count({ where: { userId } });
  }
}

export const documentRepository = new DocumentRepository();
