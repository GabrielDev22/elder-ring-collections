import { Injectable, signal } from '@angular/core';

/** Open/closed state of the global search palette (Ctrl+K). */
@Injectable({ providedIn: 'root' })
export class SearchPalette {
  readonly isOpen = signal(false);
  readonly initialQuery = signal('');

  open(query = ''): void {
    this.initialQuery.set(query);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }
}
