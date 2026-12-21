import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IMAGES } from '../../../core/config/site-content';
import {
  ORDER_STATUSES,
  Order,
  OrderStatus,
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

/** Digits to look for in stored `+995…` numbers, or null when the query is not a number. */
function phoneQuery(query: string): string | null {
  if (!/^[\d\s+().-]+$/.test(query)) return null;
  return query.replace(/\D/g, '').replace(/^0+/, '') || null;
}

@Component({
  selector: 'app-admin-orders-page',
  imports: [RouterLink, Icon, GelPipe, DatePipe, EmptyState],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOrdersPage {
  private readonly api = inject(OrdersService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly fallback = IMAGES.fallbackProduct;
  protected readonly formatPhone = formatPhone;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly orders = signal<Order[]>([]);
  protected readonly busyId = signal<number | null>(null);

  protected readonly search = signal('');
  protected readonly statusFilter = signal<OrderStatus | ''>('');

  protected readonly statuses = computed(() =>
    ORDER_STATUSES.map((s) => ({
      ...s,
      count: this.orders().filter((o) => o.status === s.value).length,
    })),
  );

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const digits = phoneQuery(q);
    const status = this.statusFilter();
    return this.orders().filter(
      (o) =>
        (!q ||
          o.customerName.toLowerCase().includes(q) ||
          (digits !== null && o.customerPhone.includes(digits))) &&
        (!status || o.status === status),
    );
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected setStatus(order: Order, select: HTMLSelectElement): void {
    this.busyId.set(order.id);
    this.api.setStatus(order.id, select.value as OrderStatus).subscribe({
      next: (updated) => {
        // Other orders for the same product must show the stock that is left now.
        this.orders.update((list) =>
          list.map((o) => {
            if (o.id === updated.id) return updated;
            if (updated.productId === null || o.productId !== updated.productId) return o;
            return { ...o, productStockQuantity: updated.productStockQuantity };
          }),
        );
        this.busyId.set(null);
        this.toast.success(statusChangeText(updated), 6000);
      },
      error: (err: unknown) => {
        select.value = order.status;
        this.busyId.set(null);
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

    this.busyId.set(order.id);
    this.api.delete(order.id).subscribe({
      next: (res) => {
        this.orders.update((list) => list.filter((o) => o.id !== order.id));
        this.busyId.set(null);
        this.toast.success(res.message || 'შეკვეთა წაიშალა.');
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }
}
