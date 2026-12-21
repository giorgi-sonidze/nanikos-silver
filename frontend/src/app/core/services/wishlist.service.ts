import { Injectable, computed, signal } from '@angular/core';

const STORAGE_KEY = 'ns_wishlist';

/** Products the visitor saved for later. Kept in this browser only; no account needed. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly saved = signal<number[]>(this.restore());

  /** Product ids, most recently saved first. */
  readonly ids = this.saved.asReadonly();
  readonly count = computed(() => this.saved().length);

  constructor() {
    // Keep other open tabs of the site in step. `key` is null when storage is cleared.
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY || e.key === null) this.saved.set(this.restore());
    });
  }

  has(id: number): boolean {
    return this.saved().includes(id);
  }

  toggle(id: number): void {
    this.persist(this.has(id) ? this.saved().filter((x) => x !== id) : [id, ...this.saved()]);
  }

  removeAll(ids: number[]): void {
    this.persist(this.saved().filter((id) => !ids.includes(id)));
  }

  private persist(ids: number[]): void {
    this.saved.set(ids);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      /* storage unavailable (private mode) — the list stays in memory */
    }
  }

  private restore(): number[] {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      return Array.isArray(ids) ? [...new Set(ids.filter((id) => Number.isInteger(id)))] : [];
    } catch {
      return [];
    }
  }
}
