export type OrderStatus = 'pending' | 'sent';

export const ORDER_STATUSES: readonly { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'ახალი შეკვეთა' },
  { value: 'sent', label: 'გაგზავნილი' },
];

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUSES.find((s) => s.value === status)?.label ?? status;
}

/** `POST /api/orders` request body. */
export interface OrderPayload {
  product_id: number;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
}

/** Raw order row (`BASE_SELECT` in backend/src/controllers/orders.controller.js). */
export interface OrderDto {
  id: number;
  /** Null once the product has been deleted from the catalogue. */
  product_id: number | null;
  product_name: string;
  product_price: string | number;
  product_image_url: string | null;
  /** Null once the product has been deleted. */
  product_is_sold: number | null;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  productId: number | null;
  /** Name and price as they were when the order was placed. */
  productName: string;
  productPrice: number;
  productImageUrl: string | null;
  productIsSold: boolean;
  customerName: string;
  /** International format, e.g. `+995599123456`. */
  customerPhone: string;
  customerAddress: string;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

/** Tells the administrator what a status change did to the product. */
export function statusChangeText(order: Order): string {
  if (!order.productIsSold) return 'შეკვეთის სტატუსი განახლდა.';
  return order.status === 'sent'
    ? 'შეკვეთა გაგზავნილია. პროდუქტი გაყიდულად მოინიშნა და საიტზე აღარ ჩანს.'
    : 'სტატუსი განახლდა. პროდუქტი ისევ გაყიდულად ითვლება — გაყიდვაში მისი დაბრუნება პროდუქტების გვერდიდან შეგიძლიათ.';
}
