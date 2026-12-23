/**
 * Server-side rendering of the Angular app, with a per-response CSP nonce and session.
 */
import { AngularNodeAppEngine, writeResponseToNodeResponse } from '@angular/ssr/node';
import type { RequestHandler } from 'express';
import { NONCE_PLACEHOLDER, RenderContext } from '../app/core/render-context';
import { clientToken, ensureSession } from './security/session';

const SKIPPED_HEADERS = new Set(['content-length', 'etag', 'cache-control']);

export function angularRenderer(engine: AngularNodeAppEngine): RequestHandler {
  return async (req, res, next) => {
    try {
      const session = ensureSession(req, res);
      const context: RenderContext = { clientToken: clientToken(session.sid) };
      const response = await engine.handle(req, context);
      if (!response) {
        next();
        return;
      }
      const isHtml = (response.headers.get('content-type') ?? '').includes('text/html');
      if (!isHtml || !response.body) {
        await writeResponseToNodeResponse(response, res);
        return;
      }
      const nonce = res.locals['cspNonce'] as string;
      const html = (await response.text()).replaceAll(NONCE_PLACEHOLDER, nonce);
      res.status(response.status);
      response.headers.forEach((value, key) => {
        if (!SKIPPED_HEADERS.has(key.toLowerCase())) res.setHeader(key, value);
      });
      // The page embeds a token bound to this visitor's session: never cache it in shared caches.
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(html);
    } catch (error) {
      next(error);
    }
  };
}
