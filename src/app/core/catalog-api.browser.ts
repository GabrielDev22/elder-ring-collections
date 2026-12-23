import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, StateKey, TransferState, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CatalogApi, STATE_KEYS } from './catalog-api';
import { CategoryList, CategorySlug, EntryDetail, Overview, SearchResult } from './catalog.models';
import { ClientToken } from './client-token';

const MEMORY_LIMIT = 60;

/**
 * Browser implementation: first looks for data the server already rendered (TransferState),
 * then for an in-memory copy, and only then calls our own BFF.
 */
@Injectable()
export class HttpCatalogApi extends CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly state = inject(TransferState);
  private readonly token = inject(ClientToken);
  private readonly memory = new Map<string, Promise<unknown>>();

  overview(): Promise<Overview> {
    return this.load(STATE_KEYS.overview, '/api/overview') as Promise<Overview>;
  }

  list(category: CategorySlug): Promise<CategoryList> {
    return this.load(STATE_KEYS.list(category), `/api/catalog/${encodeURIComponent(category)}`) as Promise<CategoryList>;
  }

  detail(category: CategorySlug, id: string): Promise<EntryDetail | null> {
    return this.load(
      STATE_KEYS.detail(category, id),
      `/api/catalog/${encodeURIComponent(category)}/${encodeURIComponent(id)}`,
      true,
    );
  }

  search(query: string): Promise<SearchResult> {
    const params = new HttpParams().set('q', query);
    return this.load(STATE_KEYS.search(query), '/api/search', false, params) as Promise<SearchResult>;
  }

  private load<T>(key: StateKey<T>, url: string, allowNotFound = false, params?: HttpParams): Promise<T | null> {
    if (this.state.hasKey(key)) {
      const rendered = this.state.get(key, null);
      this.state.remove(key);
      this.remember(key, Promise.resolve(rendered));
      return Promise.resolve(rendered);
    }
    const cached = this.memory.get(key);
    if (cached) return cached as Promise<T | null>;
    const request = this.request<T>(url, params, allowNotFound);
    this.remember(key, request);
    // Failed requests are not cached: the next navigation retries.
    request.catch(() => this.memory.delete(key));
    return request;
  }

  private remember(key: string, value: Promise<unknown>): void {
    this.memory.delete(key);
    this.memory.set(key, value);
    if (this.memory.size > MEMORY_LIMIT) {
      this.memory.delete(this.memory.keys().next().value!);
    }
  }

  private async request<T>(url: string, params: HttpParams | undefined, allowNotFound: boolean): Promise<T | null> {
    try {
      return await firstValueFrom(
        this.http.get<T>(url, { params, headers: { 'X-ER-Token': this.token.value } }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 404 && allowNotFound) return null;
        if (error.status === 401 || error.status === 403) this.token.renew();
      }
      throw error;
    }
  }
}
