import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb } from './store.ts';
import type { UserAccount, UserRole } from './types.ts';

const COOKIE_NAME = 'freshfram_sid';

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

const sessions = new Map<string, SessionRecord>();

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
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { token, userId, createdAt: Date.now() });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function clearSession(req: Request, res: Response): void {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (token) {
    sessions.delete(token);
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
    const sess = sessions.get(token);
    if (sess) {
      const db = getDb();
      const user = db.users.find((u) => u.id === sess.userId);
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
