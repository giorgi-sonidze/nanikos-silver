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

import { LookupItem, LookupsResponse } from '../../core/models/lookup.model';
import { Product } from '../../core/models/product.model';
import { LookupsService } from '../../core/services/lookups.service';
import { ProductsService } from '../../core/services/products.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { ProductSkeleton } from '../../shared/components/product-skeleton/product-skeleton';

type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'name';
type FilterKey = 'metal' | 'purity' | 'gender';
type PriceKey = 'min' | 'max';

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

/** Whole or decimal amounts of 0 and up; anything else means "no limit". */
const toPrice = (v: string | null): number | null => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? n : null;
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
  protected readonly minPrice = computed(() => toPrice(this.params().get('min')));
  protected readonly maxPrice = computed(() => toPrice(this.params().get('max')));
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

  private searchTimer?: ReturnType<typeof setTimeout>;
  private priceTimer?: ReturnType<typeof setTimeout>;
  /** Price edits not in the URL yet; both fields may change before the timer fires. */
  private priceDraft: Partial<Record<PriceKey, string | null>> = {};

  /** Only options that lead to at least one product are offered. */
  protected readonly categories = computed(() =>
    this.inUse(this.lookups()?.jewelry_types, (p) => p.categoryId),
  );
  protected readonly filterGroups = computed(() => {
    const l = this.lookups();
    if (!l) return [];
    const groups: { key: FilterKey; label: string; items: LookupItem[] }[] = [
      { key: 'gender', label: 'ვისთვის', items: this.inUse(l.gender_types, (p) => p.genderId) },
      { key: 'metal', label: 'მეტალი', items: this.inUse(l.metal_types, (p) => p.metalTypeId) },
      { key: 'purity', label: 'სინჯი', items: this.inUse(l.purity_types, (p) => p.purityId) },
    ];
    return groups.filter((g) => g.items.length > 1);
  });
  protected readonly priceBounds = computed(() => {
    const prices = this.products().map((p) => p.price);
    return prices.length
      ? { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
      : null;
  });

  protected readonly activeCategory = computed(
    () => this.categories().find((c) => c.id === this.categoryId()) ?? null,
  );

  protected readonly activeChips = computed(() => {
    const l = this.lookups();
    if (!l) return [];
    const chips: { key: FilterKey | 'price'; label: string }[] = [];
    const add = (key: FilterKey, id: number | null, list: { id: number; name: string }[]) => {
      const item = id ? list.find((i) => i.id === id) : null;
      if (item) chips.push({ key, label: item.name });
    };
    add('metal', this.metalId(), l.metal_types);
    add('purity', this.purityId(), l.purity_types);
    add('gender', this.genderId(), l.gender_types);
    const [min, max] = [this.minPrice(), this.maxPrice()];
    if (min !== null && max !== null) chips.push({ key: 'price', label: `${min}–${max} ₾` });
    else if (min !== null) chips.push({ key: 'price', label: `${min} ₾-დან` });
    else if (max !== null) chips.push({ key: 'price', label: `${max} ₾-მდე` });
    return chips;
  });

  /** The whole catalogue is loaded once; filters, search and sorting run on it here. */
  protected readonly results = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    const [category, metal, purity, gender] = [
      this.categoryId(),
      this.metalId(),
      this.purityId(),
      this.genderId(),
    ];
    const [min, max] = [this.minPrice(), this.maxPrice()];

    const list = this.products().filter((p) => {
      if (category && p.categoryId !== category) return false;
      if (metal && p.metalTypeId !== metal) return false;
      if (purity && p.purityId !== purity) return false;
      if (gender && p.genderId !== gender) return false;
      if (min !== null && p.price < min) return false;
      if (max !== null && p.price > max) return false;
      const text = [p.name, p.description, p.categoryName, p.metalTypeName, p.genderName]
        .join(' ')
        .toLowerCase();
      return words.every((w) => text.includes(w));
    });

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
    this.load();

    // Reset paging when the result set changes shape.
    effect(() => {
      this.results();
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

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    // The catalogue still works without the lookups; it just has no filter options.
    this.lookupsApi.all().subscribe({
      next: (l) => this.lookups.set(l),
      error: () => this.lookups.set(null),
    });
    this.productsApi.list().subscribe({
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

  protected setCategory(id: number | null): void {
    this.updateParams({ category: id });
  }

  protected setFilter(key: FilterKey, id: number | null): void {
    this.updateParams({ [key]: id });
  }

  protected onPrice(key: PriceKey, value: string): void {
    clearTimeout(this.priceTimer);
    this.priceDraft[key] = value || null;
    this.priceTimer = setTimeout(() => {
      this.updateParams(this.priceDraft);
      this.priceDraft = {};
    }, 400);
  }

  protected removeChip(key: FilterKey | 'price'): void {
    if (key === 'price') this.updateParams({ min: null, max: null });
    else this.setFilter(key, null);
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

  private inUse(
    items: LookupItem[] | undefined,
    key: (p: Product) => number | null,
  ): LookupItem[] {
    const used = new Set(this.products().map(key));
    return (items ?? []).filter((i) => used.has(i.id));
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
