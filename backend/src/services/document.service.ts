import { Document } from '@prisma/client';
import { documentRepository } from '../repositories/document.repository';
import { s3Service } from './s3.service';
import { pdfProcessorService } from './pdf-processor.service';
import { vectorStoreService } from './vector-store.service';
import { sseService } from './sse.service';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { PaginatedResult } from '../types';
import { logger } from '../config/logger';

export class DocumentService {
  async uploadDocument(userId: string, file: Express.Multer.File): Promise<Document> {
    const { s3Key, s3Url } = await s3Service.uploadPdf(file.buffer, file.originalname, userId);

    const title = file.originalname.replace(/\.pdf$/i, '');
    const document = await documentRepository.create({
      userId, title, originalName: file.originalname, s3Key, s3Url,
    });

    sseService.sendToUser(userId, {
      type: 'document:processing',
      payload: { documentId: document.id, title: document.title, message: 'Processing started…', progress: 0 },
    });

    this.processDocumentAsync(document.id, file.buffer, userId).catch((err) => {
      logger.error('[DocumentService] Background processing failed', { documentId: document.id, err });
    });

    return document;
  }

  private async processDocumentAsync(documentId: string, buffer: Buffer, userId: string): Promise<void> {
    try {
      sseService.sendToUser(userId, {
        type: 'document:processing',
        payload: { documentId, message: 'Extracting text from PDF…', progress: 25 },
      });

      const { text, pageCount } = await pdfProcessorService.extractText(buffer);
      const wordCount = pdfProcessorService.countWords(text);
      const chunks = pdfProcessorService.chunkText(text, documentId);

      if (chunks.length === 0) {
        await documentRepository.updateStatus(documentId, 'FAILED');
        sseService.sendToUser(userId, {
          type: 'document:failed',
          payload: { documentId, message: 'No text could be extracted from this PDF.' },
        });
        return;
      }

      sseService.sendToUser(userId, {
        type: 'document:processing',
        payload: { documentId, message: `Building AI index for ${chunks.length} chunks…`, progress: 55 },
      });

      const faissIndexPath = await vectorStoreService.buildIndex(chunks, documentId);

      sseService.sendToUser(userId, {
        type: 'document:processing',
        payload: { documentId, message: 'Finalising…', progress: 90 },
      });

      await documentRepository.updateStatus(documentId, 'READY', { pageCount, wordCount, faissIndexPath });

      const finalDoc = await documentRepository.findById(documentId);
      sseService.sendToUser(userId, {
        type: 'document:ready',
        payload: { documentId, title: finalDoc?.title, pageCount, wordCount, message: 'Document ready!', progress: 100 },
      });

      logger.info(`[DocumentService] Processing complete: ${documentId}`);
    } catch (err) {
      await documentRepository.updateStatus(documentId, 'FAILED');
      sseService.sendToUser(userId, {
        type: 'document:failed',
        payload: { documentId, message: 'Processing failed. Please try re-uploading.' },
      });
      throw err;
    }
  }

  async getDocuments(userId: string, page: number, limit: number): Promise<PaginatedResult<Document>> {
    return documentRepository.findByUserId(userId, page, limit);
  }

  async getDocument(documentId: string, userId: string): Promise<Document> {
    const document = await documentRepository.findByIdAndUserId(documentId, userId);
    if (!document) throw new NotFoundError('Document');
    return document;
  }

  async deleteDocument(documentId: string, userId: string): Promise<void> {
    const document = await documentRepository.findById(documentId);
    if (!document) throw new NotFoundError('Document');
    if (document.userId !== userId) throw new ForbiddenError('Access denied');
    await s3Service.deletePdf(document.s3Key);
    vectorStoreService.deleteIndex(documentId);
    await documentRepository.delete(documentId);
    logger.info(`[DocumentService] Deleted ${documentId}`);
  }

  async getPresignedUrl(documentId: string, userId: string): Promise<string> {
    const document = await documentRepository.findByIdAndUserId(documentId, userId);
    if (!document) throw new NotFoundError('Document');
    return s3Service.getPresignedUrl(document.s3Key);
  }
}

export const documentService = new DocumentService();
