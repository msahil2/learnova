import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { sendUnauthorized } from '../utils/response';
import { AuthenticatedRequest } from '../types';

/**
 * JWT authentication middleware.
 * Accepts token from:
 *   1. Authorization: Bearer <token>  (standard)
 *   2. ?token=<token>                 (fallback for SSE — EventSource cannot set headers)
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query.token && typeof req.query.token === 'string') {
    // SSE fallback
    token = req.query.token;
  }

  if (!token) {
    sendUnauthorized(res, 'Authorization header missing or malformed');
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    (req as AuthenticatedRequest).user = payload;
    next();
  } catch {
    sendUnauthorized(res, 'Invalid or expired token');
  }
}
