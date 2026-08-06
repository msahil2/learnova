import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';
import { config } from '../config/env';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    if (config.NODE_ENV !== 'production') {
      logger.warn(`[AppError] ${err.statusCode} - ${err.message}`);
    }
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Unknown / unexpected errors
  logger.error('[UnhandledError]', { error: err.message, stack: err.stack });

  const message =
    config.NODE_ENV === 'production' ? 'Something went wrong' : err.message;

  res.status(500).json({
    success: false,
    message,
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
}
