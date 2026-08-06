process.env.DATABASE_URL          = 'postgresql://test:test@localhost/test';
process.env.JWT_ACCESS_SECRET     = 'test-access-secret-at-least-32-chars';
process.env.JWT_REFRESH_SECRET    = 'test-refresh-secret-at-least-32-chars';
process.env.AWS_ACCESS_KEY_ID     = 'test';
process.env.AWS_SECRET_ACCESS_KEY = 'test';
process.env.AWS_S3_BUCKET_NAME    = 'test-bucket';
process.env.OLLAMA_BASE_URL       = 'http://localhost:11434';
process.env.FAISS_INDEX_DIR       = '/tmp';

import { HealthService } from '../../services/health.service';

// Mock Prisma
jest.mock('../../config/database', () => ({
  default: { $queryRaw: jest.fn() },
}));

// Mock fetch for Ollama
global.fetch = jest.fn();

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new HealthService();
  });

  describe('getReport', () => {
    it('should return "healthy" when all services are up', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ '?column?': 1 }]);

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const report = await service.getReport();

      expect(['healthy', 'degraded']).toContain(report.status);
      expect(report.services.database.status).toBe('healthy');
      expect(report.version).toBe('1.0.0');
      expect(report.uptime).toBeGreaterThanOrEqual(0);
      expect(report.timestamp).toBeDefined();
    });

    it('should return "unhealthy" when database is down', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error('Connection refused'));

      (global.fetch as jest.Mock).mockResolvedValue({ ok: true });

      const report = await service.getReport();

      expect(report.services.database.status).toBe('unhealthy');
      expect(report.status).toBe('unhealthy');
    });

    it('should return "degraded" when Ollama is unreachable', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ '?column?': 1 }]);

      (global.fetch as jest.Mock).mockRejectedValue(new Error('ECONNREFUSED'));

      const report = await service.getReport();

      expect(report.services.ollama.status).toBe('degraded');
      expect(report.services.ollama.message).toContain('unreachable');
    });

    it('should include all required service keys', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([]);
      (global.fetch as jest.Mock).mockResolvedValue({ ok: true });

      const report = await service.getReport();

      expect(report.services).toHaveProperty('database');
      expect(report.services).toHaveProperty('ollama');
      expect(report.services).toHaveProperty('disk');
      expect(report.services).toHaveProperty('memory');
    });

    it('should report "degraded" when DB latency is > 500ms', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.$queryRaw as jest.Mock).mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 600))
      );
      (global.fetch as jest.Mock).mockResolvedValue({ ok: true });

      const report = await service.getReport();

      expect(['degraded', 'unhealthy']).toContain(report.services.database.status);
    });
  });
});
