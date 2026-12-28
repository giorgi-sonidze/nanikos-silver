import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IMAGES } from '../../../core/config/site-content';
import { Product } from '../../../core/models/product.model';
import { ProductPrice } from '../product-price/product-price';
import { WishlistButton } from '../wishlist-button/wishlist-button';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, ProductPrice, WishlistButton],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(pointerenter)': 'onPointerEnter($event)' },
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** Use eager loading for above-the-fold cards. */
  readonly priority = input(false);

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly loaded = signal(false);
  protected readonly failed = signal(false);
  /** The second photo is only requested once a mouse has been over the card. */
  protected readonly hovered = signal(false);
  protected readonly secondReady = signal(false);

  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.hovered.set(true);
  }
}
