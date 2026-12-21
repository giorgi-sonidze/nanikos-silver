import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { IMAGES } from '../../../core/config/site-content';
import { Category } from '../../../core/models/lookup.model';
import { Product } from '../../../core/models/product.model';
import { CategoriesService } from '../../../core/services/categories.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ProductsService } from '../../../core/services/products.service';
import { ToastService } from '../../../core/services/toast.service';
import { errorMessage } from '../../../core/utils/http-error';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Icon } from '../../../shared/components/icon/icon';
import { GelPipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-admin-products-page',
  imports: [RouterLink, Icon, GelPipe, DatePipe, EmptyState],
  templateUrl: './products.html',
  styleUrl: './products.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminProductsPage {
  private readonly api = inject(ProductsService);
  private readonly categoriesApi = inject(CategoriesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly busyId = signal<number | null>(null);

  protected readonly search = signal('');
  protected readonly categoryFilter = signal<number | null>(null);
  protected readonly availability = signal<'' | 'available' | 'sold'>('');
  protected readonly featuredOnly = signal(false);

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.categoryFilter();
    const availability = this.availability();
    return this.products().filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (cat === null || p.categoryId === cat) &&
        (!availability || p.isSold === (availability === 'sold')) &&
        (!this.featuredOnly() || p.isFeatured),
    );
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ products: this.api.adminList(), categories: this.categoriesApi.list() }).subscribe({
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

  protected setCategory(value: string): void {
    this.categoryFilter.set(value ? Number(value) : null);
  }

  protected toggleFeatured(p: Product): void {
    this.busyId.set(p.id);
    this.api.setFeatured(p.id, !p.isFeatured).subscribe({
      next: (updated) => {
        this.products.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
        this.busyId.set(null);
        this.toast.success(updated.isFeatured ? 'დაემატა რჩეულებში.' : 'მოიხსნა რჩეულებიდან.');
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }

  protected async toggleSold(p: Product): Promise<void> {
    const ok = await this.confirm.ask(
      p.isSold
        ? {
            title: 'გაყიდვაში დაბრუნება',
            message: `„${p.name}“ ისევ გამოჩნდება საიტზე და მისი შეკვეთა შესაძლებელი გახდება.`,
            confirmText: 'დაბრუნება',
          }
        : {
            title: 'გაყიდულად მონიშვნა',
            message: `„${p.name}“ საიტზე აღარ გამოჩნდება და მას ვეღარ შეუკვეთავენ.`,
            confirmText: 'მონიშვნა',
          },
    );
    if (!ok) return;

    this.busyId.set(p.id);
    this.api.setSold(p.id, !p.isSold).subscribe({
      next: (updated) => {
        this.products.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
        this.busyId.set(null);
        this.toast.success(
          updated.isSold ? 'პროდუქტი გაყიდულად მოინიშნა.' : 'პროდუქტი გაყიდვაში დაბრუნდა.',
        );
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }

  protected async remove(p: Product): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'პროდუქტის წაშლა',
      message: `ნამდვილად გსურთ „${p.name}“-ის წაშლა? ეს მოქმედება შეუქცევადია და ფოტოც წაიშლება.`,
      confirmText: 'წაშლა',
      danger: true,
    });
    if (!ok) return;

    this.busyId.set(p.id);
    this.api.delete(p.id).subscribe({
      next: (res) => {
        this.products.update((list) => list.filter((x) => x.id !== p.id));
        this.busyId.set(null);
        this.toast.success(res.message || 'პროდუქტი წაიშალა.');
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }
}
