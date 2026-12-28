/**
 * MOCK BACKEND — registered only when `environment.useMocks === true`.
 *
 * Emulates the Express API in memory (same URLs, status codes, Georgian
 * messages and response shapes) so the UI can be developed and demoed without
 * MySQL. Data resets on page reload. Any non-empty email/password logs in.
 */
import {
  HttpErrorResponse,
  HttpHeaders,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';

import { API_BASE_URL } from '../config/api.config';
import { LookupItem } from '../models/lookup.model';
import { ORDER_STATUSES, OrderDto, OrderPayload, OrderStatus } from '../models/order.model';
import { ProductDto } from '../models/product.model';
import { normalizePhone } from '../utils/phone';
import {
  MOCK_GENDER_TYPES,
  MOCK_JEWELRY_TYPES,
  MOCK_METAL_TYPES,
  MOCK_PURITY_TYPES,
  buildMockProducts,
} from './mock-data';

const LATENCY_MS = 350;

const db = {
  jewelryTypes: [...MOCK_JEWELRY_TYPES],
  products: buildMockProducts(),
  orders: [] as OrderDto[],
  nextTypeId: MOCK_JEWELRY_TYPES.length + 1,
  nextProductId: 100,
  nextOrderId: 1,
};

function ok<T>(body: T, status = 200): Observable<HttpResponse<T>> {
  return of(new HttpResponse({ status, body })).pipe(delay(LATENCY_MS));
}

function fail(url: string, status: number, message: string): Observable<never> {
  return throwError(
    () => new HttpErrorResponse({ url, status, error: { message }, headers: new HttpHeaders() }),
  ).pipe(delay(LATENCY_MS));
}

function fakeJwt(email: string): string {
  const enc = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  return `${enc({ alg: 'none', typ: 'JWT' })}.${enc({ id: 1, email, exp })}.mock`;
}

function isAuthorized(req: HttpRequest<unknown>): boolean {
  return !!req.headers.get('Authorization')?.startsWith('Bearer ');
}

function lookupName(list: LookupItem[], id: number | null): string | null {
  return id === null ? null : (list.find((i) => i.id === id)?.name ?? null);
}

function optionalInt(value: FormDataEntryValue | null): number | null {
  if (value === null || value === '' || value === 'null') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function hydrate(p: ProductDto): ProductDto {
  return {
    ...p,
    final_price: p.price, // the mock shop has no sales
    jewelery_type_name: lookupName(db.jewelryTypes, p.jewelery_type_id),
    metal_type_name: lookupName(MOCK_METAL_TYPES, p.metal_type_id),
    purity_name: lookupName(MOCK_PURITY_TYPES, p.purity_id),
    gender_name: lookupName(MOCK_GENDER_TYPES, p.gender_id),
  };
}

function setStock(productId: number, stock_quantity: number): void {
  db.products = db.products.map((p) => (p.id === productId ? { ...p, stock_quantity } : p));
  db.orders = db.orders.map((o) =>
    o.product_id === productId ? { ...o, product_stock_quantity: stock_quantity } : o,
  );
}

/** Whole numbers from `min` up; null when invalid. */
function parseStock(value: FormDataEntryValue | null, min: number): number | null {
  const n = /^\d{1,6}$/.test(String(value)) ? Number(value) : -1;
  return n >= min ? n : null;
}

function applyForm(target: ProductDto, form: FormData): ProductDto {
  const next = { ...target };
  const has = (k: string) => form.has(k);
  if (has('name')) next.name = String(form.get('name')).trim();
  if (has('jewelery_type_id')) next.jewelery_type_id = Number(form.get('jewelery_type_id'));
  if (has('price')) next.price = Number(form.get('price')).toFixed(2);
  if (has('description')) next.description = String(form.get('description')).trim() || null;
  if (has('metal_type_id')) next.metal_type_id = optionalInt(form.get('metal_type_id'));
  if (has('purity_id')) next.purity_id = optionalInt(form.get('purity_id'));
  if (has('gender_id')) next.gender_id = optionalInt(form.get('gender_id'));
  if (has('is_featured')) {
    const v = form.get('is_featured');
    next.is_featured = v === 'true' || v === '1' ? 1 : 0;
  }
  const file = form.get('image');
  if (file instanceof File) next.image_url = URL.createObjectURL(file);
  return hydrate(next);
}

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_BASE_URL)) return next(req);

  const path = req.url.slice(API_BASE_URL.length).split('?')[0];
  const method = req.method;
  const idMatch = /\/(\d+)$/.exec(path);
  const id = idMatch ? Number(idMatch[1]) : null;
  const isOrders = path.startsWith('/orders');
  const isNewOrder = path === '/orders' && method === 'POST';
  const isAdminProducts = path.startsWith('/products/admin');
  const needsAuth =
    (method !== 'GET' || isOrders || isAdminProducts) && path !== '/auth/login' && !isNewOrder;

  if (needsAuth && !isAuthorized(req)) {
    return fail(req.url, 401, 'ავტორიზაცია აუცილებელია');
  }

  // ---- Health & auth ----
  if (path === '/health') return ok({ status: 'ok', service: "Naniko's Silver API (mock)" });

  if (path === '/auth/login' && method === 'POST') {
    const body = req.body as { email?: string; password?: string } | null;
    if (!body?.email || !body.password) {
      return fail(req.url, 400, 'ელფოსტა და პაროლი სავალდებულოა');
    }
    const email = body.email.trim().toLowerCase();
    return ok({ token: fakeJwt(email), admin: { id: 1, email } });
  }

  // ---- Lookups / categories ----
  if (path === '/lookups/all' && method === 'GET') {
    return ok({
      jewelry_types: db.jewelryTypes,
      metal_types: MOCK_METAL_TYPES,
      purity_types: MOCK_PURITY_TYPES,
      gender_types: MOCK_GENDER_TYPES,
    });
  }

  if (path.startsWith('/lookups/jewelry-types')) {
    const body = req.body as { name?: string } | null;
    const name = body?.name?.trim() ?? '';

    if (method === 'GET' && id === null) return ok(db.jewelryTypes);

    if (method === 'POST') {
      if (!name) return fail(req.url, 400, 'ტიპის/კატეგორიის სახელი სავალდებულოა');
      const created = { id: db.nextTypeId++, name, created_at: new Date().toISOString() };
      db.jewelryTypes = [...db.jewelryTypes, created];
      return ok({ id: created.id, name }, 201);
    }

    const existing = db.jewelryTypes.find((t) => t.id === id);
    if (!existing) return fail(req.url, 404, 'ჩანაწერი ვერ მოიძებნა');

    if (method === 'PUT') {
      if (!name) return fail(req.url, 400, 'სახელი სავალდებულოა');
      db.jewelryTypes = db.jewelryTypes.map((t) => (t.id === id ? { ...t, name } : t));
      db.products = db.products.map(hydrate);
      return ok({ id, name });
    }

    if (method === 'DELETE') {
      if (db.products.some((p) => p.jewelery_type_id === id)) {
        return fail(req.url, 409, 'წაშლა შეუძლებელია, რადგან მასზე მიბმული პროდუქტები არსებობს');
      }
      db.jewelryTypes = db.jewelryTypes.filter((t) => t.id !== id);
      return ok({ message: 'წაიშალა წარმატებით' });
    }
  }

  // ---- Products ----
  if (path.startsWith('/products')) {
    if (method === 'GET' && id === null) {
      const p = req.params;
      const num = (k: string) => (p.get(k) ? Number(p.get(k)) : null);
      const featured = p.get('featuredOnly') === 'true' || p.get('featuredOnly') === '1';
      const rows = db.products
        .filter((r) => isAdminProducts || r.stock_quantity > 0)
        .filter((r) => num('jeweleryTypeId') === null || r.jewelery_type_id === num('jeweleryTypeId'))
        .filter((r) => num('metalTypeId') === null || r.metal_type_id === num('metalTypeId'))
        .filter((r) => num('purityId') === null || r.purity_id === num('purityId'))
        .filter((r) => num('genderId') === null || r.gender_id === num('genderId'))
        .filter((r) => !featured || Number(r.is_featured) === 1)
        .filter((r) => !p.get('onSaleOnly') || r.final_discount_percent !== null)
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
      return ok(rows);
    }

    if (method === 'POST' && id === null) {
      const form = req.body as FormData;
      if (!form.get('name') || !form.has('price') || !form.get('jewelery_type_id')) {
        return fail(req.url, 400, 'სახელი, ფასი და სამკაულის ტიპი (jewelery_type_id) სავალდებულოა');
      }
      const stock = parseStock(form.get('stock_quantity'), 1);
      if (stock === null) {
        return fail(req.url, 400, 'რაოდენობა უნდა იყოს მთელი რიცხვი 1-დან 999999-მდე');
      }
      const blank: ProductDto = {
        id: db.nextProductId++,
        name: '',
        jewelery_type_id: 0,
        jewelery_type_name: null,
        price: '0.00',
        is_on_sale: 0,
        discount_percent: null,
        sale_price: null,
        final_price: '0.00',
        final_discount_percent: null,
        description: null,
        image_url: null,
        metal_type_id: null,
        metal_type_name: null,
        purity_id: null,
        purity_name: null,
        gender_id: null,
        gender_name: null,
        is_featured: 0,
        stock_quantity: stock,
        created_at: new Date().toISOString(),
      };
      const created = applyForm(blank, form);
      db.products = [created, ...db.products];
      return ok(created, 201);
    }

    const existing = db.products.find((p) => p.id === id);
    if (!existing) return fail(req.url, 404, 'პროდუქტი ვერ მოიძებნა');

    if (method === 'GET') {
      return existing.stock_quantity === 0 && !isAdminProducts
        ? fail(req.url, 410, 'სამწუხაროდ, ეს პროდუქტი ამჟამად გაყიდულია.')
        : ok(existing);
    }

    if (method === 'PUT') {
      const form = req.body as FormData;
      const stock = form.has('stock_quantity')
        ? parseStock(form.get('stock_quantity'), 0)
        : existing.stock_quantity;
      if (stock === null) {
        return fail(req.url, 400, 'რაოდენობა უნდა იყოს მთელი რიცხვი 0-დან 999999-მდე');
      }
      const updated = { ...applyForm(existing, form), stock_quantity: stock };
      db.products = db.products.map((p) => (p.id === id ? updated : p));
      setStock(updated.id, stock);
      return ok(updated);
    }

    if (method === 'DELETE') {
      db.products = db.products.filter((p) => p.id !== id);
      db.orders = db.orders.map((o) =>
        o.product_id === id
          ? { ...o, product_id: null, product_image_url: null, product_stock_quantity: null }
          : o,
      );
      return ok({ message: 'პროდუქტი წარმატებით წაიშალა' });
    }
  }

  // ---- Orders ----
  if (isOrders) {
    if (isNewOrder) {
      const body = req.body as OrderPayload;
      const phone = normalizePhone(body.customer_phone);
      if (!body.customer_name || !phone || !body.customer_address) {
        return fail(req.url, 400, 'შეავსეთ ყველა სავალდებულო ველი');
      }
      const product = db.products.find((p) => p.id === body.product_id);
      if (!product) return fail(req.url, 404, 'პროდუქტი ვერ მოიძებნა');
      if (product.stock_quantity === 0) {
        return fail(req.url, 409, 'სამწუხაროდ, ეს პროდუქტი ამჟამად გაყიდულია.');
      }
      const now = new Date().toISOString();
      const created: OrderDto = {
        id: db.nextOrderId++,
        product_id: product.id,
        product_name: product.name,
        product_price: product.price,
        product_image_url: product.image_url,
        product_stock_quantity: product.stock_quantity,
        customer_name: body.customer_name,
        customer_phone: phone,
        customer_address: body.customer_address,
        status: 'pending',
        stock_deducted_at: null,
        created_at: now,
        updated_at: now,
      };
      db.orders = [created, ...db.orders];
      return ok({ message: 'შეკვეთა წარმატებით გაიგზავნა' }, 201);
    }

    if (path === '/orders' && method === 'GET') return ok(db.orders);

    const orderId = Number(path.split('/')[2]);
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return fail(req.url, 404, 'შეკვეთა ვერ მოიძებნა');

    if (method === 'GET') return ok(order);

    if (method === 'PUT' && path.endsWith('/status')) {
      const { status } = req.body as { status: OrderStatus };
      if (!ORDER_STATUSES.some((s) => s.value === status)) {
        return fail(req.url, 400, 'არასწორი სტატუსი');
      }
      const now = new Date().toISOString();
      const stock = order.product_stock_quantity;
      let stock_deducted_at = order.stock_deducted_at;
      if (
        status === 'sent' &&
        order.status !== 'sent' &&
        stock_deducted_at === null &&
        order.product_id !== null &&
        stock !== null
      ) {
        if (stock === 0) {
          return fail(req.url, 409, 'შეკვეთა ვერ გაიგზავნა: პროდუქტი მარაგში აღარ არის.');
        }
        setStock(order.product_id, stock - 1);
        stock_deducted_at = now;
      }
      db.orders = db.orders.map((o) =>
        o.id === orderId ? { ...o, status, stock_deducted_at, updated_at: now } : o,
      );
      return ok(db.orders.find((o) => o.id === orderId)!);
    }

    if (method === 'DELETE') {
      db.orders = db.orders.filter((o) => o.id !== orderId);
      return ok({ message: 'შეკვეთა წარმატებით წაიშალა' });
    }
  }

  return fail(req.url, 404, 'Not found (mock)');
};
