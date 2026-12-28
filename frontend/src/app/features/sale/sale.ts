import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { IMAGES } from '../../core/config/site-content';
import { Product } from '../../core/models/product.model';
import { ProductsService } from '../../core/services/products.service';
import { CategoryTabs } from '../../shared/components/category-tabs/category-tabs';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';
import { SortSelect } from '../../shared/components/sort-select/sort-select';

type SortKey = 'discount' | 'price-asc' | 'price-desc';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'discount', label: 'ყველაზე დიდი ფასდაკლება' },
  { value: 'price-asc', label: 'ფასი: დაბლიდან მაღლა' },
  { value: 'price-desc', label: 'ფასი: მაღლიდან დაბლა' },
];

@Component({
  selector: 'app-sale-page',
  imports: [RouterLink, CategoryTabs, EmptyState, ProductCard, ProductSkeleton, SortSelect],
  templateUrl: './sale.html',
  styleUrl: './sale.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ProductsService);

  protected readonly image = IMAGES.sale;
  /** The hero photo fades in once it has arrived (or failed), never half-loaded. */
  protected readonly heroReady = signal(false);
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  // ---- URL state ----
  protected readonly category = computed(() => Number(this.params().get('category')) || null);
  protected readonly sort = computed<SortKey>(() => {
    const s = this.params().get('sort');
    return SORT_OPTIONS.find((o) => o.value === s)?.value ?? 'discount';
  });

  // ---- Data ----
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  /** Only categories that have something on sale. */
  protected readonly categories = computed(() => {
    const names = new Map(this.products().map((p) => [p.categoryId, p.categoryName ?? '']));
    return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.id - b.id);
  });

  protected readonly results = computed(() => {
    const category = this.category();
    const list = this.products().filter((p) => !category || p.categoryId === category);
    switch (this.sort()) {
      case 'price-asc':
        return list.sort((a, b) => a.finalPrice - b.finalPrice);
      case 'price-desc':
        return list.sort((a, b) => b.finalPrice - a.finalPrice);
      default:
        return list.sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));
    }
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.api.list({ onSaleOnly: true }).subscribe({
      next: (rows) => {
        this.products.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  protected setCategory(category: number | null): void {
    this.updateParams({ category });
  }

  protected setSort(value: string): void {
    this.updateParams({ sort: value === 'discount' ? null : value });
  }

  private updateParams(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
