import { makeStateKey } from '@angular/core';
import { CategoryList, CategorySlug, EntryDetail, Overview, SearchResult } from './catalog.models';

/**
 * Data access used by pages. Two implementations:
 * - browser: HttpCatalogApi, which only calls our own BFF (/api) with the session token;
 * - server:  ServerCatalogApi, which reads the catalog in-process during SSR and hands the
 *            result to the browser through TransferState (no request on first load).
 */
export abstract class CatalogApi {
  abstract overview(): Promise<Overview>;
  abstract list(category: CategorySlug): Promise<CategoryList>;
  /** Resolves null when the entry does not exist. */
  abstract detail(category: CategorySlug, id: string): Promise<EntryDetail | null>;
  abstract search(query: string): Promise<SearchResult>;
}

export const STATE_KEYS = {
  clientToken: makeStateKey<string>('er.ct'),
  overview: makeStateKey<Overview>('er.overview'),
  list: (category: CategorySlug) => makeStateKey<CategoryList>(`er.list.${category}`),
  detail: (category: CategorySlug, id: string) => makeStateKey<EntryDetail | null>(`er.detail.${category}.${id}`),
  search: (query: string) => makeStateKey<SearchResult>(`er.search.${query.trim().toLowerCase()}`),
};
