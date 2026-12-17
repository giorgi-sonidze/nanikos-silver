import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-product-skeleton',
  template: `
    <div class="media skeleton"></div>
    <div class="line skeleton short"></div>
    <div class="line skeleton"></div>
    <div class="line skeleton price"></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .media {
      aspect-ratio: 4 / 5;
      margin-bottom: 4px;
    }
    .line {
      height: 12px;
      width: 80%;
    }
    .short {
      width: 40%;
      height: 9px;
    }
    .price {
      width: 30%;
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductSkeleton {}
