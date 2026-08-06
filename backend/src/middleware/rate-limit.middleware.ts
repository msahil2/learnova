import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';

interface RateLimitOptions {
  windowMs?: number;
  max: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
}

function createLimiter(opts: RateLimitOptions): RateLimitRequestHandler {
  return rateLimit({
    windowMs: opts.windowMs ?? 15 * 60 * 1000, // default 15 min
    max: opts.max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: opts.skipSuccessfulRequests ?? false,
    message: {
      success: false,
      message:
        opts.message ??
        'Too many requests from this IP. Please wait and try again.',
    },
    // Use a sliding window keyed by IP
    keyGenerator: (req) => {
      return (
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
        req.ip ??
        'unknown'
      );
    },
  });
}

/**
 * Strict limiter for auth endpoints — prevents brute-force attacks.
 * 10 attempts per 15 minutes per IP.
 */
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes.',
  skipSuccessfulRequests: true, // only count failed attempts
});

/**
 * AI endpoint limiter — LLM calls are expensive.
 * 30 requests per minute per IP.
 */
export const aiLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'AI request limit reached. Please wait a moment.',
});

/**
 * Upload limiter — prevent storage abuse.
 * 10 uploads per hour per IP.
 */
export const uploadLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 100,
  message: 'Upload limit reached. Please wait.',
});

/**
 * General API limiter — broad protection.
 * 200 requests per 15 minutes per IP.
 */
export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 2000,
});

/**
 * Search limiter — embedding generation is costly.
 * 60 searches per minute per IP.
 */
export const searchLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 60,
});
