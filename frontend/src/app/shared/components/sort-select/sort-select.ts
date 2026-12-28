import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Icon } from '../icon/icon';

export interface SortOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-sort-select',
  imports: [Icon],
  template: `
    <label class="sort">
      <span class="visually-hidden">დალაგება</span>
      <select [value]="value()" (change)="changed.emit($any($event.target).value)">
        @for (o of options(); track o.value) {
          <option [value]="o.value" [selected]="o.value === value()">{{ o.label }}</option>
        }
      </select>
      <app-icon name="chevronDown" [size]="16" />
    </label>
  `,
  styleUrl: './sort-select.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortSelect {
  readonly options = input.required<SortOption[]>();
  readonly value = input.required<string>();
  readonly changed = output<string>();
}
