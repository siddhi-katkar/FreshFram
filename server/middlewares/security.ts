import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.ts';
import { logger } from '../config/logger.ts';

/** Enforces allowlisted CORS origins for browser requests with credentials. */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin) {
    const { allowedOrigins, isProduction } = getEnv();
    const hostOrigin = req.headers.host ? `${req.protocol}://${req.headers.host}` : '';
    const isSameOrigin = Boolean(hostOrigin && origin === hostOrigin);
    const isExplicitlyAllowed = allowedOrigins.includes(origin);
    const isLocalDev =
      !isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

    if (isSameOrigin || isExplicitlyAllowed || isLocalDev) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, x-freshfram-token, x-explicit-logout, x-request-id'
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }
  next();
}

/** Applies defensive HTTP security headers without external dependencies. */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

/** Attaches a request ID and emits structured completion logs for API calls. */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId =
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id']) ||
    crypto.randomUUID();
  res.locals.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.originalUrl.startsWith('/api')) {
      logger.info('API request completed', {
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    }
  });
  next();
}
