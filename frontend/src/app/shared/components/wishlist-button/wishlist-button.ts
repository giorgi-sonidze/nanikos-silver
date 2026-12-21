import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { Product } from '../../../core/models/product.model';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Icon } from '../icon/icon';

/** Heart toggle that saves a product to the wishlist. */
@Component({
  selector: 'app-wishlist-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      [class.is-saved]="saved()"
      [attr.aria-pressed]="saved()"
      [attr.aria-label]="'სურვილების სიაში შენახვა: ' + product().name"
      (click)="wishlist.toggle(product().id)"
    >
      <app-icon name="heart" [size]="20" />
    </button>
  `,
  styles: `
    :host {
      display: block;
    }
    button {
      position: relative;
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      min-width: 44px;
      min-height: 44px;
      color: var(--charcoal);
      transition: color 0.25s var(--ease);
    }
    app-icon {
      transition: transform 0.3s var(--ease);
    }
    .is-saved {
      color: var(--rose-accent);
      --icon-fill: currentColor;
    }
    /* Touch screens keep :hover after a tap, which would leave a removed heart pink. */
    @media (hover: hover) {
      button:hover {
        color: var(--rose-accent);
      }
    }
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
      button:hover app-icon {
        transform: scale(1.1);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      button:active app-icon {
        transform: scale(0.88);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistButton {
  protected readonly wishlist = inject(WishlistService);
  readonly product = input.required<Product>();
  protected readonly saved = computed(() => this.wishlist.has(this.product().id));
}
