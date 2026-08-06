import { Request, Response, NextFunction } from 'express';
import { healthService } from '../services/health.service';

export class HealthController {
  /**
   * GET /health — basic liveness probe (fast, no DB)
   */
  ping(_req: Request, res: Response): void {
    res.json({
      status: 'ok',
      service: 'Learnova API',
      version: '1.0.0',
      ts: new Date().toISOString(),
    });
  }

  /**
   * GET /health/ready — full readiness probe with all service checks
   */
  async ready(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await healthService.getReport();
      const httpStatus = report.status === 'unhealthy' ? 503 : 200;
      res.status(httpStatus).json(report);
    } catch (err) {
      next(err);
    }
  }
}

export const healthController = new HealthController();
