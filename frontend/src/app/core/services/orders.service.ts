import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API, resolveMediaUrl } from '../config/api.config';
import { Order, OrderDto, OrderPayload, OrderStatus } from '../models/order.model';
import { MessageResponse } from '../models/product.model';

function toOrder(dto: OrderDto): Order {
  return {
    id: dto.id,
    productId: dto.product_id,
    productName: dto.product_name,
    productPrice: Number(dto.product_price) || 0,
    productImageUrl: resolveMediaUrl(dto.product_image_url),
    productStockQuantity: dto.product_stock_quantity,
    customerName: dto.customer_name,
    customerPhone: dto.customer_phone,
    customerAddress: dto.customer_address,
    status: dto.status,
    stockDeductedAt: dto.stock_deducted_at ? new Date(dto.stock_deducted_at) : null,
    createdAt: new Date(dto.created_at),
    updatedAt: new Date(dto.updated_at),
  };
}

/** `create` is public; every other call requires an admin session. */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);

  create(payload: OrderPayload): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(API.orders.list, payload);
  }

  /** Newest first. */
  list(): Observable<Order[]> {
    return this.http.get<OrderDto[]>(API.orders.list).pipe(map((rows) => rows.map(toOrder)));
  }

  get(id: number): Observable<Order> {
    return this.http.get<OrderDto>(API.orders.one(id)).pipe(map(toOrder));
  }

  setStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.http.put<OrderDto>(API.orders.status(id), { status }).pipe(map(toOrder));
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(API.orders.one(id));
  }
}
