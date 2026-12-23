import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { CLIENT_TOKEN_HEADER, fromOwnPage, requireApiSession } from './guards';
import { clientToken, ensureSession } from './session';

function request(headers: Record<string, string>): Request {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    headers: lower,
    secure: false,
    get: (name: string) => lower[name.toLowerCase()],
  } as unknown as Request;
}

function run(handler: ReturnType<typeof fromOwnPage>, headers: Record<string, string>) {
  const res = {
    statusCode: 200,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    type() {
      return this;
    },
    json() {
      return this;
    },
    send() {
      return this;
    },
    end() {
      return this;
    },
    cookie: vi.fn(),
  };
  const next = vi.fn();
  handler(request({ host: 'codice.test', ...headers }), res as unknown as Response, next);
  return next.mock.calls.length ? 'next' : res.statusCode;
}

const PAGE_FETCH = { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' };

describe('fromOwnPage', () => {
  const api = fromOwnPage('empty');
  const images = fromOwnPage('image');

  it('lets through fetch() calls made by our own page', () => {
    expect(run(api, PAGE_FETCH)).toBe('next');
  });

  it('hides the endpoint (404) from the address bar, other sites and the wrong kind of request', () => {
    expect(run(api, { 'sec-fetch-site': 'none', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' })).toBe(404);
    expect(run(api, { ...PAGE_FETCH, 'sec-fetch-mode': 'navigate' })).toBe(404);
    expect(run(api, { ...PAGE_FETCH, 'sec-fetch-site': 'cross-site' })).toBe(404);
    expect(run(api, { ...PAGE_FETCH, 'sec-fetch-site': 'same-site' })).toBe(404);
    expect(run(api, { ...PAGE_FETCH, 'sec-fetch-dest': 'image' })).toBe(404);
  });

  it('serves artwork only to <img> elements of our own pages', () => {
    const img = { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'image' };
    expect(run(images, img)).toBe('next');
    expect(run(images, { ...img, 'sec-fetch-site': 'cross-site' })).toBe(404);
    expect(run(images, { ...img, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' })).toBe(404);
  });

  it('falls back to the Referer on browsers without Fetch Metadata', () => {
    expect(run(api, { referer: 'http://codice.test/jefes' })).toBe('next');
    expect(run(api, { referer: 'http://evil.test/' })).toBe(404);
    expect(run(api, { referer: 'not a url' })).toBe(404);
    expect(run(api, {})).toBe(404);
  });
});

describe('requireApiSession', () => {
  function sessionCookie() {
    let value = '';
    ensureSession(request({}), { cookie: (_n: string, v: string) => (value = v) } as unknown as Response);
    return { cookie: `er_sid=${value}`, sid: value.split('.')[1] };
  }

  it('answers 401 without a session and 403 without the page token', () => {
    const { cookie, sid } = sessionCookie();
    expect(run(requireApiSession, {})).toBe(401);
    expect(run(requireApiSession, { cookie })).toBe(403);
    expect(run(requireApiSession, { cookie, [CLIENT_TOKEN_HEADER]: 'forged' })).toBe(403);
    expect(run(requireApiSession, { cookie, [CLIENT_TOKEN_HEADER]: clientToken(sid) })).toBe('next');
  });

  it('rejects a token from another session', () => {
    const mine = sessionCookie();
    const theirs = sessionCookie();
    expect(run(requireApiSession, { cookie: mine.cookie, [CLIENT_TOKEN_HEADER]: clientToken(theirs.sid) })).toBe(403);
  });
});
