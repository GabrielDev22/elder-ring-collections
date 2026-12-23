/**
 * Request guards for the BFF (/api) and the image proxy (/arte).
 */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { isValidClientToken, readSession, refreshIfNeeded } from './session';

/** Header the Angular app sends with every /api call. */
export const CLIENT_TOKEN_HEADER = 'x-er-token';

function sameHost(url: string, req: Request): boolean {
  try {
    return new URL(url).host === req.get('host');
  } catch {
    return false;
  }
}

/**
 * Fetch Metadata check: only accept requests that the page itself makes (fetch() for /api,
 * <img> for /arte) from our own origin. Opening the URL in the address bar (navigate),
 * embedding it from another site or calling it from a script on another origin answers 404,
 * as if the endpoint did not exist.
 */
export function fromOwnPage(expectedDest: 'empty' | 'image'): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const site = req.get('sec-fetch-site');
    if (site) {
      const ok =
        site === 'same-origin' &&
        req.get('sec-fetch-mode') !== 'navigate' &&
        req.get('sec-fetch-dest') === expectedDest;
      if (ok) return next();
    } else {
      // Older browsers without Fetch Metadata: our Referrer-Policy (same-origin) still sends it.
      const referer = req.get('referer');
      if (referer && sameHost(referer, req)) return next();
    }
    res.status(404).type('text/plain').send('No encontrado');
  };
}

/** /api: valid signed session cookie + the page's client token. */
export const requireApiSession: RequestHandler = (req, res, next) => {
  const session = readSession(req);
  if (!session) {
    res.status(401).json({ error: 'sesion-expirada' });
    return;
  }
  if (!isValidClientToken(session.sid, req.get(CLIENT_TOKEN_HEADER))) {
    res.status(403).json({ error: 'token-invalido' });
    return;
  }
  refreshIfNeeded(req, res, session);
  next();
};

/** /arte: images cannot carry custom headers, so the signed cookie alone is required. */
export const requireMediaSession: RequestHandler = (req, res, next) => {
  const session = readSession(req);
  if (!session) {
    res.status(401).end();
    return;
  }
  refreshIfNeeded(req, res, session);
  next();
};

export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
};
