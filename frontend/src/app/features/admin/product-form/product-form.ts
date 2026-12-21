import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { LookupsResponse } from '../../../core/models/lookup.model';
import { Product, ProductPayload } from '../../../core/models/product.model';
import { LookupsService } from '../../../core/services/lookups.service';
import { ProductsService } from '../../../core/services/products.service';
import { ToastService } from '../../../core/services/toast.service';
import { errorMessage } from '../../../core/utils/http-error';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Icon } from '../../../shared/components/icon/icon';

/** Mirrors backend/src/middleware/upload.js */
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Mirrors backend/src/controllers/products.controller.js */
const MAX_STOCK = 999999;

/** New products need at least one piece; an existing one may be set to zero (sold out). */
function stockValidators(min: number) {
  return [
    Validators.required,
    Validators.min(min),
    Validators.max(MAX_STOCK),
    Validators.pattern(/^\d+$/),
  ];
}

@Component({
  selector: 'app-product-form-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, EmptyState],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormPage {
  private readonly api = inject(ProductsService);
  private readonly lookupsApi = inject(LookupsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Route param — present only on `products/:id/edit`. */
  readonly id = input<string>();

  protected readonly maxStock = MAX_STOCK;
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly lookups = signal<LookupsResponse | null>(null);
  protected readonly lookupsError = signal(false);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly existing = signal<Product | null>(null);

  protected readonly file = signal<File | null>(null);
  protected readonly preview = signal<string | null>(null);
  protected readonly fileError = signal<string | null>(null);
  protected readonly dragging = signal(false);

  protected readonly currentImage = computed(() => this.preview() ?? this.existing()?.imageUrl ?? null);

  protected readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    jewelery_type_id: [null as number | null, [Validators.required]],
    price: [null as number | null, [Validators.required, Validators.min(0), Validators.max(99999999)]],
    stock_quantity: [null as number | null, stockValidators(1)],
    description: [''],
    metal_type_id: [null as number | null],
    purity_id: [null as number | null],
    gender_id: [null as number | null],
    is_featured: [false],
  });

  constructor() {
    this.lookupsApi.all().subscribe({
      next: (l) => this.lookups.set(l),
      error: () => this.lookupsError.set(true),
    });

    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.loadProduct(Number(id)) : this.existing.set(null)));
    });

    inject(DestroyRef).onDestroy(() => this.revokePreview());
  }

  protected loadProduct(id: number): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.api.adminGet(id).subscribe({
      next: (p) => {
        this.existing.set(p);
        this.form.controls.stock_quantity.setValidators(stockValidators(0));
        this.form.reset({
          name: p.name,
          jewelery_type_id: p.categoryId,
          price: p.price,
          stock_quantity: p.stockQuantity,
          description: p.description ?? '',
          metal_type_id: p.metalTypeId,
          purity_id: p.purityId,
          gender_id: p.genderId,
          is_featured: p.isFeatured,
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(
          err instanceof HttpErrorResponse && err.status === 404
            ? 'პროდუქტი ვერ მოიძებნა.'
            : errorMessage(err),
        );
      },
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  // ---------- Image ----------
  protected onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.pickFile(input.files?.[0] ?? null);
    input.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.pickFile(event.dataTransfer?.files?.[0] ?? null);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected clearFile(): void {
    this.revokePreview();
    this.file.set(null);
    this.preview.set(null);
    this.fileError.set(null);
  }

  private pickFile(file: File | null): void {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      this.fileError.set('დაშვებულია მხოლოდ JPG, PNG და WEBP ფორმატის ფოტოები.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      this.fileError.set('ფოტოს ზომა არ უნდა აღემატებოდეს 5 MB-ს.');
      return;
    }
    this.revokePreview();
    this.fileError.set(null);
    this.file.set(file);
    this.preview.set(URL.createObjectURL(file));
  }

  private revokePreview(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
  }

  // ---------- Submit ----------
  protected submit(): void {
    this.serverError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('გთხოვთ, შეამოწმოთ მონიშნული ველები.', 'product-form');
      return;
    }

    const v = this.form.getRawValue();
    const payload: ProductPayload = {
      name: (v.name ?? '').trim(),
      jewelery_type_id: Number(v.jewelery_type_id),
      price: Number(v.price),
      description: v.description?.trim() || null,
      metal_type_id: v.metal_type_id ? Number(v.metal_type_id) : null,
      purity_id: v.purity_id ? Number(v.purity_id) : null,
      gender_id: v.gender_id ? Number(v.gender_id) : null,
      is_featured: !!v.is_featured,
      stock_quantity: Number(v.stock_quantity),
    };

    const existing = this.existing();
    const changes: Partial<ProductPayload> = { ...payload };
    // An untouched quantity is not sent: an order may have reduced it since the form was opened.
    if (payload.stock_quantity === existing?.stockQuantity) delete changes.stock_quantity;

    const request$ = existing
      ? this.api.update(existing.id, changes, this.file())
      : this.api.create(payload, this.file());

    this.saving.set(true);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(existing ? 'ცვლილებები შენახულია.' : `„${saved.name}“ დაემატა.`);
        void this.router.navigate(['/admin/products']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.serverError.set(errorMessage(err, 'შენახვა ვერ მოხერხდა.'));
      },
    });
  }
}
