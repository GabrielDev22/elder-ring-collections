import { AngularNodeAppEngine, createNodeRequestHandler, isMainModule } from '@angular/ssr/node';
import express, { ErrorRequestHandler } from 'express';
import { join } from 'node:path';
import { catalogStore } from './server/catalog/store';
import { config } from './server/config';
import { angularRenderer } from './server/render';
import { apiRouter } from './server/routes/api';
import { mediaRouter } from './server/routes/media';
import { cspNonce, securityHeaders } from './server/security/headers';
import { perMinute } from './server/security/rate-limit';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

/** Security headers (CSP with a per-response nonce, CORP, COOP, Referrer-Policy...) on everything. */
app.use(cspNonce, securityHeaders());

/** Private BFF: the browser never talks to the upstream API. */
app.use('/api', apiRouter());

/** Artwork proxy: images are served from our own origin (/arte, not /media: the build puts fonts there). */
app.use('/arte', mediaRouter());

/** Static files from /browser (hashed bundles, fonts, favicon). */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/** Everything else is rendered by Angular on the server. */
app.use(perMinute(config.limits.pages, 'text'), angularRenderer(angularApp));

app.use((_req, res) => {
  res.status(404).type('text/plain').send('No encontrado');
});

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  console.error('[servidor]', error);
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(500).type('text/plain').send('Error interno');
};
app.use(errorHandler);

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Node Express server listening on http://localhost:${port}`);
    catalogStore.warmUp();
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
