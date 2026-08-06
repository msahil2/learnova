import { documentRepository } from '../repositories/document.repository';
import { vectorStoreService } from './vector-store.service';
import { ollamaService } from './ollama.service';
import { ValidationError } from '../utils/errors';
import { logger } from '../config/logger';

export interface SearchResult {
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  content: string;
  score: number;
  matchType: 'semantic' | 'keyword';
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  totalResults: number;
  searchType: 'semantic' | 'keyword' | 'hybrid';
}

export class SearchService {
  /**
   * Semantic search — embeds the query and retrieves nearest chunks
   * across all READY documents owned by the user.
   */
  async semanticSearch(
    userId: string,
    query: string,
    topK = 8
  ): Promise<SearchResponse> {
    if (!query || query.trim().length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }

    // Fetch all ready documents for this user
    const { items: documents } = await documentRepository.findByUserId(userId, 1, 100);
    const readyDocs = documents.filter((d) => d.status === 'READY' && d.faissIndexPath);

    if (readyDocs.length === 0) {
      return { query, results: [], totalResults: 0, searchType: 'semantic' };
    }

    logger.debug(`[Search] Semantic search across ${readyDocs.length} documents`);

    // Search each document's FAISS index in parallel
    const allResults = await Promise.all(
      readyDocs.map(async (doc) => {
        try {
          const chunks = await vectorStoreService.retrieve(query, doc.id, topK);
          return chunks.map((chunk) => ({
            documentId: doc.id,
            documentTitle: doc.title,
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            score: chunk.score,
            matchType: 'semantic' as const,
          }));
        } catch (err) {
          logger.warn(`[Search] Failed to search doc ${doc.id}`, { err });
          return [];
        }
      })
    );

    const results = allResults
      .flat()
      .filter((r) => r.score > 0.3)          // minimum relevance threshold
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return {
      query,
      results,
      totalResults: results.length,
      searchType: 'semantic',
    };
  }

  /**
   * Keyword search — simple substring match across chunk content in all
   * FAISS indexes for the user. No LLM call needed.
   */
  async keywordSearch(
    userId: string,
    query: string,
    topK = 8
  ): Promise<SearchResponse> {
    if (!query || query.trim().length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }

    const { items: documents } = await documentRepository.findByUserId(userId, 1, 100);
    const readyDocs = documents.filter((d) => d.status === 'READY' && d.faissIndexPath);

    if (readyDocs.length === 0) {
      return { query, results: [], totalResults: 0, searchType: 'keyword' };
    }

    const lowerQuery = query.toLowerCase();
    const queryTerms = lowerQuery.split(/\s+/).filter(Boolean);

    const results: SearchResult[] = [];

    for (const doc of readyDocs) {
      try {
        // Read the raw FAISS index JSON (which has chunk contents)
        const chunks = await vectorStoreService.getAllChunks(doc.id);
        for (const chunk of chunks) {
          const lowerContent = chunk.content.toLowerCase();
          // Score = fraction of query terms found in the chunk
          const matchedTerms = queryTerms.filter((t) => lowerContent.includes(t));
          if (matchedTerms.length === 0) continue;

          const score = matchedTerms.length / queryTerms.length;
          results.push({
            documentId: doc.id,
            documentTitle: doc.title,
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            score,
            matchType: 'keyword',
          });
        }
      } catch (err) {
        logger.warn(`[Search] Keyword search failed for doc ${doc.id}`, { err });
      }
    }

    const topResults = results
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return {
      query,
      results: topResults,
      totalResults: topResults.length,
      searchType: 'keyword',
    };
  }

  /**
   * Hybrid search — runs semantic + keyword in parallel and merges,
   * de-duplicating by (documentId, chunkIndex).
   */
  async hybridSearch(
    userId: string,
    query: string,
    topK = 10
  ): Promise<SearchResponse> {
    const [semantic, keyword] = await Promise.all([
      this.semanticSearch(userId, query, topK),
      this.keywordSearch(userId, query, topK),
    ]);

    // Merge and de-duplicate — semantic results ranked higher
    const seen = new Set<string>();
    const merged: SearchResult[] = [];

    for (const r of [...semantic.results, ...keyword.results]) {
      const key = `${r.documentId}:${r.chunkIndex}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(r);
      }
    }

    // Re-score merged list by weighted average (semantic weight = 0.7)
    const rescored = merged
      .sort((a, b) => {
        const wa = a.matchType === 'semantic' ? a.score * 0.7 : a.score * 0.3;
        const wb = b.matchType === 'semantic' ? b.score * 0.7 : b.score * 0.3;
        return wb - wa;
      })
      .slice(0, topK);

    return {
      query,
      results: rescored,
      totalResults: rescored.length,
      searchType: 'hybrid',
    };
  }
}

export const searchService = new SearchService();
