/**
 * Anonymous, signed session for the BFF.
 *
 * - Every page render issues an HttpOnly + SameSite=Strict cookie `v1.<sid>.<exp>.<hmac>`:
 *   page JavaScript (and the F12 console) cannot read it, and other sites cannot send it.
 * - The rendered page also receives a client token = HMAC("ct.<sid>"). /api calls must carry
 *   both, so a copied /api URL fails in any other browser, tab-less script or tool.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { config } from '../config';

export interface Session {
  sid: string;
  /** Expiry, in seconds since the epoch. */
  exp: number;
}

const VERSION = 'v1';
/** Re-issue the cookie once less than half of its lifetime remains (sliding session). */
const REFRESH_FRACTION = 0.5;

function sign(payload: string): string {
  return createHmac('sha256', config.sessionSecret).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** `__Host-` cookies are locked to this host and path, but require HTTPS. */
function cookieName(req: Request): string {
  return req.secure ? '__Host-er_sid' : 'er_sid';
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header || header.length > 8192) return undefined;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0 && part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return undefined;
}

export function readSession(req: Request): Session | null {
  const raw = readCookie(req, cookieName(req));
  if (!raw || raw.length > 256) return null;
  const [version, sid, expiry, signature, ...rest] = raw.split('.');
  if (rest.length || version !== VERSION || !sid || !expiry || !signature) return null;
  if (!safeEqual(signature, sign(`${version}.${sid}.${expiry}`))) return null;
  const exp = Number(expiry);
  if (!Number.isInteger(exp) || exp * 1000 <= Date.now()) return null;
  return { sid, exp };
}

function writeSession(req: Request, res: Response, sid: string): Session {
  const exp = Math.floor(Date.now() / 1000) + config.sessionTtlSeconds;
  const payload = `${VERSION}.${sid}.${exp}`;
  res.cookie(cookieName(req), `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'strict',
    secure: req.secure,
    path: '/',
    maxAge: config.sessionTtlSeconds * 1000,
  });
  return { sid, exp };
}

function needsRefresh(session: Session): boolean {
  return session.exp * 1000 - Date.now() < config.sessionTtlSeconds * 1000 * REFRESH_FRACTION;
}

/** For page renders: keep a valid session (refreshing it when old) or start a new one. */
export function ensureSession(req: Request, res: Response): Session {
  const current = readSession(req);
  if (current && !needsRefresh(current)) return current;
  return writeSession(req, res, current?.sid ?? randomBytes(18).toString('base64url'));
}

export function refreshIfNeeded(req: Request, res: Response, session: Session): void {
  if (needsRefresh(session)) writeSession(req, res, session.sid);
}

export function clientToken(sid: string): string {
  return sign(`ct.${sid}`);
}

export function isValidClientToken(sid: string, token: unknown): boolean {
  return typeof token === 'string' && token.length <= 128 && safeEqual(token, clientToken(sid));
}
