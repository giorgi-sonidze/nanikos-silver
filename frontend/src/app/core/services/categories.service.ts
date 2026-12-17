import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API } from '../config/api.config';
import { Category } from '../models/lookup.model';
import { MessageResponse } from '../models/product.model';
import { LookupsService } from './lookups.service';

/** Categories = backend jewelry types (`/api/lookups/jewelry-types`). */
@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly http = inject(HttpClient);
  private readonly lookups = inject(LookupsService);

  list(): Observable<Category[]> {
    return this.http.get<Category[]>(API.lookups.jewelryTypes);
  }

  create(name: string): Observable<Category> {
    return this.http
      .post<Category>(API.lookups.jewelryTypes, { name })
      .pipe(tap(() => this.lookups.invalidate()));
  }

  update(id: number, name: string): Observable<Category> {
    return this.http
      .put<Category>(API.lookups.jewelryType(id), { name })
      .pipe(tap(() => this.lookups.invalidate()));
  }

  /** Fails with 409 when products still reference the category. */
  delete(id: number): Observable<MessageResponse> {
    return this.http
      .delete<MessageResponse>(API.lookups.jewelryType(id))
      .pipe(tap(() => this.lookups.invalidate()));
  }
}
