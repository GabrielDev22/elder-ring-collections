import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { StatBlock } from '../../core/catalog.models';
import { Icon } from '../../shared/icon';

const SIZE = 340;
const CENTER = SIZE / 2;
const RADIUS = 118;
const RINGS = [0.25, 0.5, 0.75, 1];

interface Axis {
  key: string;
  label: string;
  value: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lx: number;
  ly: number;
  anchor: 'start' | 'middle' | 'end';
}

/** Radar of a class's starting attributes, with an optional second class overlaid. */
@Component({
  selector: 'er-radar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'panel' },
  templateUrl: './radar-chart.html',
  styleUrl: './radar-chart.scss',
})
export class RadarChart {
  readonly block = input.required<StatBlock>();
  readonly name = input.required<string>();

  protected readonly size = SIZE;
  protected readonly center = CENTER;
  protected readonly compareId = linkedSignal(() => {
    this.block();
    return '';
  });

  private readonly max = computed(() => Math.max(...this.block().stats.map((s) => s.max), 1));

  private point(index: number, ratio: number): [number, number] {
    const count = this.block().stats.length;
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return [CENTER + Math.cos(angle) * RADIUS * ratio, CENTER + Math.sin(angle) * RADIUS * ratio];
  }

  protected readonly axes = computed<Axis[]>(() =>
    this.block().stats.map((stat, i) => {
      const [x, y] = this.point(i, 1);
      const [vx, vy] = this.point(i, (stat.value ?? 0) / this.max());
      const [lx, ly] = this.point(i, 1.2);
      const anchor = Math.abs(lx - CENTER) < 8 ? 'middle' : lx > CENTER ? 'start' : 'end';
      return { key: stat.key, label: stat.label, value: stat.value ?? 0, x, y, vx, vy, lx, ly: ly + 4, anchor };
    }),
  );

  protected readonly rings = computed(() => RINGS.map((ratio) => this.path(this.block().stats.map(() => ratio))));

  protected readonly mainPath = computed(() =>
    this.path(this.block().stats.map((s) => (s.value ?? 0) / this.max())),
  );

  protected readonly compared = computed(() => {
    const id = this.compareId();
    return this.block().compare?.find((c) => c.id === id) ?? null;
  });

  protected readonly comparePath = computed(() => {
    const series = this.compared();
    return series ? this.path(series.values.map((v) => v / this.max())) : null;
  });

  protected css(path: string): string {
    return `path("${path}")`;
  }

  protected onCompare(event: Event): void {
    this.compareId.set((event.target as HTMLSelectElement).value);
  }

  private path(ratios: number[]): string {
    return (
      ratios
        .map((ratio, i) => {
          const [x, y] = this.point(i, ratio);
          return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ') + ' Z'
    );
  }
}
