import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';

import { API } from '../config/api.config';
import { LookupsResponse } from '../models/lookup.model';

/** Read-only reference data: jewelry types, metals, purities, genders. Cached per session. */
@Injectable({ providedIn: 'root' })
export class LookupsService {
  private readonly http = inject(HttpClient);
  private cache$: Observable<LookupsResponse> | null = null;

  all(): Observable<LookupsResponse> {
    if (!this.cache$) {
      this.cache$ = this.http.get<LookupsResponse>(API.lookups.all).pipe(
        catchError((err: unknown) => {
          this.cache$ = null;
          return throwError(() => err);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.cache$;
  }

  invalidate(): void {
    this.cache$ = null;
  }
}
