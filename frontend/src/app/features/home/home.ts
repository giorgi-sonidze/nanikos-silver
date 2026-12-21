import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { IMAGES, SOCIAL_LINKS, categoryImage } from '../../core/config/site-content';
import { LookupItem } from '../../core/models/lookup.model';
import { Product } from '../../core/models/product.model';
import { LookupsService } from '../../core/services/lookups.service';
import { ProductsService } from '../../core/services/products.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon, IconName } from '../../shared/components/icon/icon';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';
import { Reveal } from '../../shared/directives/reveal';

interface CategoryTile {
  id: number;
  name: string;
  image: string;
}

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, ProductCard, ProductSkeleton, EmptyState, Icon, Reveal],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly productsApi = inject(ProductsService);
  private readonly lookupsApi = inject(LookupsService);

  protected readonly images = IMAGES;
  protected readonly instagram = SOCIAL_LINKS.find((s) => s.id === 'instagram') ?? null;
  protected readonly categorySkeletons = [1, 2, 3, 4, 5, 6];
  protected readonly productSkeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  /** Only claims the shop's data and order process actually back up. */
  protected readonly advantages: { icon: IconName; title: string; text: string }[] = [
    {
      icon: 'sparkle',
      title: '925 სინჯის ვერცხლი',
      text: 'მეტალი და სინჯი მითითებულია სამკაულის გვერდზე.',
    },
    {
      icon: 'bag',
      title: 'მარტივი შეკვეთა',
      text: 'შეავსე მოკლე ფორმა — რეგისტრაციისა და ონლაინ გადახდის გარეშე.',
    },
    {
      icon: 'phone',
      title: 'პერსონალური მომსახურება',
      text: 'დაგიკავშირდებით და ყველა დეტალს პირადად შევათანხმებთ.',
    },
  ];

  /** The hero photo fades in once it has arrived (or failed), never half-loaded. */
  protected readonly heroReady = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  private readonly products = signal<Product[]>([]);
  private readonly categories = signal<LookupItem[]>([]);

  /**
   * Products the admin flagged `is_featured`, topped up with the newest pieces and
   * trimmed to full rows of four so the desktop grid never ends with an orphan card.
   */
  protected readonly featured = computed(() => {
    const all = this.products();
    const pool = [...all.filter((p) => p.isFeatured), ...all.filter((p) => !p.isFeatured)].slice(0, 8);
    return pool.length > 4 ? pool.slice(0, Math.floor(pool.length / 4) * 4) : pool;
  });

  /**
   * Categories that have something for sale, each with one of its own product
   * photos; preferably not one that is repeated in the featured grid below.
   */
  protected readonly categoryTiles = computed<CategoryTile[]>(() => {
    const featured = new Set(this.featured().map((p) => p.id));
    return this.categories().flatMap((c, i) => {
      const own = this.products().filter((p) => p.categoryId === c.id);
      if (!own.length) return [];
      const photos = own.filter((p) => p.imageUrl);
      const cover = photos.find((p) => !featured.has(p.id)) ?? photos[0];
      return { id: c.id, name: c.name, image: cover?.imageUrl ?? categoryImage(c.name, i) };
    });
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
