import { Injectable, StateKey, TransferState, inject } from '@angular/core';
import { catalogService } from '../../server/catalog/service';
import { CatalogApi, STATE_KEYS } from './catalog-api';
import { CategoryList, CategorySlug, EntryDetail, Overview, SearchResult } from './catalog.models';

/**
 * Server-only implementation (provided in app.config.server.ts, so it never reaches the
 * browser bundle). Reads the catalog in-process and leaves each result in TransferState, so
 * the browser hydrates without making a single data request.
 */
@Injectable()
export class ServerCatalogApi extends CatalogApi {
  private readonly state = inject(TransferState);

  async overview(): Promise<Overview> {
    return this.keep(STATE_KEYS.overview, await catalogService.overview());
  }

  async list(category: CategorySlug): Promise<CategoryList> {
    return this.keep(STATE_KEYS.list(category), await catalogService.list(category));
  }

  async detail(category: CategorySlug, id: string): Promise<EntryDetail | null> {
    return this.keep(STATE_KEYS.detail(category, id), await catalogService.detail(category, id));
  }

  async search(query: string): Promise<SearchResult> {
    return this.keep(STATE_KEYS.search(query), await catalogService.search(query));
  }

  private keep<T>(key: StateKey<T>, value: T): T {
    this.state.set(key, value);
    return value;
  }
}
