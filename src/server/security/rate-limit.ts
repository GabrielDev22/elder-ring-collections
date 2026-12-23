import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

/** Fixed one-minute window per client IP. */
export function perMinute(limit: number, reply: 'json' | 'text' | 'empty'): RequestHandler {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res, _next, options) => {
      res.status(options.statusCode);
      if (reply === 'json') res.json({ error: 'demasiadas-peticiones' });
      else if (reply === 'text') res.type('text/plain').send('Demasiadas peticiones. Espera un momento.');
      else res.end();
    },
  });
}
