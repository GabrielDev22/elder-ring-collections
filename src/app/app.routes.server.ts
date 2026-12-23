import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Every page is rendered per request: data stays fresh, and each response carries its own
 * CSP nonce and session token (prerendered HTML could not).
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];
