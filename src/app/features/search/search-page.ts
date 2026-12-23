import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Loaded, SearchHit, SearchResult } from '../../core/catalog.models';
import { CATEGORIES, CategoryMeta, entryLink } from '../../core/categories';
import { PageMeta } from '../../core/page-meta';
import { Artwork } from '../../shared/artwork';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'er-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Artwork, EmptyState, Icon],
  templateUrl: './search-page.html',
  styleUrl: './search-page.scss',
})
export class SearchPage {
  readonly page = input.required<Loaded<SearchResult>>();
  readonly q = input<string>();

  private readonly router = inject(Router);

  protected readonly result = computed(() => {
    const page = this.page();
    return page.status === 'ok' ? page.data : null;
  });

  /** Hits grouped by category, in the compendium's order. */
  protected readonly groups = computed(() => {
    const hits = this.result()?.hits ?? [];
    return CATEGORIES.map((meta) => ({ meta, hits: hits.filter((h) => h.category === meta.slug) })).filter(
      (group): group is { meta: CategoryMeta; hits: SearchHit[] } => group.hits.length > 0,
    );
  });

  constructor() {
    const pageMeta = inject(PageMeta);
    effect(() => {
      const query = this.q()?.trim();
      pageMeta.set(query ? `«${query}» en el códice` : 'Buscar en el códice');
    });
  }

  protected link(hit: SearchHit) {
    return entryLink(hit.category, hit.id);
  }

  protected onSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const value = (new FormData(form).get('q') ?? '').toString().trim().slice(0, 60);
    this.router.navigate(['/buscar'], { queryParams: { q: value || null } });
  }
}
