import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Product } from '../../../core/models/product.model';
import { GelPipe } from '../../pipes/price.pipe';

/** What the product costs now and, during a sale, the regular price crossed out. */
@Component({
  selector: 'app-product-price',
  imports: [GelPipe],
  template: `
    @let p = product();
    @if (p.discountPercent === null) {
      {{ p.finalPrice | gel }}
    } @else {
      <span class="now"
        ><span class="visually-hidden">ახალი ფასი: </span>{{ p.finalPrice | gel }}</span
      >
      <s class="old"><span class="visually-hidden">ძველი ფასი: </span>{{ p.price | gel }}</s>
    }
  `,
  styles: `
    .now {
      margin-right: 0.45em;
      color: var(--rose-deep);
      white-space: nowrap;
    }
    .old {
      font-size: 0.875em;
      font-weight: 400;
      color: var(--ink-muted);
      text-decoration-thickness: 1px;
      white-space: nowrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPrice {
  readonly product = input.required<Product>();
}
