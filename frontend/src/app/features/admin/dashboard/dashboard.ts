import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { IMAGES } from '../../../core/config/site-content';
import { Category } from '../../../core/models/lookup.model';
import { Product } from '../../../core/models/product.model';
import { CategoriesService } from '../../../core/services/categories.service';
import { ProductsService } from '../../../core/services/products.service';
import { errorMessage } from '../../../core/utils/http-error';
import { Icon } from '../../../shared/components/icon/icon';
import { GelPipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, Icon, GelPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly productsApi = inject(ProductsService);
  private readonly categoriesApi = inject(CategoriesService);

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<Category[]>([]);

  protected readonly stats = computed(() => {
    const list = this.products();
    return [
      { label: 'პროდუქტები', value: list.length, link: '/admin/products' },
      { label: 'კატეგორიები', value: this.categories().length, link: '/admin/categories' },
      { label: 'რჩეული', value: list.filter((p) => p.isFeatured).length, link: '/admin/products' },
      { label: 'ფოტოს გარეშე', value: list.filter((p) => !p.imageUrl).length, link: '/admin/products' },
    ];
  });

  protected readonly recent = computed(() => this.products().slice(0, 5));

  /** Products per category, largest first (single-series bar list). */
  protected readonly distribution = computed(() => {
    const counts = new Map<number, number>();
    for (const p of this.products()) counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    const rows = this.categories()
      .map((c) => ({ id: c.id, name: c.name, count: counts.get(c.id) ?? 0 }))
      .sort((a, b) => b.count - a.count);
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, pct: (r.count / max) * 100 }));
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ products: this.productsApi.adminList(), categories: this.categoriesApi.list() }).subscribe({
      next: ({ products, categories }) => {
        this.products.set(products);
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
