import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Subscription, map } from 'rxjs';

import { IMAGES } from '../../core/config/site-content';
import { Product } from '../../core/models/product.model';
import { ProductsService } from '../../core/services/products.service';
import { ContactActions } from '../../shared/components/contact-actions/contact-actions';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductPrice } from '../../shared/components/product-price/product-price';
import { WishlistButton } from '../../shared/components/wishlist-button/wishlist-button';
import { OrderDialog } from './order-dialog/order-dialog';

@Component({
  selector: 'app-product-detail-page',
  imports: [
    RouterLink,
    ProductCard,
    ProductPrice,
    ContactActions,
    EmptyState,
    Icon,
    OrderDialog,
    WishlistButton,
  ],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailPage {
  private readonly api = inject(ProductsService);
  private readonly title = inject(Title);

  /** Route param `:id` (bound via withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly product = signal<Product | null>(null);
  protected readonly related = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly sold = signal(false);
  protected readonly error = signal(false);
  protected readonly activeImage = signal(0);
  protected readonly ordering = signal(false);
  protected readonly orderInView = signal(true);
  private readonly orderBlock = viewChild<ElementRef<HTMLElement>>('order');

  protected readonly gallery = computed(() => {
    const p = this.product();
    return p && p.images.length ? p.images : [this.fallback];
  });

  protected readonly specs = computed(() => {
    const p = this.product();
    if (!p) return [];
    return [
      { label: 'კატეგორია', value: p.categoryName },
      { label: 'მეტალი', value: p.metalTypeName },
      { label: 'სინჯი', value: p.purityName },
      { label: 'ვისთვის', value: p.genderName },
    ].filter((s): s is { label: string; value: string } => !!s.value);
  });

  private subs = new Subscription();

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.load(id));
    });

    effect((onCleanup) => {
      const block = this.orderBlock()?.nativeElement;
      if (!block) return;
      const observer = new IntersectionObserver(([entry]) =>
        this.orderInView.set(entry.isIntersecting),
      );
      observer.observe(block);
      onCleanup(() => observer.disconnect());
    });
  }

  protected load(id = Number(this.id())): void {
    this.subs.unsubscribe();
    this.subs = new Subscription();
    this.product.set(null);
    this.loading.set(true);
    this.error.set(false);
    this.notFound.set(false);
    this.sold.set(false);
    this.activeImage.set(0);
    this.ordering.set(false);
    this.related.set([]);

    if (!Number.isInteger(id) || id <= 0) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    this.subs.add(
      this.api.get(id).subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
          this.title.setTitle(`${product.name} — Naniko's Silver`);
          this.loadRelated(product);
        },
        error: (err: unknown) => {
          this.product.set(null);
          this.loading.set(false);
          const status = err instanceof HttpErrorResponse ? err.status : 0;
          if (status === 404) this.notFound.set(true);
          else if (status === 410) this.sold.set(true);
          else this.error.set(true);
        },
      }),
    );
  }

  private loadRelated(product: Product): void {
    this.subs.add(
      this.api
        .list({ jeweleryTypeId: product.categoryId })
        .pipe(map((rows) => rows.filter((p) => p.id !== product.id).slice(0, 4)))
        .subscribe({ next: (rows) => this.related.set(rows), error: () => this.related.set([]) }),
    );
  }

  protected onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== this.fallback) img.src = this.fallback;
  }
}
