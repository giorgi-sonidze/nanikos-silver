import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-product-skeleton',
  template: `
    <div class="media skeleton"></div>
    <div class="line skeleton"></div>
    <div class="line skeleton price"></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .media {
      aspect-ratio: 4 / 5;
      margin-bottom: var(--space-3);
    }
    /* Each bar plus its margins is one text line of the product card. */
    .line {
      --row: calc(1.35 * clamp(1rem, 0.94rem + 0.3vw, 1.15rem));
      height: 12px;
      width: 80%;
      margin-block: calc((var(--row) - 12px) / 2);
    }
    .price {
      --row: 1.65rem;
      width: 30%;
      margin-top: calc((var(--row) - 12px) / 2 + var(--space-1));
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductSkeleton {}
