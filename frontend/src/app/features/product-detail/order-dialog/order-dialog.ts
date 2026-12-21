import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { IMAGES } from '../../../core/config/site-content';
import { Product } from '../../../core/models/product.model';
import { OrdersService } from '../../../core/services/orders.service';
import { ToastService } from '../../../core/services/toast.service';
import { errorMessage } from '../../../core/utils/http-error';
import { normalizePhone } from '../../../core/utils/phone';
import { Icon } from '../../../shared/components/icon/icon';
import { GelPipe } from '../../../shared/pipes/price.pipe';

type FieldName = 'name' | 'phone' | 'address';

const SUCCESS_TEXT =
  'თქვენი შეკვეთა წარმატებით გაიგზავნა! ჩვენი წარმომადგენელი მალე დაგიკავშირდებათ.';

function phoneValidator(control: AbstractControl<string>): ValidationErrors | null {
  return normalizePhone(control.value) ? null : { phone: true };
}

/** Requires at least `min` characters, ignoring surrounding spaces. */
function minText(min: number) {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    control.value.trim().length >= min ? null : { tooShort: true };
}

/** Order request form for one product. Rendered only while it is open. */
@Component({
  selector: 'app-order-dialog',
  imports: [ReactiveFormsModule, Icon, GelPipe],
  templateUrl: './order-dialog.html',
  styleUrl: './order-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDialog {
  private readonly api = inject(OrdersService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly product = input.required<Product>();
  readonly closed = output<void>();

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly submitting = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [minText(2), Validators.maxLength(150), Validators.pattern(/\p{L}/u)]],
    phone: ['', [phoneValidator]],
    address: ['', [minText(5), Validators.maxLength(500)]],
  });

  constructor() {
    const body = inject(DOCUMENT).body;
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      body.style.overflow = 'hidden';
    });
    inject(DestroyRef).onDestroy(() => (body.style.overflow = ''));
  }

  protected invalid(name: FieldName): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected blank(name: FieldName): boolean {
    return !this.form.controls[name].value.trim();
  }

  /** Closing the native dialog also returns focus to the button that opened it. */
  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected onCancel(event: Event): void {
    if (this.submitting()) event.preventDefault();
  }

  protected submit(): void {
    if (this.submitting()) return;
    this.serverError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.dialog().nativeElement.querySelector<HTMLElement>('.input.ng-invalid')?.focus();
      return;
    }

    this.submitting.set(true);
    const { name, phone, address } = this.form.getRawValue();
    this.api
      .create({
        product_id: this.product().id,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_address: address.trim(),
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.close();
          this.toast.success(SUCCESS_TEXT, 8000);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.serverError.set(errorMessage(err, 'შეკვეთის გაგზავნა ვერ მოხერხდა. სცადეთ თავიდან.'));
        },
      });
  }

  protected onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== this.fallback) img.src = this.fallback;
  }
}
