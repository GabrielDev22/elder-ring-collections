import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CATEGORIES, CategoryMeta, REALMS, categoryMeta } from '../core/categories';
import { SearchPalette } from '../core/search-palette';
import { Icon } from '../shared/icon';
import { Sigil } from '../shared/sigil';

const QUICK_LINKS = ['jefes', 'armas', 'hechicerias', 'lugares'].map((slug) => categoryMeta(slug)!);

@Component({
  selector: 'er-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, Icon, Sigil],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
  host: {
    '[class.is-scrolled]': 'scrolled()',
    '[class.is-open]': 'menuOpen()',
    '(document:keydown.escape)': 'closeMenu()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class SiteHeader {
  protected readonly palette = inject(SearchPalette);
  protected readonly realms = REALMS;
  protected readonly quickLinks = QUICK_LINKS;
  protected readonly byRealm: Record<string, CategoryMeta[]> = Object.fromEntries(
    REALMS.map((realm) => [realm.id, CATEGORIES.filter((c) => c.realm === realm.id)]),
  );
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) this.menuOpen.set(false);
      });

    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = document.defaultView!;
      const onScroll = () => this.scrolled.set(view.scrollY > 12);
      onScroll();
      view.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => view.removeEventListener('scroll', onScroll));
    });
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }
}
