import type { NextFunction, Request, Response } from 'express';
import { TooManyRequestsError } from '../utils/errors';

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(maxRequests = 60, windowMs = 60_000) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (process.env.NODE_ENV === 'test') {
      next();
      return;
    }
    const key = req.ip || 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (bucket.count >= maxRequests) {
      next(new TooManyRequestsError('Too many authentication requests. Please wait a minute.'));
      return;
    }

    bucket.count += 1;
    next();
  };
}
