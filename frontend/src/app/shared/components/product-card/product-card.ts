import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IMAGES } from '../../../core/config/site-content';
import { Product } from '../../../core/models/product.model';
import { GelPipe } from '../../pipes/price.pipe';
import { WishlistButton } from '../wishlist-button/wishlist-button';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, GelPipe, WishlistButton],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** Use eager loading for above-the-fold cards. */
  readonly priority = input(false);

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly loaded = signal(false);
  protected readonly failed = signal(false);
}
