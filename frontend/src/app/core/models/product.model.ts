/**
 * Raw product row exactly as returned by the backend (`BASE_SELECT` in
 * backend/src/controllers/products.controller.js). MySQL DECIMAL columns are
 * serialised by mysql2 as strings, and `is_featured` is a TINYINT (0/1).
 */
export interface ProductDto {
  id: number;
  name: string;
  jewelery_type_id: number;
  jewelery_type_name: string | null;
  price: string | number;
  is_on_sale: number | boolean;
  discount_percent: string | number | null;
  sale_price: string | number | null;
  /** What the product costs now; equals `price` when there is no active sale. */
  final_price: string | number;
  /** Null when there is no active sale. */
  final_discount_percent: string | number | null;
  description: string | null;
  image_url: string | null;
  metal_type_id: number | null;
  metal_type_name: string | null;
  purity_id: number | null;
  purity_name: string | null;
  gender_id: number | null;
  gender_name: string | null;
  is_featured: number | boolean;
  stock_quantity: number;
  created_at: string;
}

/** Normalised product used throughout the UI. */
export interface Product {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string | null;
  /** Regular price. Shoppers pay `finalPrice`. */
  price: number;
  /** What the product costs now, as calculated by the backend. */
  finalPrice: number;
  /** Size of the active discount, or null when the product is not on sale. */
  discountPercent: number | null;
  description: string | null;
  /** Absolute image URL, or null when the product has no photo. */
  imageUrl: string | null;
  /**
   * Gallery images. The backend stores a single `image_url` per product, so
   * this currently holds at most one entry; the UI is ready for more.
   */
  images: string[];
  metalTypeId: number | null;
  metalTypeName: string | null;
  purityId: number | null;
  purityName: string | null;
  genderId: number | null;
  genderName: string | null;
  isFeatured: boolean;
  /** Pieces available. Sold-out products (0) are only ever returned by the admin endpoints. */
  stockQuantity: number;
  createdAt: Date;
}

/** Query params accepted by `GET /api/products`. */
export interface ProductFilters {
  jeweleryTypeId?: number | null;
  metalTypeId?: number | null;
  purityId?: number | null;
  genderId?: number | null;
  featuredOnly?: boolean;
  onSaleOnly?: boolean;
}

/**
 * Fields accepted by `POST /api/products` and `PUT /api/products/:id`
 * (multipart/form-data, file field name: `image`).
 */
export interface ProductPayload {
  name: string;
  jewelery_type_id: number;
  price: number;
  description: string | null;
  metal_type_id: number | null;
  purity_id: number | null;
  gender_id: number | null;
  is_featured: boolean;
  stock_quantity: number;
}

export interface MessageResponse {
  message: string;
}
