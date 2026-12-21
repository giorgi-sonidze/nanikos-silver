import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Product } from '../../core/models/product.model';
import { ProductsService } from '../../core/services/products.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';

@Component({
  selector: 'app-wishlist-page',
  imports: [RouterLink, EmptyState, ProductCard, ProductSkeleton],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistPage {
  private readonly api = inject(ProductsService);
  private readonly wishlist = inject(WishlistService);

  private readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  /** Saved products that sold out or were deleted since the last visit. */
  protected readonly gone = signal(0);

  protected readonly skeletons = computed(() => this.wishlist.ids().slice(0, 4));
  protected readonly items = computed(() => {
    const byId = new Map(this.products().map((p) => [p.id, p]));
    return this.wishlist.ids().flatMap((id) => byId.get(id) ?? []);
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.api.list().subscribe({
      next: (products) => {
        const available = new Set(products.map((p) => p.id));
        const missing = this.wishlist.ids().filter((id) => !available.has(id));
        if (missing.length) this.wishlist.removeAll(missing);
        this.gone.set(missing.length);
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
