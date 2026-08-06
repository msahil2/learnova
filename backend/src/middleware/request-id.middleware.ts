import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      startTime: number;
    }
  }
}

/**
 * Attaches a unique request ID to every request.
 * - Uses X-Request-Id header if already provided (by load balancer / upstream)
 * - Otherwise generates a fresh UUID v4
 * - Reflects the ID in the response header for client-side correlation
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  const id =
    (req.headers['x-request-id'] as string) ??
    (req.headers['x-correlation-id'] as string) ??
    uuidv4();

  req.requestId = id;
  req.startTime = Date.now();

  res.setHeader('X-Request-Id', id);
  next();
}
