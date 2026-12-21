import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { CONTACT, PRIMARY_ORDER_CHANNEL, SOCIAL_LINKS } from '../../../core/config/site-content';
import { Icon } from '../icon/icon';

/**
 * "Contact the brand" buttons. There is no cart/checkout: customers reach the
 * brand through the channels configured in core/config/site-content.ts.
 */
@Component({
  selector: 'app-contact-actions',
  imports: [Icon],
  template: `
    @if (primary(); as main) {
      <a
        class="btn btn--block"
        [class.btn--outline]="outline()"
        [href]="main.url"
        target="_blank"
        rel="noopener"
      >
        <app-icon [name]="main.id" [size]="18" />
        {{ primaryLabel() }}
      </a>
    }
    <div class="secondary">
      @for (s of others(); track s.id) {
        <a class="btn btn--outline btn--block" [href]="s.url" target="_blank" rel="noopener">
          <app-icon [name]="s.id" [size]="18" />
          {{ s.label }}
        </a>
      }
      @if (contact.phoneHref) {
        <a class="btn btn--outline btn--block" [href]="contact.phoneHref">
          <app-icon name="phone" [size]="18" />
          დარეკვა
        </a>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .secondary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: var(--space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactActions {
  readonly primaryLabel = input('მოგვწერეთ შესაკვეთად');
  /** Tones the primary button down when the page has a more important action. */
  readonly outline = input(false);
  protected readonly contact = CONTACT;
  protected readonly primary = computed(
    () => SOCIAL_LINKS.find((s) => s.id === PRIMARY_ORDER_CHANNEL) ?? SOCIAL_LINKS[0] ?? null,
  );
  protected readonly others = computed(() => SOCIAL_LINKS.filter((s) => s !== this.primary()));
}
