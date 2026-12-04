import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.ts';
import { RateLimitError } from '../utils/errors.ts';

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

/** Clears rate limit state (intended for tests). */
export function resetRateLimiters(): void {
  buckets.clear();
}

function getClientKey(req: Request, scope: string): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';
  return `${scope}:${ip}`;
}

/** Sliding-window rate limiter middleware for sensitive endpoints (NFR-SEC-03). */
export function createRateLimiter(scope: string, maxOverride?: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const env = getEnv();
    const limit = maxOverride ?? env.rateLimitMax;
    const windowMs = env.rateLimitWindowMs;
    const now = Date.now();
    const key = getClientKey(req, scope);

    const bucket = buckets.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

    if (bucket.timestamps.length >= limit) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      next(new RateLimitError());
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    next();
  };
}
