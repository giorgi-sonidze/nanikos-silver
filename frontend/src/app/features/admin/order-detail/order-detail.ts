import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { IMAGES } from '../../../core/config/site-content';
import {
  ORDER_STATUSES,
  Order,
  OrderStatus,
  orderStatusLabel,
  statusChangeText,
} from '../../../core/models/order.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { OrdersService } from '../../../core/services/orders.service';
import { ToastService } from '../../../core/services/toast.service';
import { errorMessage } from '../../../core/utils/http-error';
import { formatPhone } from '../../../core/utils/phone';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Icon } from '../../../shared/components/icon/icon';
import { GelPipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-order-detail-page',
  imports: [RouterLink, Icon, GelPipe, DatePipe, EmptyState],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailPage {
  private readonly api = inject(OrdersService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Route param `:id` (bound via withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly statuses = ORDER_STATUSES;
  protected readonly statusLabel = orderStatusLabel;
  protected readonly formatPhone = formatPhone;
  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.error.set(null);
    this.api.get(Number(this.id())).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 404) this.notFound.set(true);
        else this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected setStatus(order: Order, status: OrderStatus): void {
    if (status === order.status) return;
    this.busy.set(true);
    this.api.setStatus(order.id, status).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.busy.set(false);
        this.toast.success(statusChangeText(updated), 6000);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  protected async remove(order: Order): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'შეკვეთის წაშლა',
      message: `ნამდვილად გსურთ შეკვეთა №${order.id}-ის (${order.customerName}) წაშლა? ეს მოქმედება შეუქცევადია.`,
      confirmText: 'წაშლა',
      danger: true,
    });
    if (!ok) return;

    this.busy.set(true);
    this.api.delete(order.id).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'შეკვეთა წაიშალა.');
        void this.router.navigate(['/admin/orders']);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }
}
