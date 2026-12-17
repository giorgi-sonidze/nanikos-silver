import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

import { API } from '../config/api.config';
import { AdminSession, LoginRequest, LoginResponse } from '../models/auth.model';

const STORAGE_KEY = 'ns_admin_session';

/** Reads the `exp` claim (seconds) from a JWT without verifying it. */
function readJwtExpiry(token: string): number | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * Stateless JWT auth, matching the backend: `POST /api/auth/login` returns a
 * bearer token (default lifetime 7d) that must be sent as
 * `Authorization: Bearer <token>` on write requests. There is no refresh or
 * logout endpoint, so the session lives in localStorage until it expires.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<AdminSession | null>(this.restore());

  readonly admin = computed(() => this.session()?.admin ?? null);
  readonly isAuthenticated = computed(() => this.isValid(this.session()));

  get token(): string | null {
    const session = this.session();
    return this.isValid(session) ? session!.token : null;
  }

  login(credentials: LoginRequest): Observable<AdminSession> {
    return this.http.post<LoginResponse>(API.auth.login, credentials).pipe(
      map((res) => {
        const session: AdminSession = {
          token: res.token,
          admin: res.admin,
          expiresAt: readJwtExpiry(res.token),
        };
        this.persist(session);
        return session;
      }),
    );
  }

  logout(redirect = true): void {
    this.persist(null);
    if (redirect) void this.router.navigate(['/admin/login']);
  }

  /** Called by the interceptor when the backend rejects the token. */
  handleUnauthorized(): void {
    const returnUrl = this.router.url.startsWith('/admin/login') ? undefined : this.router.url;
    this.persist(null);
    void this.router.navigate(['/admin/login'], {
      queryParams: returnUrl ? { returnUrl, expired: 1 } : { expired: 1 },
    });
  }

  private isValid(session: AdminSession | null): boolean {
    if (!session?.token) return false;
    return session.expiresAt === null || session.expiresAt > Date.now();
  }

  private persist(session: AdminSession | null): void {
    this.session.set(session);
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable (private mode) — session stays in memory */
    }
  }

  private restore(): AdminSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw) as AdminSession;
      return this.isValid(session) ? session : null;
    } catch {
      return null;
    }
  }
}
