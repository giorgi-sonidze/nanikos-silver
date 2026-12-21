import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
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
import { PriceRange, PriceSelection } from './price-range/price-range';

type SortKey = 'recommended' | 'newest' | 'price-asc' | 'price-desc';
type FilterKey = 'category' | 'gender' | 'metal' | 'purity';

interface FilterGroup {
  key: FilterKey;
  label: string;
  items: LookupItem[];
}

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recommended', label: 'რეკომენდებული' },
  { value: 'newest', label: 'ჯერ ახალი' },
  { value: 'price-asc', label: 'ფასი: დაბლიდან მაღლა' },
  { value: 'price-desc', label: 'ფასი: მაღლიდან დაბლა' },
];

const toId = (v: string | null): number | null => {
  const n = Number(v);
  return v && Number.isInteger(n) && n > 0 ? n : null;
};

const byNewest = (a: Product, b: Product): number =>
  b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id;

/** Whole or decimal amounts of 0 and up; anything else means "no limit". */
const toPrice = (v: string | null): number | null => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? n : null;
};

@Component({
  selector: 'app-catalog-page',
  imports: [NgTemplateOutlet, ProductCard, ProductSkeleton, EmptyState, Icon, PriceRange],
  templateUrl: './catalog.html',
  styleUrl: './catalog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsApi = inject(ProductsService);
  private readonly lookupsApi = inject(LookupsService);
  private readonly body = inject(DOCUMENT).body;
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly tabs = viewChild.required<ElementRef<HTMLElement>>('tabs');
  private readonly filters = viewChild.required<ElementRef<HTMLDialogElement>>('filters');

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  // ---- URL state ----
  protected readonly selected = computed<Record<FilterKey, number | null>>(() => ({
    category: toId(this.params().get('category')),
    gender: toId(this.params().get('gender')),
    metal: toId(this.params().get('metal')),
    purity: toId(this.params().get('purity')),
  }));
  protected readonly price = computed<PriceSelection>(() => ({
    min: toPrice(this.params().get('min')),
    max: toPrice(this.params().get('max')),
  }));
  protected readonly sort = computed<SortKey>(() => {
    const s = this.params().get('sort') as SortKey | null;
    return SORT_OPTIONS.some((o) => o.value === s) ? s! : 'recommended';
  });
  protected readonly query = computed(() => (this.params().get('q') ?? '').trim());

  // ---- Data ----
  protected readonly lookups = signal<LookupsResponse | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly visible = signal(PAGE_SIZE);
  protected readonly searchDraft = signal(this.route.snapshot.queryParamMap.get('q') ?? '');

  private searchTimer?: ReturnType<typeof setTimeout>;

  /** Only options that lead to at least one product are offered. */
  private readonly groups = computed<FilterGroup[]>(() => {
    const l = this.lookups();
    if (!l) return [];
    const used = (items: LookupItem[], key: (p: Product) => number | null): LookupItem[] => {
      const ids = new Set(this.products().map(key));
      return items.filter((i) => ids.has(i.id));
    };
    return [
      { key: 'category', label: 'კატეგორია', items: used(l.jewelry_types, (p) => p.categoryId) },
      { key: 'gender', label: 'ვისთვის', items: used(l.gender_types, (p) => p.genderId) },
      { key: 'metal', label: 'მეტალი', items: used(l.metal_types, (p) => p.metalTypeId) },
      { key: 'purity', label: 'სინჯი', items: used(l.purity_types, (p) => p.purityId) },
    ];
  });
  protected readonly categoryGroup = computed(() => this.groups().find((g) => g.key === 'category'));
  /** The rest of the filter panel; a group with a single option would change nothing. */
  protected readonly otherGroups = computed(() =>
    this.groups().filter((g) => g.key !== 'category' && g.items.length > 1),
  );
  protected readonly priceBounds = computed(() => {
    const prices = this.products().map((p) => p.price);
    return prices.length
      ? { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
      : null;
  });

  protected readonly chips = computed(() => {
    const chips: { key: FilterKey | 'price'; label: string }[] = [];
    for (const group of this.groups()) {
      const item = group.items.find((i) => i.id === this.selected()[group.key]);
      if (item) chips.push({ key: group.key, label: `${group.label}: ${item.name}` });
    }
    const { min, max } = this.price();
    if (min !== null && max !== null) chips.push({ key: 'price', label: `ფასი: ${min}–${max} ₾` });
    else if (min !== null) chips.push({ key: 'price', label: `ფასი: ${min} ₾-დან` });
    else if (max !== null) chips.push({ key: 'price', label: `ფასი: ${max} ₾-მდე` });
    return chips;
  });

  /** The whole catalogue is loaded once; filters, search and sorting run on it here. */
  protected readonly results = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    const { category, metal, purity, gender } = this.selected();
    const { min, max } = this.price();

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
      case 'newest':
        return list.sort(byNewest);
      default:
        // Recommended: what the shop marked as featured, then the newest.
        return list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || byNewest(a, b));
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

    // On narrow screens the category row scrolls: keep the active one in sight.
    afterRenderEffect(() => {
      this.selected();
      this.groups();
      const row = this.tabs().nativeElement;
      const active = row.querySelector<HTMLElement>('.is-active');
      if (active) row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    });

    inject(DestroyRef).onDestroy(() => this.unlockScroll());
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

  protected filterValue(group: FilterGroup): number | null {
    return this.selected()[group.key];
  }

  protected setFilter(key: FilterKey, id: number | null): void {
    this.updateParams({ [key]: id });
  }

  protected setPrice({ min, max }: PriceSelection): void {
    this.updateParams({ min, max });
  }

  protected removeChip(key: FilterKey | 'price'): void {
    if (key === 'price') this.setPrice({ min: null, max: null });
    else this.setFilter(key, null);
  }

  protected clearFilters(): void {
    this.updateParams({
      category: null,
      gender: null,
      metal: null,
      purity: null,
      min: null,
      max: null,
    });
  }

  protected openFilters(): void {
    this.filters().nativeElement.showModal();
    this.body.style.overflow = 'hidden';
  }

  /** Closing the native dialog also returns focus to the filter button. */
  protected closeFilters(): void {
    this.filters().nativeElement.close();
  }

  /** The content fills the dialog, so only backdrop clicks target the dialog itself. */
  protected onDialogClick(event: Event): void {
    if (event.target === event.currentTarget) this.closeFilters();
  }

  protected unlockScroll(): void {
    this.body.style.overflow = '';
  }

  protected setSort(value: string): void {
    this.updateParams({ sort: value === 'recommended' ? null : value });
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

  /** Search included, so that it always leads out of an empty result. */
  protected clearAll(): void {
    this.searchDraft.set('');
    clearTimeout(this.searchTimer);
    void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  protected loadMore(): void {
    this.visible.update((v) => v + PAGE_SIZE);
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
