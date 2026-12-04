import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getEnv } from './config/env.ts';
import { logger } from './config/logger.ts';
import { marketplaceRepository } from './repositories/marketplaceRepository.ts';
import { ForbiddenError, UnauthorizedError } from './utils/errors.ts';
import type { UserAccount, UserRole } from './types.ts';

const COOKIE_NAME = 'freshfram_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const revokedTokens = new Set<string>();

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getEnv().sessionSecret)
    .update(payloadB64)
    .digest('base64url');
}

export function encodeSessionToken(userId: string, ttlMs = SESSION_TTL_MS): string {
  const payload = { userId, exp: Date.now() + ttlMs };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${payloadB64}.${signPayload(payloadB64)}`;
}

export function verifySessionToken(token: string): string | null {
  if (!token || revokedTokens.has(token)) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      userId?: string;
      exp?: number;
    };
    if (!decoded.userId || typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) {
      return null;
    }
    return decoded.userId;
  } catch {
    return null;
  }
}

export function resetRevokedTokens(): void {
  revokedTokens.clear();
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    try {
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      out[key] = val;
    } catch {
      // Ignore malformed cookie encoding
    }
  }
  return out;
}

export function createSession(res: Response, userId: string): string {
  const token = encodeSessionToken(userId);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: getEnv().isVercel,
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
  return token;
}

export function clearSession(req: Request, res: Response): void {
  const cookies = parseCookies(req.headers.cookie);
  const headerToken = req.headers['x-freshfram-token'];
  const token = (typeof headerToken === 'string' && headerToken) || cookies[COOKIE_NAME];
  if (token) {
    revokedTokens.add(token);
  }
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export interface AuthenticatedRequest extends Request {
  currentUser?: UserAccount;
}

export function attachCurrentUser(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const cookies = parseCookies(req.headers.cookie);
  const headerToken = req.headers['x-freshfram-token'];
  const token = (typeof headerToken === 'string' && headerToken) || cookies[COOKIE_NAME];

  if (token) {
    const userId = verifySessionToken(token);
    if (userId) {
      const user = marketplaceRepository.findUserById(userId);
      if (user) {
        req.currentUser = user;
      }
    }
  }
  next();
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      logger.warn('Unauthenticated access blocked', { path: req.originalUrl });
      next(new UnauthorizedError('Authentication required. Please sign in to continue.'));
      return;
    }
    if (req.currentUser.status === 'suspended') {
      logger.warn('Suspended user access blocked', {
        userId: req.currentUser.id,
        path: req.originalUrl,
      });
      next(new ForbiddenError('Account is currently suspended. Contact FreshFram Operations.'));
      return;
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      logger.warn('Role authorization denied', {
        userId: req.currentUser.id,
        role: req.currentUser.role,
        allowedRoles,
        path: req.originalUrl,
      });
      next(
        new ForbiddenError(
          `Access denied. This action requires ${allowedRoles.join(' or ')} authorization.`
        )
      );
      return;
    }
    next();
  };
}
