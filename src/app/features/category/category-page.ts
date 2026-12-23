import { Location, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CategoryList, EntryCard as EntryCardData, Loaded } from '../../core/catalog.models';
import { REALMS, categoryMeta } from '../../core/categories';
import { PageMeta } from '../../core/page-meta';
import { EmptyState } from '../../shared/empty-state';
import { EntryCard } from '../../shared/entry-card';
import { Icon } from '../../shared/icon';

type SortKey = 'nombre' | 'nombre-desc' | 'mayor' | 'menor';

const PAGE_SIZE = 36;
/** Browser-only memory of how many cards were shown, so "back" lands where the visitor was. */
const shownMemory = new Map<string, number>();

function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

@Component({
  selector: 'er-category-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyState, EntryCard, Icon],
  templateUrl: './category-page.html',
  styleUrl: './category-page.scss',
})
export class CategoryPage {
  readonly page = input.required<Loaded<CategoryList>>();
  /** Route param and query params (bound by the router). */
  readonly category = input<string>();
  readonly q = input<string>();
  readonly grupo = input<string>();
  readonly orden = input<string>();
  readonly foco = input<string>();

  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly sentinel = viewChild<ElementRef<HTMLElement>>('sentinel');

  protected readonly meta = computed(() => categoryMeta(this.category()));
  protected readonly realm = computed(() => REALMS.find((r) => r.id === this.meta()?.realm)?.label ?? '');
  protected readonly list = computed(() => {
    const page = this.page();
    return page.status === 'ok' ? page.data : null;
  });

  protected readonly query = linkedSignal(() => (this.q() ?? '').slice(0, 60));
  protected readonly group = linkedSignal(() => this.grupo() ?? null);
  protected readonly sort = linkedSignal<SortKey>(() => {
    const value = this.orden();
    return value === 'nombre-desc' || value === 'mayor' || value === 'menor' ? value : 'nombre';
  });

  protected readonly sortOptions = computed(() => {
    const metric = this.list()?.metricLabel;
    const options: { value: SortKey; label: string }[] = [
      { value: 'nombre', label: 'Nombre: A → Z' },
      { value: 'nombre-desc', label: 'Nombre: Z → A' },
    ];
    if (metric) {
      options.push(
        { value: 'mayor', label: `${metric}: mayor primero` },
        { value: 'menor', label: `${metric}: menor primero` },
      );
    }
    return options;
  });

  /** Pre-folded search text per entry (name + group + caption). */
  private readonly haystack = computed(() => {
    const map = new Map<string, string>();
    for (const item of this.list()?.items ?? []) {
      map.set(item.id, fold(`${item.name} ${item.group ?? ''} ${item.caption ?? ''}`));
    }
    return map;
  });

  protected readonly filtered = computed<EntryCardData[]>(() => {
    const list = this.list();
    if (!list) return [];
    const words = fold(this.query()).split(/\s+/).filter(Boolean);
    const group = this.group();
    const haystack = this.haystack();
    const items = list.items.filter(
      (item) =>
        (!group || item.group === group) && words.every((word) => haystack.get(item.id)!.includes(word)),
    );
    const sort = this.sort();
    if (sort === 'nombre') return items;
    if (sort === 'nombre-desc') return [...items].reverse();
    const direction = sort === 'mayor' ? -1 : 1;
    return [...items].sort((a, b) => {
      if (a.metric === null) return b.metric === null ? 0 : 1;
      if (b.metric === null) return -1;
      return (a.metric - b.metric) * direction;
    });
  });

  private readonly memoryKey = computed(
    () => `${this.category()}|${this.query()}|${this.group()}|${this.sort()}`,
  );

  protected readonly limit = linkedSignal({
    source: () => ({ items: this.filtered(), focus: this.foco(), key: this.memoryKey() }),
    computation: ({ items, focus, key }) => {
      const index = focus ? items.findIndex((item) => item.id === focus) : -1;
      const needed = Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE;
      const remembered = this.isBrowser ? (shownMemory.get(key) ?? 0) : 0;
      return Math.max(PAGE_SIZE, needed, remembered);
    },
  });

  protected readonly visible = computed(() => this.filtered().slice(0, this.limit()));
  protected readonly remaining = computed(() => Math.max(this.filtered().length - this.limit(), 0));

  constructor() {
    const pageMeta = inject(PageMeta);
    effect(() => {
      const meta = this.meta();
      pageMeta.set(meta ? meta.label : 'Sección desconocida', meta?.tagline);
    });

    if (!this.isBrowser) return;

    // Remember how far the visitor scrolled in this list.
    effect(() => shownMemory.set(this.memoryKey(), this.limit()));

    // Keep filters in the URL (shareable, and restored on "back") without a navigation.
    let firstRun = true;
    effect(() => {
      const queryParams = {
        q: this.query().trim() || null,
        grupo: this.group(),
        orden: this.sort() === 'nombre' ? null : this.sort(),
        foco: untracked(this.foco) ?? null,
      };
      if (firstRun) {
        firstRun = false;
        return;
      }
      const tree = this.router.createUrlTree(['/', untracked(this.category)], { queryParams });
      this.location.replaceState(this.router.serializeUrl(tree));
    });

    // Infinite scroll: load the next batch when the sentinel approaches the viewport.
    const destroyRef = inject(DestroyRef);
    const document = inject(DOCUMENT);
    const injector = inject(Injector);
    let observer: IntersectionObserver | undefined;
    afterNextRender(() => {
      observer = new IntersectionObserver(
        (records) => {
          if (records.some((r) => r.isIntersecting) && this.remaining() > 0) this.showMore();
        },
        { rootMargin: '900px 0px' },
      );
    });

    // Arriving from search (?foco=<id>): bring that card into view once it is rendered.
    effect(() => {
      const focus = this.foco();
      if (!focus) return;
      afterNextRender(
        () =>
          document
            .querySelector(`[data-id="${CSS.escape(focus)}"]`)
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
        { injector },
      );
    });
    effect(() => {
      this.limit();
      const element = this.sentinel()?.nativeElement;
      if (!observer || !element) return;
      // Re-observing fires a fresh callback, so short pages keep filling the screen.
      observer.unobserve(element);
      observer.observe(element);
    });
    destroyRef.onDestroy(() => observer?.disconnect());
  }

  protected showMore(): void {
    this.limit.update((value) => value + PAGE_SIZE);
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value.slice(0, 60));
  }

  protected onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as SortKey);
  }

  protected toggleGroup(value: string | null): void {
    this.group.update((current) => (current === value ? null : value));
  }

  protected reset(): void {
    this.query.set('');
    this.group.set(null);
    this.sort.set('nombre');
  }
}
