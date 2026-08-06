import pdfParse from 'pdf-parse';
import { TextChunk } from '../types';
import { config } from '../config/env';
import { logger } from '../config/logger';

export class PdfProcessorService {
  /**
   * Extracts raw text from a PDF buffer.
   */
  async extractText(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
    const data = await pdfParse(buffer);
    return {
      text: data.text,
      pageCount: data.numpages,
    };
  }

  /**
   * Splits text into overlapping chunks for embedding.
   * Uses a sliding-window approach with configurable size and overlap.
   */
  chunkText(
    text: string,
    documentId: string,
    chunkSize = config.CHUNK_SIZE,
    overlap = config.CHUNK_OVERLAP
  ): TextChunk[] {
    // Normalize whitespace
    const normalized = text.replace(/\s+/g, ' ').trim();

    if (!normalized) {
      return [];
    }

    const words = normalized.split(' ');
    const chunks: TextChunk[] = [];
    let chunkIndex = 0;
    let i = 0;

    while (i < words.length) {
      const end = Math.min(i + chunkSize, words.length);
      const chunkWords = words.slice(i, end);
      const content = chunkWords.join(' ').trim();

      if (content.length > 0) {
        chunks.push({
          content,
          metadata: {
            documentId,
            chunkIndex,
          },
        });
        chunkIndex++;
      }

      // Advance with overlap
      i += chunkSize - overlap;
    }

    logger.debug(`[PdfProcessor] Created ${chunks.length} chunks for document ${documentId}`);
    return chunks;
  }

  /**
   * Returns word count from text.
   */
  countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }
}

export const pdfProcessorService = new PdfProcessorService();
