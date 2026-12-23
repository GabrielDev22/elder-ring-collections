import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { ArtStyle } from '../core/categories';
import { Icon } from './icon';

/**
 * Entry artwork with a graceful fallback (category sigil) when there is no image or it fails.
 * `scene` screenshots fill the frame; `relic` icons float over a soft glow.
 */
@Component({
  selector: 'er-artwork',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class: 'art',
    '[class.art--scene]': "kind() === 'scene'",
    '[class.art--portrait]': "kind() === 'portrait'",
    '[class.art--relic]': "kind() === 'relic'",
    '[class.is-missing]': '!showImage()',
  },
  template: `
    @if (showImage()) {
      @if (eager()) {
        <img
          #img
          [src]="src()"
          [alt]="alt()"
          [attr.fetchpriority]="priority() ? 'high' : null"
          decoding="async"
          (error)="failed.set(true)"
        />
      } @else {
        <img #img loading="lazy" decoding="async" [src]="src()" [alt]="alt()" (error)="failed.set(true)" />
      }
    } @else {
      <span class="art__fallback" role="img" [attr.aria-label]="alt() + ' (sin ilustración)'">
        <er-icon [name]="icon()" />
      </span>
    }
  `,
})
export class Artwork {
  readonly src = input<string | null>(null);
  readonly alt = input('');
  readonly icon = input('rune');
  readonly kind = input<ArtStyle>('relic');
  /** Load right away instead of lazily: for artwork visible on first paint. */
  readonly eager = input(false);
  /** The page's main image (its Largest Contentful Paint): fetched ahead of the rest. */
  readonly priority = input(false);

  /** Resets whenever the source changes. */
  protected readonly failed = linkedSignal(() => {
    this.src();
    return false;
  });
  protected readonly showImage = computed(() => !!this.src() && !this.failed());
  private readonly img = viewChild<ElementRef<HTMLImageElement>>('img');

  constructor() {
    // An image that failed before hydration never fires (error) for us: check it once.
    afterNextRender(() => {
      const element = this.img()?.nativeElement;
      if (element?.complete && element.naturalWidth === 0) this.failed.set(true);
    });
  }
}
