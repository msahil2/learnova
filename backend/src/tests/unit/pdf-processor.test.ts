import { PdfProcessorService } from '../../services/pdf-processor.service';

describe('PdfProcessorService', () => {
  let service: PdfProcessorService;

  beforeEach(() => {
    service = new PdfProcessorService();
  });

  // ── chunkText ──────────────────────────────────────────────────────────
  describe('chunkText', () => {
    const docId = 'doc-abc-123';

    it('should return an empty array for empty text', () => {
      const chunks = service.chunkText('', docId);
      expect(chunks).toHaveLength(0);
    });

    it('should return an empty array for whitespace-only text', () => {
      const chunks = service.chunkText('   \n\n\t  ', docId);
      expect(chunks).toHaveLength(0);
    });

    it('should produce a single chunk when text is shorter than chunkSize', () => {
      const text = 'This is a short piece of text.';
      const chunks = service.chunkText(text, docId, 500, 50);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].content).toBe(text);
    });

    it('should set documentId on every chunk metadata', () => {
      const text = Array(600).fill('word').join(' ');
      const chunks = service.chunkText(text, docId, 500, 50);
      chunks.forEach((c) => {
        expect(c.metadata.documentId).toBe(docId);
      });
    });

    it('should assign sequential chunkIndex values starting at 0', () => {
      const text = Array(1200).fill('word').join(' ');
      const chunks = service.chunkText(text, docId, 500, 50);
      chunks.forEach((c, i) => {
        expect(c.metadata.chunkIndex).toBe(i);
      });
    });

    it('should produce overlapping chunks (content partially shared)', () => {
      // 1000 distinct words; chunk 500, overlap 100
      const words = Array.from({ length: 1000 }, (_, i) => `word${i}`);
      const text = words.join(' ');
      const chunks = service.chunkText(text, docId, 500, 100);

      expect(chunks.length).toBeGreaterThan(1);

      // Last word of chunk[0] should appear in chunk[1] because of overlap
      const chunk0Words = chunks[0].content.split(' ');
      const chunk1Words = chunks[1].content.split(' ');
      const lastOf0 = chunk0Words[chunk0Words.length - 1];
      expect(chunk1Words).toContain(lastOf0);
    });

    it('should normalise multiple whitespace into single spaces', () => {
      const text = 'word1   word2\n\nword3\t\tword4';
      const chunks = service.chunkText(text, docId, 500, 50);
      expect(chunks[0].content).not.toMatch(/\s{2,}/);
    });

    it('should produce more chunks with smaller chunkSize', () => {
      const text = Array(600).fill('word').join(' ');
      const bigChunks = service.chunkText(text, docId, 500, 0);
      const smallChunks = service.chunkText(text, docId, 100, 0);
      expect(smallChunks.length).toBeGreaterThan(bigChunks.length);
    });

    it('should not produce empty-content chunks', () => {
      const text = Array(1500).fill('term').join(' ');
      const chunks = service.chunkText(text, docId, 500, 50);
      chunks.forEach((c) => {
        expect(c.content.trim().length).toBeGreaterThan(0);
      });
    });
  });

  // ── countWords ─────────────────────────────────────────────────────────
  describe('countWords', () => {
    it('should return 0 for an empty string', () => {
      expect(service.countWords('')).toBe(0);
    });

    it('should return 0 for whitespace-only string', () => {
      expect(service.countWords('   ')).toBe(0);
    });

    it('should count single word correctly', () => {
      expect(service.countWords('hello')).toBe(1);
    });

    it('should count multiple words correctly', () => {
      expect(service.countWords('the quick brown fox')).toBe(4);
    });

    it('should handle extra whitespace between words', () => {
      expect(service.countWords('word1   word2\nword3')).toBe(3);
    });

    it('should count 100 words correctly', () => {
      const text = Array(100).fill('word').join(' ');
      expect(service.countWords(text)).toBe(100);
    });
  });
});
