/**
 * BFF (backend-for-frontend): the only data endpoints the browser can reach.
 * Each request goes through: rate limit -> Fetch Metadata -> signed session + token.
 */
import { Request, RequestHandler, Router } from 'express';
import { isCategorySlug } from '../../app/core/categories';
import { catalogService } from '../catalog/service';
import { describe } from '../catalog/store';
import { config } from '../config';
import { fromOwnPage, noStore, requireApiSession } from '../security/guards';
import { perMinute } from '../security/rate-limit';

const ID_PATTERN = /^[a-z0-9]{10,48}$/;

function handle(load: (req: Request) => Promise<unknown | null> | null): RequestHandler {
  return async (req, res) => {
    try {
      const data = await load(req);
      if (data === null) {
        res.status(404).json({ error: 'no-encontrado' });
        return;
      }
      res.json(data);
    } catch (error) {
      // Upstream details stay in the server log; the client only learns it is unavailable.
      console.warn(`[api] ${req.path}:`, describe(error));
      res.status(503).json({ error: 'compendio-no-disponible' });
    }
  };
}

export function apiRouter(): Router {
  const router = Router();
  router.use(perMinute(config.limits.api, 'json'), fromOwnPage('empty'), requireApiSession, noStore);

  router.get(
    '/overview',
    handle(() => catalogService.overview()),
  );

  router.get(
    '/catalog/:category',
    handle((req) => {
      const { category } = req.params;
      return isCategorySlug(category) ? catalogService.list(category) : null;
    }),
  );

  router.get(
    '/catalog/:category/:id',
    handle((req) => {
      const { category, id } = req.params;
      return isCategorySlug(category) && typeof id === 'string' && ID_PATTERN.test(id)
        ? catalogService.detail(category, id)
        : null;
    }),
  );

  router.get(
    '/search',
    handle((req) => catalogService.search(typeof req.query['q'] === 'string' ? req.query['q'] : '')),
  );

  router.use((_req, res) => {
    res.status(404).json({ error: 'no-encontrado' });
  });
  return router;
}
