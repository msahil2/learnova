import fs from 'fs';
import path from 'path';
import { config } from '../config/env';
import { logger } from '../config/logger';
import { TextChunk, RetrievedSource } from '../types';
import { ollamaService } from './ollama.service';

interface VectorEntry {
  embedding: number[];
  content: string;
  chunkIndex: number;
}

interface VectorStore {
  documentId: string;
  vectors: VectorEntry[];
  createdAt: string;
}

/**
 * Pure-TypeScript FAISS-like vector store backed by JSON files.
 * For production you would swap this with faiss-node or hnswlib-node.
 * The interface is identical — just replace the file I/O with native bindings.
 */
export class VectorStoreService {
  private readonly indexDir = config.FAISS_INDEX_DIR;

  constructor() {
    if (!fs.existsSync(this.indexDir)) {
      fs.mkdirSync(this.indexDir, { recursive: true });
    }
  }

  private getIndexPath(documentId: string): string {
    return path.join(this.indexDir, `${documentId}.json`);
  }

  /**
   * Build vector index from text chunks.
   * Generates embeddings for every chunk and persists to disk.
   */
  async buildIndex(chunks: TextChunk[], documentId: string): Promise<string> {
    logger.info(`[VectorStore] Building index for ${documentId} (${chunks.length} chunks)…`);

    const vectors: VectorEntry[] = [];

    for (const chunk of chunks) {
      const embedding = await ollamaService.embed(chunk.content);
      vectors.push({
        embedding,
        content: chunk.content,
        chunkIndex: chunk.metadata.chunkIndex,
      });
    }

    const store: VectorStore = {
      documentId,
      vectors,
      createdAt: new Date().toISOString(),
    };

    const indexPath = this.getIndexPath(documentId);
    fs.writeFileSync(indexPath, JSON.stringify(store), 'utf-8');

    logger.info(`[VectorStore] Index saved to ${indexPath}`);
    return indexPath;
  }

  /**
   * Cosine similarity between two vectors.
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Retrieve the top-K most relevant chunks for a query.
   */
  async retrieve(
    query: string,
    documentId: string,
    topK = config.TOP_K_RESULTS
  ): Promise<RetrievedSource[]> {
    const indexPath = this.getIndexPath(documentId);

    if (!fs.existsSync(indexPath)) {
      logger.warn(`[VectorStore] No index found for ${documentId}`);
      return [];
    }

    const store: VectorStore = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    const queryEmbedding = await ollamaService.embed(query);

    const scored = store.vectors.map((entry) => ({
      content: entry.content,
      chunkIndex: entry.chunkIndex,
      score: this.cosineSimilarity(queryEmbedding, entry.embedding),
    }));

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  /**
   * Delete the index for a document.
   */
  deleteIndex(documentId: string): void {
    const indexPath = this.getIndexPath(documentId);
    if (fs.existsSync(indexPath)) {
      fs.unlinkSync(indexPath);
      logger.info(`[VectorStore] Deleted index for ${documentId}`);
    }
  }

  /**
   * Check if an index exists for a document.
   */
  indexExists(documentId: string): boolean {
    return fs.existsSync(this.getIndexPath(documentId));
  }

  /**
   * Return all stored chunks (without embeddings) for keyword search.
   */
  async getAllChunks(documentId: string): Promise<Array<{ content: string; chunkIndex: number }>> {
    const indexPath = this.getIndexPath(documentId);
    if (!fs.existsSync(indexPath)) return [];

    const store: VectorStore = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    return store.vectors.map((v) => ({
      content: v.content,
      chunkIndex: v.chunkIndex,
    }));
  }
}

export const vectorStoreService = new VectorStoreService();
