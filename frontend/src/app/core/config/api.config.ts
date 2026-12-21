import { environment } from '../../../environments/environment';

const trimSlash = (value: string): string => value.replace(/\/+$/, '');

export const API_BASE_URL = trimSlash(environment.apiBaseUrl);
export const MEDIA_BASE_URL = trimSlash(environment.mediaBaseUrl);

/** Every backend endpoint used by the app, in one place. */
export const API = {
  health: `${API_BASE_URL}/health`,
  auth: {
    login: `${API_BASE_URL}/auth/login`,
  },
  lookups: {
    all: `${API_BASE_URL}/lookups/all`,
    jewelryTypes: `${API_BASE_URL}/lookups/jewelry-types`,
    jewelryType: (id: number) => `${API_BASE_URL}/lookups/jewelry-types/${id}`,
  },
  products: {
    list: `${API_BASE_URL}/products`,
    one: (id: number) => `${API_BASE_URL}/products/${id}`,
    sold: (id: number) => `${API_BASE_URL}/products/${id}/sold`,
    adminList: `${API_BASE_URL}/products/admin`,
    adminOne: (id: number) => `${API_BASE_URL}/products/admin/${id}`,
  },
  orders: {
    list: `${API_BASE_URL}/orders`,
    one: (id: number) => `${API_BASE_URL}/orders/${id}`,
    status: (id: number) => `${API_BASE_URL}/orders/${id}/status`,
  },
} as const;

/**
 * Turns a backend image path (e.g. `/uploads/123.jpg`) into an absolute URL.
 * Absolute (`http…`), `blob:` and `data:` URLs are returned untouched.
 */
export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  return `${MEDIA_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function isApiRequest(url: string): boolean {
  return url.startsWith(API_BASE_URL);
}
