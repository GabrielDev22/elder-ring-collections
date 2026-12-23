import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EntryDetail, EntryRef, Loaded } from '../../core/catalog.models';
import { categoryMeta, entryLink } from '../../core/categories';
import { PageMeta } from '../../core/page-meta';
import { MORPH_TARGET_ATTR, markMorphSource } from '../../core/view-transitions';
import { Artwork } from '../../shared/artwork';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';
import { RadarChart } from './radar-chart';
import { StatBlock } from './stat-block';

@Component({
  selector: 'er-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Artwork, EmptyState, Icon, RadarChart, StatBlock],
  templateUrl: './detail-page.html',
  styleUrl: './detail-page.scss',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class DetailPage {
  readonly page = input.required<Loaded<EntryDetail>>();
  readonly category = input<string>();

  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  protected readonly detail = computed(() => {
    const page = this.page();
    return page.status === 'ok' ? page.data : null;
  });
  protected readonly meta = computed(() => categoryMeta(this.detail()?.category ?? this.category()));
  protected readonly metaOf = categoryMeta;

  constructor() {
    const pageMeta = inject(PageMeta);
    effect(() => {
      const detail = this.detail();
      const meta = this.meta();
      if (detail && meta) {
        pageMeta.set(`${detail.name} · ${meta.singular}`, detail.description);
      } else {
        pageMeta.set(this.page().status === 'error' ? 'Códice no disponible' : 'Entrada no encontrada');
      }
    });
  }

  protected link(ref: EntryRef) {
    return entryLink(ref.category, ref.id);
  }

  /** Prev / next: the current artwork morphs into the next one. */
  protected morphHero(): void {
    markMorphSource(this.host.nativeElement.querySelector(`[${MORPH_TARGET_ATTR}]`));
  }

  protected morphFrom(event: MouseEvent): void {
    markMorphSource((event.currentTarget as HTMLElement).querySelector('.art'));
  }

  protected scrollRelated(direction: 1 | -1): void {
    const track = this.track()?.nativeElement;
    track?.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
  }

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (target?.closest('dialog')) return;
    const detail = this.detail();
    const ref = event.key === 'ArrowLeft' ? detail?.prev : event.key === 'ArrowRight' ? detail?.next : null;
    if (!ref) return;
    event.preventDefault();
    this.morphHero();
    this.router.navigate(['/', ref.category, ref.id]);
  }
}
