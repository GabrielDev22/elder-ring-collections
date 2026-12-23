import {
  ApplicationConfig,
  REQUEST_CONTEXT,
  TransferState,
  inject,
  mergeApplicationConfig,
  provideAppInitializer,
} from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { CatalogApi, STATE_KEYS } from './core/catalog-api';
import { ServerCatalogApi } from './core/catalog-api.server';
import { RenderContext } from './core/render-context';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // On the server, pages read the catalog in-process instead of calling /api.
    { provide: CatalogApi, useClass: ServerCatalogApi },
    // Hand the session-bound client token to the browser inside the rendered page.
    provideAppInitializer(() => {
      const context = inject(REQUEST_CONTEXT, { optional: true }) as RenderContext | null;
      if (context?.clientToken) {
        inject(TransferState).set(STATE_KEYS.clientToken, context.clientToken);
      }
    }),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
