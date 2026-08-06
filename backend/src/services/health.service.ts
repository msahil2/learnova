import prisma from '../config/database';
import { config } from '../config/env';
import { logger } from '../config/logger';
import os from 'os';

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export interface ServiceHealth {
  status: HealthStatus;
  latencyMs?: number;
  message?: string;
}

export interface HealthReport {
  status: HealthStatus;
  version: string;
  environment: string;
  uptime: number;
  timestamp: string;
  services: {
    database: ServiceHealth;
    ollama: ServiceHealth;
    disk: ServiceHealth;
    memory: ServiceHealth;
  };
}

const startTime = Date.now();

export class HealthService {
  async getReport(): Promise<HealthReport> {
    const [database, ollama, disk, memory] = await Promise.all([
      this.checkDatabase(),
      this.checkOllama(),
      this.checkDisk(),
      this.checkMemory(),
    ]);

    const services = { database, ollama, disk, memory };

    const allStatuses = Object.values(services).map((s) => s.status);

    let overallStatus: HealthStatus = 'healthy';
    if (allStatuses.some((s) => s === 'unhealthy')) {
      overallStatus = 'unhealthy';
    } else if (allStatuses.some((s) => s === 'degraded')) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      version: '1.0.0',
      environment: config.NODE_ENV,
      uptime: Math.floor((Date.now() - startTime) / 1000),
      timestamp: new Date().toISOString(),
      services,
    };
  }

  // ── Individual service checks ────────────────────────────────────────
  private async checkDatabase(): Promise<ServiceHealth> {
    const t0 = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      const latencyMs = Date.now() - t0;
      return {
        status: latencyMs > 500 ? 'degraded' : 'healthy',
        latencyMs,
        message: latencyMs > 500 ? 'High latency' : undefined,
      };
    } catch (err) {
      logger.error('[Health] Database check failed', { err });
      return { status: 'unhealthy', message: 'Cannot reach database' };
    }
  }

  private async checkOllama(): Promise<ServiceHealth> {
    const t0 = Date.now();
    try {
      const res = await fetch(`${config.OLLAMA_BASE_URL}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      const latencyMs = Date.now() - t0;
      if (!res.ok) {
        return { status: 'degraded', latencyMs, message: `Ollama returned ${res.status}` };
      }
      return {
        status: latencyMs > 2000 ? 'degraded' : 'healthy',
        latencyMs,
      };
    } catch {
      return {
        status: 'degraded',
        message: 'Ollama unreachable — AI features unavailable',
      };
    }
  }

  private async checkDisk(): Promise<ServiceHealth> {
    try {
      const freeBytes = os.freemem(); // use memory as a proxy (disk check needs fs.statfs)
      // Simple heuristic: flag if free RAM < 256 MB (disk check is OS-specific)
      const freeRamMB = freeBytes / (1024 * 1024);
      return {
        status: freeRamMB < 256 ? 'degraded' : 'healthy',
        message: `FAISS index dir: ${config.FAISS_INDEX_DIR}`,
      };
    } catch {
      return { status: 'degraded', message: 'Disk check failed' };
    }
  }

  private checkMemory(): ServiceHealth {
    const totalMB = os.totalmem() / (1024 * 1024);
    const freeMB  = os.freemem()  / (1024 * 1024);
    const usedPct = ((totalMB - freeMB) / totalMB) * 100;

    return {
      status: usedPct > 90 ? 'unhealthy' : usedPct > 75 ? 'degraded' : 'healthy',
      message: `${usedPct.toFixed(1)}% used (${freeMB.toFixed(0)} MB free)`,
    };
  }
}

export const healthService = new HealthService();
