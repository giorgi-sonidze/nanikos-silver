import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <div class="mark" [class.is-error]="tone() === 'error'">
      <app-icon [name]="icon()" [size]="26" />
    </div>
    <h3>{{ title() }}</h3>
    @if (message()) {
      <p>{{ message() }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-8) var(--space-4);
      text-align: center;
    }
    .mark {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin-bottom: var(--space-2);
      color: var(--rose-accent);
      border: 1px solid var(--dusty-rose);
      border-radius: 50%;
    }
    .mark.is-error {
      color: var(--danger);
      border-color: #e0b1af;
    }
    h3 {
      font-size: var(--fs-h4);
    }
    p {
      max-width: 28rem;
      color: var(--ink-soft);
      font-size: var(--fs-sm);
    }
    .actions:not(:empty) {
      margin-top: var(--space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState {
  readonly icon = input<IconName>('sparkle');
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly tone = input<'neutral' | 'error'>('neutral');
}
