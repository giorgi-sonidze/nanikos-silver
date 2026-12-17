import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CONTACT, IMAGES, SOCIAL_LINKS, categoryImage } from '../../core/config/site-content';
import { LookupItem } from '../../core/models/lookup.model';
import { Product } from '../../core/models/product.model';
import { LookupsService } from '../../core/services/lookups.service';
import { ProductsService } from '../../core/services/products.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';
import { SectionHeading } from '../../shared/components/section-heading/section-heading';

interface CategoryTile {
  id: number;
  name: string;
  image: string;
  count: number;
}

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, ProductCard, ProductSkeleton, SectionHeading, EmptyState, Icon],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly productsApi = inject(ProductsService);
  private readonly lookupsApi = inject(LookupsService);

  protected readonly images = IMAGES;
  protected readonly contact = CONTACT;
  protected readonly instagram = SOCIAL_LINKS.find((s) => s.id === 'instagram') ?? null;
  protected readonly skeletons = [1, 2, 3, 4];

  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  private readonly products = signal<Product[]>([]);
  private readonly categories = signal<LookupItem[]>([]);

  /**
   * Products flagged `is_featured` (falls back to the newest pieces), trimmed
   * to full rows of four so the desktop grid never ends with an orphan card.
   */
  protected readonly featured = computed(() => {
    const all = this.products();
    const flagged = all.filter((p) => p.isFeatured);
    const pool = (flagged.length ? flagged : all).slice(0, 8);
    return pool.length > 4 ? pool.slice(0, Math.floor(pool.length / 4) * 4) : pool;
  });

  /** Backend already orders by `created_at DESC`. */
  protected readonly newest = computed(() => this.products().slice(0, 8));

  protected readonly categoryTiles = computed<CategoryTile[]>(() => {
    const counts = new Map<number, number>();
    for (const p of this.products()) counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    return this.categories().map((c, i) => ({
      id: c.id,
      name: c.name,
      image: categoryImage(c.name, i),
      count: counts.get(c.id) ?? 0,
    }));
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    forkJoin({ products: this.productsApi.list(), lookups: this.lookupsApi.all() }).subscribe({
      next: ({ products, lookups }) => {
        this.products.set(products);
        this.categories.set(lookups.jewelry_types);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
