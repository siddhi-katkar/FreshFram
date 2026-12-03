import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb } from './store.ts';
import type { UserAccount, UserRole } from './types.ts';

const COOKIE_NAME = 'freshfram_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'freshfram-nashik-session-secret';

const revokedTokens = new Set<string>();

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
}

function encodeSessionToken(userId: string): string {
  const payload = { userId, exp: Date.now() + SESSION_TTL_MS };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${payloadB64}.${signPayload(payloadB64)}`;
}

function verifySessionToken(token: string): string | null {
  if (revokedTokens.has(token)) return null;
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

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

export function createSession(res: Response, userId: string): string {
  const token = encodeSessionToken(userId);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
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

export function attachCurrentUser(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const headerToken = req.headers['x-freshfram-token'];
  const token = (typeof headerToken === 'string' && headerToken) || cookies[COOKIE_NAME];

  if (token) {
    const userId = verifySessionToken(token);
    if (userId) {
      const db = getDb();
      const user = db.users.find((u) => u.id === userId);
      if (user && user.status === 'active') {
        req.currentUser = user;
      }
    }
  }
  next();
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
      return;
    }
    if (req.currentUser.status === 'suspended') {
      res.status(403).json({ error: 'Account is currently suspended. Contact FreshFram Operations.' });
      return;
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      res.status(403).json({
        error: `Access denied. This action requires ${allowedRoles.join(' or ')} authorization.`,
      });
      return;
    }
    next();
  };
}
