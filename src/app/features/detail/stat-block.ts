import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Stat, StatBlock as StatBlockData } from '../../core/catalog.models';
import { formatNumber } from '../../shared/format';

@Component({
  selector: 'er-stat-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'panel' },
  template: `
    @let data = block();
    <h2 class="sb__title">{{ data.title }}</h2>
    @switch (data.style) {
      @case ('bars') {
        <ul class="bars">
          @for (stat of data.stats; track stat.key; let i = $index) {
            <li class="bar" [style.--p]="percent(stat)" [style.--i]="i">
              <span class="bar__label">{{ stat.label }}</span>
              <span
                class="bar__track"
                role="meter"
                aria-valuemin="0"
                [attr.aria-valuemax]="stat.max"
                [attr.aria-valuenow]="stat.value"
                [attr.aria-label]="stat.label"
              >
                <span class="bar__fill"></span>
              </span>
              <span class="bar__value" [class.is-zero]="!stat.value">{{ format(stat.value) }}</span>
            </li>
          }
        </ul>
      }
      @case ('grades') {
        <ul class="grades">
          @for (stat of data.stats; track stat.key) {
            <li class="grade" [attr.data-grade]="stat.grade">
              <span class="grade__letter">{{ stat.grade }}</span>
              <span class="grade__label">{{ stat.label }}</span>
            </li>
          }
        </ul>
      }
      @case ('requirements') {
        <ul class="reqs">
          @for (stat of data.stats; track stat.key) {
            <li class="req" [class.is-zero]="!stat.value">
              <span class="req__value">{{ stat.value || '—' }}</span>
              <span class="req__label">{{ stat.label }}</span>
            </li>
          }
        </ul>
      }
    }
    @if (data.note) {
      <p class="sb__note">{{ data.note }}</p>
    }
  `,
  styleUrl: './stat-block.scss',
})
export class StatBlock {
  readonly block = input.required<StatBlockData>();
  protected readonly format = formatNumber;

  protected percent(stat: Stat): number {
    if (!stat.value || !stat.max) return 0;
    return Math.min(Math.round((stat.value / stat.max) * 1000) / 10, 100);
  }
}
