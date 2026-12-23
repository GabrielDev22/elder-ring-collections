import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isPlatformBrowser } from '@angular/common';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

/** Thin golden line at the top while a navigation (and its data) is loading. */
@Component({
  selector: 'er-route-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<div class="bar" [class.is-active]="active()" [class.is-done]="done()"></div>`,
  styles: `
    .bar {
      position: fixed;
      inset: 0 0 auto;
      z-index: 80;
      height: 2px;
      transform: scaleX(0);
      transform-origin: left;
      opacity: 0;
      background: linear-gradient(90deg, transparent, var(--gold-3) 20%, var(--gold-1));
      box-shadow: 0 0 14px var(--gold-glow), 0 0 4px var(--gold-2);
    }
    .is-active {
      opacity: 1;
      transform: scaleX(0.75);
      transition: transform 6s cubic-bezier(0.08, 0.6, 0.2, 1), opacity 0.2s ease;
    }
    .is-done {
      opacity: 0;
      transform: scaleX(1);
      transition: transform 0.25s ease, opacity 0.4s ease 0.2s;
    }
  `,
})
export class RouteProgress {
  protected readonly active = signal(false);
  protected readonly done = signal(false);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    let pending: ReturnType<typeof setTimeout> | undefined;
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          clearTimeout(pending);
          pending = setTimeout(() => {
            this.done.set(false);
            this.active.set(true);
          }, 120);
        } else if (
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError
        ) {
          clearTimeout(pending);
          if (this.active()) {
            this.done.set(true);
            pending = setTimeout(() => {
              this.active.set(false);
              this.done.set(false);
            }, 650);
          }
        }
      });
  }
}
