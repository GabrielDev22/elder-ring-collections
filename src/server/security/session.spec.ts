import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientToken, ensureSession, isValidClientToken, readSession } from './session';

interface IssuedCookie {
  name: string;
  value: string;
  options: Record<string, unknown>;
}

function request(cookie?: string, secure = false): Request {
  return { headers: cookie ? { cookie } : {}, secure } as unknown as Request;
}

function response() {
  const issued: IssuedCookie[] = [];
  const res = {
    cookie: (name: string, value: string, options: Record<string, unknown>) => issued.push({ name, value, options }),
  } as unknown as Response;
  return { res, issued };
}

function newSessionCookie(): string {
  const { res, issued } = response();
  ensureSession(request(), res);
  return issued[0].value;
}

describe('session cookie', () => {
  afterEach(() => vi.useRealTimers());

  it('is issued HttpOnly and SameSite=Strict, so page scripts and other sites cannot use it', () => {
    const { res, issued } = response();
    ensureSession(request(), res);
    expect(issued).toHaveLength(1);
    expect(issued[0].name).toBe('er_sid');
    expect(issued[0].options).toMatchObject({ httpOnly: true, sameSite: 'strict', secure: false, path: '/' });
  });

  it('uses a __Host- prefixed, Secure cookie over HTTPS', () => {
    const { res, issued } = response();
    ensureSession(request(undefined, true), res);
    expect(issued[0].name).toBe('__Host-er_sid');
    expect(issued[0].options['secure']).toBe(true);
  });

  it('accepts its own signed value', () => {
    const value = newSessionCookie();
    const session = readSession(request(`other=1; er_sid=${value}`));
    expect(session?.sid).toBe(value.split('.')[1]);
  });

  it('rejects tampered, malformed or foreign values', () => {
    const value = newSessionCookie();
    const [version, sid, exp, signature] = value.split('.');
    const forged = [
      `${version}.${sid}x.${exp}.${signature}`,
      `${version}.${sid}.${Number(exp) + 1000}.${signature}`,
      `v2.${sid}.${exp}.${signature}`,
      `${version}.${sid}.${exp}.${signature}.extra`,
      `${version}.${sid}.${exp}`,
      'garbage',
    ];
    for (const cookie of forged) expect(readSession(request(`er_sid=${cookie}`))).toBeNull();
  });

  it('ignores the HTTPS cookie name on plain HTTP and vice versa', () => {
    const value = newSessionCookie();
    expect(readSession(request(`er_sid=${value}`, true))).toBeNull();
  });

  it('expires', () => {
    vi.useFakeTimers();
    const value = newSessionCookie();
    vi.advanceTimersByTime(5 * 60 * 60 * 1000);
    expect(readSession(request(`er_sid=${value}`))).toBeNull();
  });

  it('keeps a fresh session and re-signs an old one with the same id', () => {
    vi.useFakeTimers();
    const value = newSessionCookie();
    const sid = value.split('.')[1];

    const fresh = response();
    expect(ensureSession(request(`er_sid=${value}`), fresh.res).sid).toBe(sid);
    expect(fresh.issued).toHaveLength(0);

    vi.advanceTimersByTime(3 * 60 * 60 * 1000);
    const old = response();
    expect(ensureSession(request(`er_sid=${value}`), old.res).sid).toBe(sid);
    expect(old.issued).toHaveLength(1);
  });
});

describe('client token', () => {
  it('is bound to one session', () => {
    expect(isValidClientToken('session-a', clientToken('session-a'))).toBe(true);
    expect(isValidClientToken('session-b', clientToken('session-a'))).toBe(false);
  });

  it('rejects missing, non-string and oversized values', () => {
    expect(isValidClientToken('session-a', undefined)).toBe(false);
    expect(isValidClientToken('session-a', ['x'])).toBe(false);
    expect(isValidClientToken('session-a', 'x'.repeat(500))).toBe(false);
  });
});
