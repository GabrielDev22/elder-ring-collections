import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Hand-drawn 24x24 line icons (stroke = currentColor). */
const ICONS: Record<string, string[]> = {
  // Categories
  skull: [
    'M12 3c-4.4 0-7.5 3-7.5 7.2 0 2.5 1.1 4.2 2.8 5.2v2.6a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1v-2.6c1.7-1 2.8-2.7 2.8-5.2C19.5 6 16.4 3 12 3z',
    'M7.6 11.2a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0',
    'M13 11.2a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0',
    'M12 13.8l-.9 1.5h1.8z',
    'M10.2 19v-1.8M13.8 19v-1.8',
  ],
  claw: ['M5.5 4.5c3.2 3 4.6 7.2 3.8 14', 'M10.8 3.2c2.6 3.6 3.6 8.3 2.4 15.3', 'M16.2 4.2c2.2 3.2 2.8 7.4 1.6 12.3'],
  sword: [
    'M20 4v3.6L10.6 17 7 13.4 16.4 4z',
    'M5.4 12.2l6.4 6.4',
    'M8.6 15.4l-3.8 3.8',
    'M3.6 20.4a1 1 0 1 0 1.4-1.4 1 1 0 0 0-1.4 1.4z',
  ],
  shield: ['M12 3l7.5 2.8v5.4c0 4.6-3.1 8.1-7.5 9.8-4.4-1.7-7.5-5.2-7.5-9.8V5.8z', 'M12 6.5v11', 'M8.2 9.6l3.8 2.6 3.8-2.6'],
  helm: ['M5 14.5C5 9.2 8.1 5 12 5s7 4.2 7 9.5V20h-4v-4.8H9V20H5z', 'M8 11.5h8', 'M12 5V2.8', 'M12 11.5v3.7'],
  arrow: ['M5 19L19.5 4.5', 'M14.2 4.5h5.3v5.3', 'M5 19H2.6M5 19v2.4', 'M7.4 16.6H5M7.4 16.6V19'],
  ember: [
    'M12 3c1 3.2 4.6 5 4.6 9.6a4.6 4.6 0 0 1-9.2 0c0-2 1-3.6 2.2-4.7.2 1.6 1 2.6 2 3.2-.4-2.9-.1-5.5.4-8.1z',
    'M12 20.2a2 2 0 0 0 2-2c0-1.4-1-2.3-2-3.5-1 1.2-2 2.1-2 3.5a2 2 0 0 0 2 2z',
  ],
  star: ['M12 3l1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-1.8z', 'M19 2.8v3.4M17.3 4.5h3.4'],
  sun: [
    'M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0',
    'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3',
    'M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  ],
  wisp: ['M7 20v-8a5 5 0 0 1 10 0v8l-1.7-1.3L13.6 20 12 18.7 10.4 20l-1.7-1.3z', 'M10 11.2v1.2M14 11.2v1.2'],
  map: ['M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z', 'M9 4.5v13M15 6.5v13'],
  mask: [
    'M12 3c-4 0-6.5 3.5-6.5 8.5 0 3 .7 6.2 1.5 9.5h10c.8-3.3 1.5-6.5 1.5-9.5C18.5 6.5 16 3 12 3z',
    'M9 12.5c.8-2.2 1.8-3.3 3-3.3s2.2 1.1 3 3.3c-.6 1.6-1.6 2.5-3 2.5s-2.4-.9-3-2.5z',
  ],
  crest: ['M6 3h12v11.5L12 21l-6-6.5z', 'M9 7.8l3 3 3-3', 'M9 12l3 3 3-3'],
  flask: ['M9.8 3h4.4', 'M10.5 3v5.2L6 16.5A2.6 2.6 0 0 0 8.3 20h7.4a2.6 2.6 0 0 0 2.3-3.5L13.5 8.2V3', 'M7.6 14h8.8'],
  amulet: [
    'M7 3c0 3.4 2.2 6.2 5 6.2S17 6.4 17 3',
    'M7 15.2a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
    'M12 12.7l2.5 2.5-2.5 2.5-2.5-2.5z',
  ],
  // Interface
  search: ['M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0', 'M15.4 15.4l5.1 5.1'],
  close: ['M6 6l12 12M18 6L6 18'],
  'chevron-left': ['M15 5l-7 7 7 7'],
  'chevron-right': ['M9 5l7 7-7 7'],
  'chevron-down': ['M5 9l7 7 7-7'],
  'arrow-left': ['M19 12H5', 'M11 6l-6 6 6 6'],
  'arrow-right': ['M5 12h14', 'M13 6l6 6-6 6'],
  menu: ['M4 7h16M4 12h16M4 17h16'],
  sort: ['M7 4v16', 'M3.5 16.5L7 20l3.5-3.5', 'M17 20V4', 'M13.5 7.5L17 4l3.5 3.5'],
  loot: ['M8 7.5L6.5 4h11L16 7.5', 'M8 7.5h8c2.8 2.3 4.5 5.4 4.5 8.5a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4c0-3.1 1.7-6.2 4.5-8.5z', 'M10 13.5h4'],
  rune: ['M12 3l7.5 9-7.5 9-7.5-9z', 'M12 7.5v9M9.5 10.5l5 3'],
  flip: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 4.5V11h-6.5'],
  quote: ['M10 14.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0', 'M5 14.5c0-4 1.6-6.6 4.6-8', 'M18.5 14.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0', 'M13.5 14.5c0-4 1.6-6.6 4.6-8'],
  pin: ['M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z', 'M9.7 10a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0'],
  sparkle: ['M12 4l1.4 5.6L19 11l-5.6 1.4L12 18l-1.4-5.6L5 11l5.6-1.4z'],
  grid: ['M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0'],
};

@Component({
  selector: 'er-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'er-icon', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" focusable="false">
      @for (d of paths(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 1em;
      height: 1em;
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: var(--icon-stroke, 1.6);
      stroke-linecap: round;
      stroke-linejoin: round;
      overflow: visible;
    }
  `,
})
export class Icon {
  readonly name = input.required<string>();
  protected readonly paths = computed(() => ICONS[this.name()] ?? ICONS['rune']);
}
