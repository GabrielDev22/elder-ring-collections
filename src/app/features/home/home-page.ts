import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EntryRef, Loaded, Overview } from '../../core/catalog.models';
import { CATEGORIES, CategoryMeta, REALMS, entryLink } from '../../core/categories';
import { PageMeta } from '../../core/page-meta';
import { SearchPalette } from '../../core/search-palette';
import { markMorphSource } from '../../core/view-transitions';
import { Artwork } from '../../shared/artwork';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';
import { Sigil } from '../../shared/sigil';

const TITLE = 'Códice Sinluz';

@Component({
  selector: 'er-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Artwork, EmptyState, Icon, Sigil],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  readonly page = input.required<Loaded<Overview>>();

  protected readonly palette = inject(SearchPalette);
  protected readonly realms = REALMS;
  protected readonly title = TITLE;
  protected readonly letters = TITLE.split('');
  protected readonly byRealm: Record<string, CategoryMeta[]> = Object.fromEntries(
    REALMS.map((realm) => [realm.id, CATEGORIES.filter((c) => c.realm === realm.id)]),
  );

  protected readonly overview = computed(() => {
    const page = this.page();
    return page.status === 'ok' ? page.data : null;
  });
  protected readonly counts = computed(
    () => new Map((this.overview()?.categories ?? []).map((c) => [c.category, c.total] as const)),
  );
  protected readonly stats = computed(() => {
    const overview = this.overview();
    if (!overview) return [];
    const count = (slug: string) => this.counts().get(slug as never) ?? 0;
    return [
      { label: 'Entradas', value: overview.totalEntries },
      { label: 'Jefes', value: count('jefes') },
      { label: 'Armas', value: count('armas') },
      { label: 'Lugares', value: count('lugares') },
    ];
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    inject(PageMeta).set(null);
  }

  protected link(ref: EntryRef) {
    return entryLink(ref.category, ref.id);
  }

  protected morphFeatured(): void {
    markMorphSource(this.host.nativeElement.querySelector('.featured__art'));
  }
}
