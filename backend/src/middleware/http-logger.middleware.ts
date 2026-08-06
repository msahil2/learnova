import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

/**
 * Structured HTTP request logger.
 * Logs on response finish — includes status, duration, request ID, user.
 *
 * Format (JSON in prod, coloured string in dev):
 * {
 *   method: 'POST',
 *   path: '/api/auth/login',
 *   status: 200,
 *   ms: 42,
 *   requestId: 'uuid',
 *   userId: 'user-uuid' | null,
 *   ip: '127.0.0.1',
 *   userAgent: 'Mozilla/...'
 * }
 */
export function httpLogger(req: Request, res: Response, next: NextFunction): void {
  res.on('finish', () => {
    const ms = Date.now() - (req.startTime ?? Date.now());
    const status = res.statusCode;

    const meta = {
      method:    req.method,
      path:      req.path,
      status,
      ms,
      requestId: req.requestId ?? '-',
      userId:    (req as unknown as { user?: { userId: string } }).user?.userId ?? null,
      ip:        (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? req.ip,
      userAgent: req.get('user-agent') ?? '-',
    };

    if (status >= 500) {
      logger.error(`${req.method} ${req.path} ${status} (${ms}ms)`, meta);
    } else if (status >= 400) {
      logger.warn(`${req.method} ${req.path} ${status} (${ms}ms)`, meta);
    } else {
      logger.info(`${req.method} ${req.path} ${status} (${ms}ms)`, meta);
    }
  });

  next();
}
