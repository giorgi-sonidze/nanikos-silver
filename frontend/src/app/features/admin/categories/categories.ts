import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

import { Category } from '../../../core/models/lookup.model';
import { Product } from '../../../core/models/product.model';
import { CategoriesService } from '../../../core/services/categories.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ProductsService } from '../../../core/services/products.service';
import { ToastService } from '../../../core/services/toast.service';
import { errorMessage } from '../../../core/utils/http-error';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Icon } from '../../../shared/components/icon/icon';

const nameValidators = [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)];

@Component({
  selector: 'app-categories-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, EmptyState],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage {
  private readonly api = inject(CategoriesService);
  private readonly productsApi = inject(ProductsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly categories = signal<Category[]>([]);
  private readonly products = signal<Product[]>([]);

  protected readonly creating = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly busyId = signal<number | null>(null);

  protected readonly newName = new FormControl('', { nonNullable: true, validators: nameValidators });
  protected readonly editName = new FormControl('', { nonNullable: true, validators: nameValidators });

  protected readonly counts = computed(() => {
    const map = new Map<number, number>();
    for (const p of this.products()) map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    return map;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      categories: this.api.list(),
      // Product counts are informational only — don't fail the page without them.
      products: this.productsApi.adminList().pipe(catchError(() => of([] as Product[]))),
    }).subscribe({
      next: ({ categories, products }) => {
        this.categories.set(categories);
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected create(): void {
    if (this.newName.invalid) {
      this.newName.markAsTouched();
      return;
    }
    this.creating.set(true);
    this.api.create(this.newName.value.trim()).subscribe({
      next: (created) => {
        this.categories.update((list) => [...list, created]);
        this.newName.reset();
        this.creating.set(false);
        this.toast.success(`კატეგორია „${created.name}“ დაემატა.`);
      },
      error: (err: unknown) => {
        this.creating.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  protected startEdit(c: Category): void {
    this.editingId.set(c.id);
    this.editName.reset(c.name);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(c: Category): void {
    if (this.editName.invalid) {
      this.editName.markAsTouched();
      return;
    }
    const name = this.editName.value.trim();
    if (name === c.name) {
      this.editingId.set(null);
      return;
    }
    this.busyId.set(c.id);
    this.api.update(c.id, name).subscribe({
      next: (updated) => {
        this.categories.update((list) => list.map((x) => (x.id === c.id ? { ...x, name: updated.name } : x)));
        this.busyId.set(null);
        this.editingId.set(null);
        this.toast.success('კატეგორია განახლდა.');
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }

  protected async remove(c: Category): Promise<void> {
    const count = this.counts().get(c.id) ?? 0;
    if (count > 0) {
      this.toast.error(
        `„${c.name}“-ს ${count} პროდუქტი აქვს მიბმული. წაშლამდე გადაიტანეთ ან წაშალეთ ეს პროდუქტები.`,
      );
      return;
    }
    const ok = await this.confirm.ask({
      title: 'კატეგორიის წაშლა',
      message: `ნამდვილად გსურთ „${c.name}“-ის წაშლა?`,
      confirmText: 'წაშლა',
      danger: true,
    });
    if (!ok) return;

    this.busyId.set(c.id);
    this.api.delete(c.id).subscribe({
      next: (res) => {
        this.categories.update((list) => list.filter((x) => x.id !== c.id));
        this.busyId.set(null);
        this.toast.success(res.message || 'კატეგორია წაიშალა.');
      },
      error: (err: unknown) => {
        // 409 → products still reference this category (backend message is shown).
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }
}
