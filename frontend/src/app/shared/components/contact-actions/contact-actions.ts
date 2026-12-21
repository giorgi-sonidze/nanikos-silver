import { ChangeDetectionStrategy, Component } from '@angular/core';

import { CONTACT, SOCIAL_LINKS } from '../../../core/config/site-content';
import { Icon } from '../icon/icon';

/** Compact "ask a question" links, configured in core/config/site-content.ts. */
@Component({
  selector: 'app-contact-actions',
  imports: [Icon],
  template: `
    <span>გაქვთ კითხვა?</span>
    @for (s of socials; track s.id) {
      <a [href]="s.url" target="_blank" rel="noopener">
        <app-icon [name]="s.id" [size]="18" />
        {{ s.label }}
      </a>
    }
    @if (contact.phoneHref) {
      <a [href]="contact.phoneHref">
        <app-icon name="phone" [size]="18" />
        დარეკვა
      </a>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      column-gap: var(--space-5);
      font-size: var(--fs-sm);
    }
    span {
      color: var(--ink-soft);
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      min-height: 44px;
      font-weight: 500;
    }
    a:hover {
      color: var(--rose-accent);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactActions {
  protected readonly contact = CONTACT;
  protected readonly socials = SOCIAL_LINKS;
}
