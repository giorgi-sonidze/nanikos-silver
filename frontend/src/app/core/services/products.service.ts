import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API, resolveMediaUrl } from '../config/api.config';
import {
  MessageResponse,
  Product,
  ProductDto,
  ProductFilters,
  ProductPayload,
} from '../models/product.model';

export function toProduct(dto: ProductDto): Product {
  const imageUrl = resolveMediaUrl(dto.image_url);
  return {
    id: dto.id,
    name: dto.name,
    categoryId: dto.jewelery_type_id,
    categoryName: dto.jewelery_type_name,
    price: Number(dto.price) || 0,
    description: dto.description,
    imageUrl,
    images: imageUrl ? [imageUrl] : [],
    metalTypeId: dto.metal_type_id,
    metalTypeName: dto.metal_type_name,
    purityId: dto.purity_id,
    purityName: dto.purity_name,
    genderId: dto.gender_id,
    genderName: dto.gender_name,
    isFeatured: dto.is_featured === true || Number(dto.is_featured) === 1,
    isSold: Number(dto.is_sold) === 1,
    soldAt: dto.sold_at ? new Date(dto.sold_at) : null,
    createdAt: new Date(dto.created_at),
  };
}

/**
 * Builds the multipart body expected by the backend's multer `upload.single('image')`.
 * `null` is sent as an empty string, which the backend stores as NULL.
 */
function toFormData(payload: Partial<ProductPayload>, image?: File | null): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    body.append(key, value === null ? '' : String(value));
  }
  if (image) body.append('image', image, image.name);
  return body;
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);

  list(filters: ProductFilters = {}): Observable<Product[]> {
    let params = new HttpParams();
    if (filters.jeweleryTypeId) params = params.set('jeweleryTypeId', filters.jeweleryTypeId);
    if (filters.metalTypeId) params = params.set('metalTypeId', filters.metalTypeId);
    if (filters.purityId) params = params.set('purityId', filters.purityId);
    if (filters.genderId) params = params.set('genderId', filters.genderId);
    if (filters.featuredOnly) params = params.set('featuredOnly', 'true');

    return this.http
      .get<ProductDto[]>(API.products.list, { params })
      .pipe(map((rows) => rows.map(toProduct)));
  }

  /** Fails with 410 when the product has been sold. */
  get(id: number): Observable<Product> {
    return this.http.get<ProductDto>(API.products.one(id)).pipe(map(toProduct));
  }

  /** Every product, sold ones included. Requires an admin session. */
  adminList(): Observable<Product[]> {
    return this.http
      .get<ProductDto[]>(API.products.adminList)
      .pipe(map((rows) => rows.map(toProduct)));
  }

  adminGet(id: number): Observable<Product> {
    return this.http.get<ProductDto>(API.products.adminOne(id)).pipe(map(toProduct));
  }

  create(payload: ProductPayload, image?: File | null): Observable<Product> {
    return this.http
      .post<ProductDto>(API.products.list, toFormData(payload, image))
      .pipe(map(toProduct));
  }

  /** Partial update: fields that are omitted keep their current value on the server. */
  update(id: number, payload: Partial<ProductPayload>, image?: File | null): Observable<Product> {
    return this.http
      .put<ProductDto>(API.products.one(id), toFormData(payload, image))
      .pipe(map(toProduct));
  }

  setFeatured(id: number, featured: boolean): Observable<Product> {
    return this.update(id, { is_featured: featured });
  }

  setSold(id: number, sold: boolean): Observable<Product> {
    return this.http
      .put<ProductDto>(API.products.sold(id), { is_sold: sold })
      .pipe(map(toProduct));
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(API.products.one(id));
  }
}
