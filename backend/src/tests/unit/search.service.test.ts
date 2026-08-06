process.env.DATABASE_URL        = 'postgresql://test:test@localhost/test';
process.env.JWT_ACCESS_SECRET   = 'test-access-secret-at-least-32-chars';
process.env.JWT_REFRESH_SECRET  = 'test-refresh-secret-at-least-32-chars';
process.env.AWS_ACCESS_KEY_ID      = 'test';
process.env.AWS_SECRET_ACCESS_KEY  = 'test';
process.env.AWS_S3_BUCKET_NAME     = 'test-bucket';
process.env.FAISS_INDEX_DIR        = '/tmp/test-faiss';
process.env.OLLAMA_BASE_URL        = 'http://localhost:11434';

import { SearchService } from '../../services/search.service';
import { documentRepository } from '../../repositories/document.repository';
import { vectorStoreService } from '../../services/vector-store.service';
import { ValidationError } from '../../utils/errors';

jest.mock('../../repositories/document.repository');
jest.mock('../../services/vector-store.service');
jest.mock('../../config/database', () => ({ default: {} }));

const mockDocRepo = documentRepository as jest.Mocked<typeof documentRepository>;
const mockVectorStore = vectorStoreService as jest.Mocked<typeof vectorStoreService>;

describe('SearchService', () => {
  let service: SearchService;

  const readyDoc = {
    id: 'doc-1',
    userId: 'user-1',
    title: 'Biology Notes',
    originalName: 'bio.pdf',
    s3Key: 'uploads/user-1/bio.pdf',
    s3Url: 'https://s3.amazonaws.com/bucket/bio.pdf',
    status: 'READY' as const,
    pageCount: 10,
    wordCount: 5000,
    faissIndexPath: '/tmp/test-faiss/doc-1.json',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SearchService();
  });

  // ── Input validation ───────────────────────────────────────────────────
  describe('input validation', () => {
    it('should throw ValidationError for empty query', async () => {
      await expect(service.semanticSearch('user-1', '')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for single character query', async () => {
      await expect(service.semanticSearch('user-1', 'a')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace-only query', async () => {
      await expect(service.keywordSearch('user-1', '   ')).rejects.toThrow(ValidationError);
    });
  });

  // ── No documents ────────────────────────────────────────────────────────
  describe('when user has no ready documents', () => {
    beforeEach(() => {
      mockDocRepo.findByUserId.mockResolvedValue({
        items: [], total: 0, page: 1, limit: 100, totalPages: 0,
      });
    });

    it('semantic search should return empty results', async () => {
      const result = await service.semanticSearch('user-1', 'photosynthesis');
      expect(result.results).toHaveLength(0);
      expect(result.totalResults).toBe(0);
    });

    it('keyword search should return empty results', async () => {
      const result = await service.keywordSearch('user-1', 'mitosis');
      expect(result.results).toHaveLength(0);
    });
  });

  // ── Semantic search ────────────────────────────────────────────────────
  describe('semanticSearch', () => {
    beforeEach(() => {
      mockDocRepo.findByUserId.mockResolvedValue({
        items: [readyDoc], total: 1, page: 1, limit: 100, totalPages: 1,
      });
    });

    it('should include documentTitle in results', async () => {
      mockVectorStore.retrieve.mockResolvedValue([
        { content: 'Photosynthesis is the process…', chunkIndex: 0, score: 0.9 },
      ]);

      const result = await service.semanticSearch('user-1', 'photosynthesis');
      expect(result.results[0].documentTitle).toBe('Biology Notes');
    });

    it('should filter out results below score threshold (0.3)', async () => {
      mockVectorStore.retrieve.mockResolvedValue([
        { content: 'Unrelated content here', chunkIndex: 1, score: 0.1 },
        { content: 'Photosynthesis process',  chunkIndex: 2, score: 0.85 },
      ]);

      const result = await service.semanticSearch('user-1', 'photosynthesis');
      expect(result.results).toHaveLength(1);
      expect(result.results[0].score).toBe(0.85);
    });

    it('should sort results by score descending', async () => {
      mockVectorStore.retrieve.mockResolvedValue([
        { content: 'Low relevance', chunkIndex: 0, score: 0.4 },
        { content: 'High relevance', chunkIndex: 1, score: 0.95 },
        { content: 'Medium relevance', chunkIndex: 2, score: 0.65 },
      ]);

      const result = await service.semanticSearch('user-1', 'test');
      expect(result.results[0].score).toBeGreaterThan(result.results[1].score);
      expect(result.results[1].score).toBeGreaterThan(result.results[2].score);
    });

    it('should set searchType to "semantic"', async () => {
      mockVectorStore.retrieve.mockResolvedValue([]);
      const result = await service.semanticSearch('user-1', 'query');
      expect(result.searchType).toBe('semantic');
    });

    it('should include the original query in the response', async () => {
      mockVectorStore.retrieve.mockResolvedValue([]);
      const result = await service.semanticSearch('user-1', 'mitochondria');
      expect(result.query).toBe('mitochondria');
    });
  });

  // ── Keyword search ─────────────────────────────────────────────────────
  describe('keywordSearch', () => {
    beforeEach(() => {
      mockDocRepo.findByUserId.mockResolvedValue({
        items: [readyDoc], total: 1, page: 1, limit: 100, totalPages: 1,
      });
      mockVectorStore.getAllChunks.mockResolvedValue([
        { content: 'The mitochondria is the powerhouse of the cell.', chunkIndex: 0 },
        { content: 'Photosynthesis occurs in chloroplasts.', chunkIndex: 1 },
        { content: 'DNA replication requires helicase enzyme.', chunkIndex: 2 },
      ]);
    });

    it('should find exact keyword matches', async () => {
      const result = await service.keywordSearch('user-1', 'mitochondria');
      expect(result.results).toHaveLength(1);
      expect(result.results[0].chunkIndex).toBe(0);
    });

    it('should be case-insensitive', async () => {
      const result = await service.keywordSearch('user-1', 'PHOTOSYNTHESIS');
      expect(result.results).toHaveLength(1);
    });

    it('should return higher score when more query terms match', async () => {
      const result = await service.keywordSearch('user-1', 'mitochondria powerhouse');
      expect(result.results[0].score).toBe(1.0); // both terms found
    });

    it('should return partial score when only some terms match', async () => {
      const result = await service.keywordSearch('user-1', 'mitochondria nucleus');
      // "mitochondria" matches but "nucleus" doesn't → score = 0.5
      expect(result.results[0].score).toBeCloseTo(0.5);
    });

    it('should return no results for unmatched query', async () => {
      const result = await service.keywordSearch('user-1', 'quantum mechanics');
      expect(result.results).toHaveLength(0);
    });

    it('should set searchType to "keyword"', async () => {
      const result = await service.keywordSearch('user-1', 'dna');
      expect(result.searchType).toBe('keyword');
    });
  });

  // ── Hybrid search ──────────────────────────────────────────────────────
  describe('hybridSearch', () => {
    beforeEach(() => {
      mockDocRepo.findByUserId.mockResolvedValue({
        items: [readyDoc], total: 1, page: 1, limit: 100, totalPages: 1,
      });
      mockVectorStore.retrieve.mockResolvedValue([
        { content: 'Semantic result', chunkIndex: 5, score: 0.8 },
      ]);
      mockVectorStore.getAllChunks.mockResolvedValue([
        { content: 'Keyword result here', chunkIndex: 7 },
        { content: 'Semantic result', chunkIndex: 5 }, // duplicate
      ]);
    });

    it('should de-duplicate results by (documentId, chunkIndex)', async () => {
      const result = await service.hybridSearch('user-1', 'result');
      const keys = result.results.map((r) => `${r.documentId}:${r.chunkIndex}`);
      const unique = new Set(keys);
      expect(unique.size).toBe(keys.length);
    });

    it('should set searchType to "hybrid"', async () => {
      const result = await service.hybridSearch('user-1', 'test');
      expect(result.searchType).toBe('hybrid');
    });
  });
});
