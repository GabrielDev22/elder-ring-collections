import { RESPONSE_INIT, inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { CatalogApi } from './catalog-api';
import { CategoryList, EntryDetail, Loaded, Overview, SearchResult } from './catalog.models';
import { categoryMeta, isCategorySlug } from './categories';

const ID_PATTERN = /^[a-z0-9]{10,48}$/;

/**
 * Wraps a load so pages can render "not found" / "unavailable" states instead of failing the
 * navigation. During SSR it also sets the real HTTP status (404 / 503) of the response.
 */
function settle<T>(load: () => Promise<T | null>): Promise<Loaded<T>> {
  const responseInit = inject(RESPONSE_INIT, { optional: true });
  const status = (code: number) => {
    if (responseInit) responseInit.status = code;
  };
  return load().then(
    (data): Loaded<T> => {
      if (data === null) {
        status(404);
        return { status: 'not-found' };
      }
      return { status: 'ok', data };
    },
    (): Loaded<T> => {
      status(503);
      return { status: 'error' };
    },
  );
}

function notFound<T>(): Loaded<T> {
  const responseInit = inject(RESPONSE_INIT, { optional: true });
  if (responseInit) responseInit.status = 404;
  return { status: 'not-found' };
}

export const overviewResolver: ResolveFn<Loaded<Overview>> = () => {
  const api = inject(CatalogApi);
  return settle(() => api.overview());
};

export const listResolver: ResolveFn<Loaded<CategoryList>> = (route) => {
  const category = route.paramMap.get('category');
  if (!isCategorySlug(category)) return notFound();
  const api = inject(CatalogApi);
  return settle(() => api.list(category));
};

export const detailResolver: ResolveFn<Loaded<EntryDetail>> = (route) => {
  const category = route.paramMap.get('category');
  const id = route.paramMap.get('id') ?? '';
  if (!isCategorySlug(category) || !categoryMeta(category)?.hasDetail || !ID_PATTERN.test(id)) {
    return notFound();
  }
  const api = inject(CatalogApi);
  return settle(() => api.detail(category, id));
};

export const searchResolver: ResolveFn<Loaded<SearchResult>> = (route) => {
  const query = (route.queryParamMap.get('q') ?? '').slice(0, 60);
  const api = inject(CatalogApi);
  return settle(() => api.search(query));
};
