import { DOCUMENT, Injectable, TransferState, inject } from '@angular/core';
import { STATE_KEYS } from './catalog-api';

const RELOAD_MARK = 'er.session-reload';

/**
 * Holds the token the server bound to this visitor's HttpOnly session. It travels in the
 * server-rendered page and is sent back as a header on every /api call.
 */
@Injectable({ providedIn: 'root' })
export class ClientToken {
  private readonly document = inject(DOCUMENT);
  readonly value = inject(TransferState).get(STATE_KEYS.clientToken, '');

  /**
   * The session expired (or the token is stale): reload the page so the server issues a new
   * one. Guarded so a persistent failure can never turn into a reload loop.
   */
  renew(): void {
    const view = this.document.defaultView;
    if (!view) return;
    try {
      const last = Number(view.sessionStorage.getItem(RELOAD_MARK) ?? 0);
      if (Date.now() - last < 30_000) return;
      view.sessionStorage.setItem(RELOAD_MARK, String(Date.now()));
    } catch {
      return;
    }
    view.location.reload();
  }
}
