import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-section-heading',
  template: `
    @if (eyebrow()) {
      <p class="eyebrow">{{ eyebrow() }}</p>
    }
    <h2>{{ title() }}</h2>
    @if (subtitle()) {
      <p class="subtitle">{{ subtitle() }}</p>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 40rem;
    }
    :host(.center) {
      align-items: center;
      margin-inline: auto;
      text-align: center;
    }
    .subtitle {
      color: var(--ink-soft);
      font-size: var(--fs-base);
      max-width: 34rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionHeading {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
}
