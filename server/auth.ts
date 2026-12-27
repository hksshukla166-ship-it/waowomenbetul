import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';
import type { UserProfile, UserRole } from '../src/shared/types.ts';

export const SESSION_COOKIE = 'wao_session';
export const CART_COOKIE = 'wao_cart_key';
const SESSION_DAYS = 14;

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  sessionTokenHash?: string;
  cartKey?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function setSecureCookie(res: Response, name: string, value: string, maxAgeSeconds: number) {
  const cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.append('Set-Cookie', cookie);
}

export function clearSecureCookie(res: Response, name: string) {
  const cookie = `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.append('Set-Cookie', cookie);
}

export function createSession(userId: number, res: Response): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt,
  );
  setSecureCookie(res, SESSION_COOKIE, rawToken, SESSION_DAYS * 86400);
  return rawToken;
}

export function deleteSession(tokenHash: string | undefined, res: Response) {
  if (tokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }
  clearSecureCookie(res, SESSION_COOKIE);
}

function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: Number(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : null,
    role: String(row.role) as UserRole,
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
  };
}

export function verifyCsrfForCookieMutation(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return true;
  if (req.headers.authorization?.startsWith('Bearer ')) return true;
  const xRequested = req.headers['x-requested-with'];
  if (xRequested === 'WaoWoman') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host.split(',')[0].trim()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function attachContext(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const cookies = parseCookies(req.headers.cookie);

  // Persistent anonymous cart key in HttpOnly cookie so guest cart lives in SQLite, not localStorage
  let cartKey = cookies[CART_COOKIE];
  if (!cartKey || !/^[a-f0-9]{32}$/.test(cartKey)) {
    cartKey = crypto.randomBytes(16).toString('hex');
    setSecureCookie(res, CART_COOKIE, cartKey, 30 * 86400);
  }
  req.cartKey = cartKey;

  const authHeader = req.headers.authorization;
  let rawToken: string | undefined;
  let fromCookie = false;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else if (cookies[SESSION_COOKIE]) {
    rawToken = cookies[SESSION_COOKIE];
    fromCookie = true;
  }

  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    const row = db
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`,
      )
      .get(tokenHash) as Record<string, unknown> | undefined;

    if (row) {
      const expired = new Date(String(row.expires_at)).getTime() < Date.now();
      if (!expired && Number(row.is_active) === 1) {
        if (!fromCookie || verifyCsrfForCookieMutation(req)) {
          req.user = mapUserRow(row);
          req.sessionTokenHash = tokenHash;
        }
      } else if (expired) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      }
    }
  }

  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (req.user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Access restricted to administrators.' });
    return;
  }
  next();
}

export function mergeGuestCartAndWishlist(userId: number, cartKey: string | undefined) {
  if (!cartKey) return;
  const guestItems = db
    .prepare('SELECT id, product_id, size, color, quantity FROM cart_items WHERE session_key = ? AND user_id IS NULL')
    .all(cartKey) as { id: number; product_id: number; size: string; color: string; quantity: number }[];

  for (const item of guestItems) {
    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ? AND color = ?')
      .get(userId, item.product_id, item.size, item.color) as { id: number; quantity: number } | undefined;
    if (existing) {
      db.prepare("UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?").run(
        Math.min(10, existing.quantity + item.quantity),
        existing.id,
      );
      db.prepare('DELETE FROM cart_items WHERE id = ?').run(item.id);
    } else {
      db.prepare("UPDATE cart_items SET user_id = ?, session_key = NULL, updated_at = datetime('now') WHERE id = ?").run(
        userId,
        item.id,
      );
    }
  }

  const guestWish = db
    .prepare('SELECT id, product_id FROM wishlist_items WHERE session_key = ? AND user_id IS NULL')
    .all(cartKey) as { id: number; product_id: number }[];
  for (const w of guestWish) {
    const exists = db
      .prepare('SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?')
      .get(userId, w.product_id);
    if (exists) {
      db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(w.id);
    } else {
      db.prepare('UPDATE wishlist_items SET user_id = ?, session_key = NULL WHERE id = ?').run(userId, w.id);
    }
  }
}

export function isAdminConfigured(): { hasAdminUser: boolean; passcodeConfigured: boolean } {
  const row = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'ADMIN'").get() as { c: number };
  const passcodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  return { hasAdminUser: row.c > 0, passcodeConfigured };
}
