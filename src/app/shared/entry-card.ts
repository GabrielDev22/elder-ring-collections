import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntryCard as EntryCardData } from '../core/catalog.models';
import { CategoryMeta, entryLink } from '../core/categories';
import { markMorphSource } from '../core/view-transitions';
import { Artwork } from './artwork';
import { formatNumber } from './format';
import { Icon } from './icon';

/**
 * Card of a compendium entry. Categories with a detail page render a link; the others render a
 * flip card whose back face shows everything there is to know about the entry.
 */
@Component({
  selector: 'er-entry-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, Artwork, Icon],
  templateUrl: './entry-card.html',
  styleUrl: './entry-card.scss',
  host: {
    '[style.--accent]': 'meta().accent',
    '[style.--i]': 'index() % 12',
    '[class.is-scene]': "meta().art === 'scene'",
    '[class.is-portrait]': "meta().art === 'portrait'",
    '[class.is-focused]': 'focused()',
  },
})
export class EntryCard {
  readonly card = input.required<EntryCardData>();
  readonly meta = input.required<CategoryMeta>();
  readonly metricLabel = input<string | null>(null);
  readonly metricUnit = input<string | null>(null);
  readonly index = input(0);
  readonly focused = input(false);

  protected readonly flipped = linkedSignal(() => this.focused());
  protected readonly backId = computed(() => `reverso-${this.card().id}`);
  protected readonly metricText = computed(() => {
    const value = this.card().metric;
    if (value === null || !this.metricLabel()) return null;
    return `${formatNumber(value)}${this.metricUnit() ? ` ${this.metricUnit()}` : ''}`;
  });
  protected readonly link = entryLink;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  constructor() {
    // Pointer-following light: plain DOM listener, no change detection on every move.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.host.nativeElement;
      const onMove = (event: PointerEvent) => {
        const rect = element.getBoundingClientRect();
        element.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        element.style.setProperty('--my', `${event.clientY - rect.top}px`);
      };
      element.addEventListener('pointermove', onMove, { passive: true });
      destroyRef.onDestroy(() => element.removeEventListener('pointermove', onMove));
    });
  }

  protected onOpen(): void {
    markMorphSource(this.host.nativeElement.querySelector('.card__art'));
  }

  protected flip(): void {
    const showBack = !this.flipped();
    this.flipped.set(showBack);
    // The hidden face becomes inert: move focus to the control of the visible one.
    afterNextRender(
      () => {
        const selector = showBack ? '.flip__back-btn' : '.flip__trigger';
        this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
