import { VectorStoreService } from '../../services/vector-store.service';
import fs from 'fs';
import path from 'path';
import os from 'os';

// We test the private cosineSimilarity by exposing it via a subclass
class TestableVectorStore extends VectorStoreService {
  public similarity(a: number[], b: number[]): number {
    // Access private method via bracket notation trick
    return (this as unknown as Record<string, (a: number[], b: number[]) => number>)
      ['cosineSimilarity'](a, b);
  }
}

describe('VectorStoreService', () => {
  let service: TestableVectorStore;
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnova-test-'));
    // Override FAISS_INDEX_DIR for tests
    process.env.FAISS_INDEX_DIR = tmpDir;
    service = new TestableVectorStore();
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // ── cosineSimilarity ──────────────────────────────────────────────────
  describe('cosineSimilarity', () => {
    it('should return 1.0 for identical vectors', () => {
      const v = [1, 0, 0, 1, 0.5];
      expect(service.similarity(v, v)).toBeCloseTo(1.0, 5);
    });

    it('should return 0.0 for orthogonal vectors', () => {
      const a = [1, 0, 0];
      const b = [0, 1, 0];
      expect(service.similarity(a, b)).toBeCloseTo(0.0, 5);
    });

    it('should return -1.0 for exactly opposite vectors', () => {
      const a = [1, 0];
      const b = [-1, 0];
      expect(service.similarity(a, b)).toBeCloseTo(-1.0, 5);
    });

    it('should return 0 for a zero vector', () => {
      const a = [0, 0, 0];
      const b = [1, 2, 3];
      expect(service.similarity(a, b)).toBe(0);
    });

    it('should return 0 for vectors of different length', () => {
      const a = [1, 2, 3];
      const b = [1, 2];
      expect(service.similarity(a, b)).toBe(0);
    });

    it('should be symmetric: sim(a,b) === sim(b,a)', () => {
      const a = [0.3, 0.7, 0.1];
      const b = [0.9, 0.2, 0.5];
      expect(service.similarity(a, b)).toBeCloseTo(service.similarity(b, a), 10);
    });

    it('should return high similarity for nearly identical vectors', () => {
      const a = [1, 2, 3, 4, 5];
      const b = [1.01, 2.01, 3.01, 4.01, 5.01];
      expect(service.similarity(a, b)).toBeGreaterThan(0.999);
    });

    it('should handle high-dimensional vectors', () => {
      const dim = 768;
      const a = Array.from({ length: dim }, () => Math.random());
      const b = [...a]; // identical copy
      expect(service.similarity(a, b)).toBeCloseTo(1.0, 5);
    });
  });

  // ── indexExists ────────────────────────────────────────────────────────
  describe('indexExists', () => {
    it('should return false when no index file exists', () => {
      expect(service.indexExists('nonexistent-doc')).toBe(false);
    });

    it('should return true after writing a fake index file', () => {
      const docId = 'test-doc-123';
      const indexPath = path.join(tmpDir, `${docId}.json`);
      fs.writeFileSync(indexPath, JSON.stringify({ documentId: docId, vectors: [] }));
      expect(service.indexExists(docId)).toBe(true);
    });
  });

  // ── deleteIndex ────────────────────────────────────────────────────────
  describe('deleteIndex', () => {
    it('should remove the index file if it exists', () => {
      const docId = 'doc-to-delete';
      const indexPath = path.join(tmpDir, `${docId}.json`);
      fs.writeFileSync(indexPath, '{}');
      expect(fs.existsSync(indexPath)).toBe(true);

      service.deleteIndex(docId);
      expect(fs.existsSync(indexPath)).toBe(false);
    });

    it('should not throw if the index does not exist', () => {
      expect(() => service.deleteIndex('ghost-doc')).not.toThrow();
    });
  });
});
