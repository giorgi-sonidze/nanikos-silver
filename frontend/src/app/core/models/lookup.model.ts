/** A row from one of the lookup tables (jewelery_type, metal_type, purity_type, gender_type). */
export interface LookupItem {
  id: number;
  name: string;
  created_at?: string;
}

/** `GET /api/lookups/all` */
export interface LookupsResponse {
  jewelry_types: LookupItem[];
  metal_types: LookupItem[];
  purity_types: LookupItem[];
  gender_types: LookupItem[];
}

/**
 * Categories are the backend's jewelry types (`jewelery_type` table,
 * `/api/lookups/jewelry-types`).
 */
export type Category = LookupItem;
