import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { CatalogApi } from '../core/catalog-api';
import { SearchHit } from '../core/catalog.models';
import { CATEGORIES, categoryMeta, entryLink } from '../core/categories';
import { SearchPalette } from '../core/search-palette';
import { Artwork } from '../shared/artwork';
import { Icon } from '../shared/icon';

type State = 'idle' | 'loading' | 'results' | 'empty' | 'error';

const SUGGESTIONS = ['Radahn', 'Moonveil', 'Malenia', 'Comet', 'Stormveil', 'Mimic'];

@Component({
  selector: 'er-search-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Artwork],
  templateUrl: './search-palette.html',
  styleUrl: './search-palette.scss',
  host: { '(document:keydown)': 'onGlobalKey($event)' },
})
export class SearchPaletteDialog {
  protected readonly palette = inject(SearchPalette);
  private readonly api = inject(CatalogApi);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  protected readonly query = signal('');
  protected readonly state = signal<State>('idle');
  protected readonly hits = signal<SearchHit[]>([]);
  protected readonly total = signal(0);
  protected readonly active = signal(0);
  protected readonly activeId = computed(() =>
    this.state() === 'results' && this.hits().length ? `pal-opt-${this.active()}` : null,
  );
  protected readonly suggestions = SUGGESTIONS;
  protected readonly shortcuts = CATEGORIES.slice(0, 8);
  protected readonly meta = categoryMeta;

  private timer: ReturnType<typeof setTimeout> | undefined;
  private requestId = 0;

  constructor() {
    effect(() => {
      const open = this.palette.isOpen();
      if (!this.isBrowser) return;
      const dialog = this.dialog().nativeElement;
      if (open && !dialog.open) {
        dialog.showModal();
        const initial = this.palette.initialQuery();
        this.setQuery(initial);
        queueMicrotask(() => this.input().nativeElement.select());
      } else if (!open && dialog.open) {
        dialog.close();
      }
    });
  }

  protected onGlobalKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.palette.isOpen() ? this.palette.close() : this.palette.open();
    } else if (event.key === '/' && !typing && !this.palette.isOpen()) {
      event.preventDefault();
      this.palette.open();
    }
  }

  protected onInput(event: Event): void {
    this.setQuery((event.target as HTMLInputElement).value);
  }

  protected useSuggestion(text: string): void {
    this.setQuery(text);
    this.input().nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.hits().length;
    if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.active.update((i) => (i + 1) % count);
      this.scrollActiveIntoView();
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.active.update((i) => (i - 1 + count) % count);
      this.scrollActiveIntoView();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const hit = this.hits()[this.active()];
      if (hit && this.state() === 'results') this.openHit(hit);
      else if (this.query().trim().length >= 2) this.seeAll();
    }
  }

  protected openHit(hit: SearchHit): void {
    const link = entryLink(hit.category, hit.id);
    this.palette.close();
    this.router.navigate(link.commands, { queryParams: link.queryParams ?? undefined });
  }

  protected openCategory(slug: string): void {
    this.palette.close();
    this.router.navigate(['/', slug]);
  }

  protected seeAll(): void {
    const q = this.query().trim();
    this.palette.close();
    this.router.navigate(['/buscar'], { queryParams: { q } });
  }

  /** Clicking the dimmed backdrop (the dialog element itself) closes the palette. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.palette.close();
  }

  protected onClosed(): void {
    this.palette.close();
  }

  private setQuery(value: string): void {
    const query = value.slice(0, 60);
    this.query.set(query);
    clearTimeout(this.timer);
    const id = ++this.requestId;
    if (query.trim().length < 2) {
      this.state.set('idle');
      this.hits.set([]);
      return;
    }
    this.state.set('loading');
    this.timer = setTimeout(async () => {
      try {
        const result = await this.api.search(query);
        if (id !== this.requestId) return;
        this.hits.set(result.hits);
        this.total.set(result.total);
        this.active.set(0);
        this.state.set(result.hits.length ? 'results' : 'empty');
      } catch {
        if (id === this.requestId) this.state.set('error');
      }
    }, 180);
  }

  private scrollActiveIntoView(): void {
    queueMicrotask(() =>
      this.dialog().nativeElement.querySelector(`#pal-opt-${this.active()}`)?.scrollIntoView({ block: 'nearest' }),
    );
  }
}
