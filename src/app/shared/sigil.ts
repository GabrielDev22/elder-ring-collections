import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The site's emblem: a withered tree inside a broken ring of runes. */
@Component({
  selector: 'er-sigil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.is-animated]': 'animated()' },
  template: `
    <svg viewBox="0 0 64 64" focusable="false">
      <circle class="ring ring--outer" cx="32" cy="32" r="29" />
      <circle class="ring ring--runes" cx="32" cy="32" r="24.5" />
      <path class="tree" d="M32 13v37" />
      <path
        class="tree"
        d="M32 40c-5.5-2.6-9.8-8-11-15.5M32 40c5.5-2.6 9.8-8 11-15.5M32 31c-3.4-2-5.6-5.4-6.2-9.6M32 31c3.4-2 5.6-5.4 6.2-9.6M32 23.5c-1.6-1.3-2.6-3.2-2.9-5.4M32 23.5c1.6-1.3 2.6-3.2 2.9-5.4"
      />
      <path class="tree" d="M24.5 50h15M27.5 53.5h9" />
      <circle class="spark" cx="32" cy="12" r="1.6" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-grid;
      width: 1em;
      height: 1em;
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .ring--outer {
      stroke-width: 1.4;
    }
    .ring--runes {
      stroke-width: 1;
      stroke-dasharray: 1.5 3.2 6 3.2;
      opacity: 0.75;
      transform-origin: 32px 32px;
    }
    .tree {
      stroke-width: 1.7;
    }
    .spark {
      fill: currentColor;
      stroke: none;
      filter: drop-shadow(0 0 3px currentColor);
    }
    :host(.is-animated) .ring--runes {
      animation: spin 60s linear infinite;
    }
    :host(.is-animated) .spark {
      animation: flicker 3.5s infinite;
    }
  `,
})
export class Sigil {
  readonly animated = input(false);
}
