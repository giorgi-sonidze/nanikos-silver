import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { LookupsResponse } from '../../core/models/lookup.model';
import { Product } from '../../core/models/product.model';
import { LookupsService } from '../../core/services/lookups.service';
import { ProductsService } from '../../core/services/products.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';

type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'name';
type FilterKey = 'metal' | 'purity' | 'gender';

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'უახლესი' },
  { value: 'price-asc', label: 'ფასი: ზრდადობით' },
  { value: 'price-desc', label: 'ფასი: კლებადობით' },
  { value: 'name', label: 'სახელი: ა–ჰ' },
];

const toId = (v: string | null): number | null => {
  const n = Number(v);
  return v && Number.isInteger(n) && n > 0 ? n : null;
};

@Component({
  selector: 'app-catalog-page',
  imports: [ProductCard, ProductSkeleton, EmptyState, Icon],
  templateUrl: './catalog.html',
  styleUrl: './catalog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'filtersOpen.set(false)' },
})
export class CatalogPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsApi = inject(ProductsService);
  private readonly lookupsApi = inject(LookupsService);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  // ---- URL state ----
  protected readonly categoryId = computed(() => toId(this.params().get('category')));
  protected readonly metalId = computed(() => toId(this.params().get('metal')));
  protected readonly purityId = computed(() => toId(this.params().get('purity')));
  protected readonly genderId = computed(() => toId(this.params().get('gender')));
  protected readonly sort = computed<SortKey>(() => {
    const s = this.params().get('sort') as SortKey | null;
    return SORT_OPTIONS.some((o) => o.value === s) ? s! : 'newest';
  });
  protected readonly query = computed(() => (this.params().get('q') ?? '').trim());

  // ---- Data ----
  protected readonly lookups = signal<LookupsResponse | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly visible = signal(PAGE_SIZE);
  protected readonly filtersOpen = signal(false);
  protected readonly searchDraft = signal(this.route.snapshot.queryParamMap.get('q') ?? '');

  private request?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  protected readonly categories = computed(() => this.lookups()?.jewelry_types ?? []);
  protected readonly filterGroups = computed(() => {
    const l = this.lookups();
    if (!l) return [];
    const groups: { key: FilterKey; label: string; items: { id: number; name: string }[] }[] = [
      { key: 'metal', label: 'მეტალი', items: l.metal_types },
      { key: 'purity', label: 'სინჯი', items: l.purity_types },
      { key: 'gender', label: 'ვისთვის', items: l.gender_types },
    ];
    return groups.filter((g) => g.items.length > 0);
  });

  protected readonly activeCategory = computed(
    () => this.categories().find((c) => c.id === this.categoryId()) ?? null,
  );

  protected readonly activeChips = computed(() => {
    const l = this.lookups();
    if (!l) return [];
    const chips: { key: FilterKey; label: string }[] = [];
    const add = (key: FilterKey, id: number | null, list: { id: number; name: string }[]) => {
      const item = id ? list.find((i) => i.id === id) : null;
      if (item) chips.push({ key, label: item.name });
    };
    add('metal', this.metalId(), l.metal_types);
    add('purity', this.purityId(), l.purity_types);
    add('gender', this.genderId(), l.gender_types);
    return chips;
  });

  /** Search + sort run client-side: the API offers neither. */
  protected readonly results = computed(() => {
    const q = this.query().toLowerCase();
    const list = q
      ? this.products().filter((p) =>
          [p.name, p.description, p.categoryName, p.metalTypeName]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q)),
        )
      : [...this.products()];

    switch (this.sort()) {
      case 'price-asc':
        return list.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return list.sort((a, b) => b.price - a.price);
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name, 'ka'));
      default:
        return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);
    }
  });

  protected readonly page = computed(() => this.results().slice(0, this.visible()));
  protected readonly hasMore = computed(() => this.results().length > this.visible());

  constructor() {
    this.lookupsApi.all().subscribe({
      next: (l) => this.lookups.set(l),
      error: () => this.lookups.set(null),
    });

    // Re-query the API whenever a server-side filter changes.
    effect(() => {
      const filters = {
        jeweleryTypeId: this.categoryId(),
        metalTypeId: this.metalId(),
        purityId: this.purityId(),
        genderId: this.genderId(),
      };
      untracked(() => this.fetch(filters));
    });

    // Reset paging when the result set changes shape.
    effect(() => {
      this.query();
      this.sort();
      this.categoryId();
      untracked(() => this.visible.set(PAGE_SIZE));
    });

    // `?focus=search` (header search icon) focuses the search field.
    effect(() => {
      const input = this.searchInput();
      if (input && this.params().get('focus') === 'search') {
        untracked(() => {
          input.nativeElement.focus();
          this.updateParams({ focus: null });
        });
      }
    });
  }

  protected retry(): void {
    this.fetch({
      jeweleryTypeId: this.categoryId(),
      metalTypeId: this.metalId(),
      purityId: this.purityId(),
      genderId: this.genderId(),
    });
  }

  protected setCategory(id: number | null): void {
    this.updateParams({ category: id });
  }

  protected setFilter(key: FilterKey, id: number | null): void {
    this.updateParams({ [key]: id });
  }

  protected filterValue(key: FilterKey): number | null {
    return key === 'metal' ? this.metalId() : key === 'purity' ? this.purityId() : this.genderId();
  }

  protected setSort(value: string): void {
    this.updateParams({ sort: value === 'newest' ? null : value });
  }

  protected onSearch(value: string): void {
    this.searchDraft.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.updateParams({ q: value.trim() || null }), 300);
  }

  protected clearSearch(): void {
    this.searchDraft.set('');
    clearTimeout(this.searchTimer);
    this.updateParams({ q: null });
  }

  protected clearAll(): void {
    this.searchDraft.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  protected loadMore(): void {
    this.visible.update((v) => v + PAGE_SIZE);
  }

  private fetch(filters: Parameters<ProductsService['list']>[0]): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set(false);
    this.request = this.productsApi.list(filters).subscribe({
      next: (rows) => {
        this.products.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.products.set([]);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  private updateParams(params: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
