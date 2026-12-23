import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'er-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="mist" aria-hidden="true"></div>
    <span class="sigil"><er-icon [name]="icon()" /></span>
    @if (level() === 1) {
      <h1 class="title">{{ heading() }}</h1>
    } @else {
      <h2 class="title">{{ heading() }}</h2>
    }
    <p>{{ text() }}</p>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 0.9rem;
      padding: clamp(3rem, 8vw, 5rem) 1.5rem;
      text-align: center;
      isolation: isolate;
      animation: fade 0.6s ease both;
    }
    .mist {
      position: absolute;
      inset: 10% 20%;
      z-index: -1;
      background: radial-gradient(closest-side, rgba(200, 190, 170, 0.08), transparent);
      filter: blur(20px);
      animation: glow-pulse 6s ease-in-out infinite;
    }
    .sigil {
      display: grid;
      place-items: center;
      width: 4.5rem;
      height: 4.5rem;
      font-size: 2rem;
      color: var(--gold-3);
      border: 1px solid var(--line-2);
      border-radius: 50%;
      box-shadow: 0 0 40px -12px var(--gold-glow), inset 0 0 20px rgba(221, 185, 111, 0.08);
      --icon-stroke: 1.2;
    }
    .title {
      font-size: clamp(1.3rem, 3vw, 1.7rem);
    }
    p {
      max-width: 34rem;
      font-style: italic;
      color: var(--text-3);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      margin-top: 0.5rem;
    }
  `,
})
export class EmptyState {
  readonly icon = input('eye');
  readonly heading = input.required<string>();
  readonly text = input('');
  /** 1 when the empty state is the whole page (404, errors), so the page keeps a single <h1>. */
  readonly level = input<1 | 2>(2);
}
