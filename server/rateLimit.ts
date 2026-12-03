import type { NextFunction, Request, Response } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyPrefix?: string;
  maxBuckets?: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterMiddleware {
  (req: Request, res: Response, next: NextFunction): void;
  clear: () => void;
  dispose: () => void;
}

function normalizeClientIp(rawIp: string | undefined): string {
  if (!rawIp) return 'unknown';
  return rawIp.startsWith('::ffff:') ? rawIp.slice(7) : rawIp;
}

export function createRateLimiter(options: RateLimitOptions): RateLimiterMiddleware {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests. Please try again later.',
    keyPrefix = 'rl',
    maxBuckets = 10_000,
  } = options;
  const buckets = new Map<string, Bucket>();

  const cleanupExpired = (now: number) => {
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  };

  const cleanupTimer = setInterval(() => {
    cleanupExpired(Date.now());
  }, Math.max(windowMs, 60_000));
  cleanupTimer.unref();

  const middleware = ((req: Request, res: Response, next: NextFunction) => {
    const clientIp = normalizeClientIp(req.ip || req.socket.remoteAddress);
    const key = `${keyPrefix}:${clientIp}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      if (buckets.size >= maxBuckets) {
        cleanupExpired(now);
        if (buckets.size >= maxBuckets) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) {
            buckets.delete(oldestKey);
          }
        }
      }

      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        success: false,
        message,
      });
      return;
    }

    existing.count += 1;
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - existing.count)));
    next();
  }) as RateLimiterMiddleware;

  middleware.clear = () => {
    buckets.clear();
  };

  middleware.dispose = () => {
    clearInterval(cleanupTimer);
    buckets.clear();
  };

  return middleware;
}
