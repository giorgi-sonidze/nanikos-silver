/** `POST /api/auth/login` request body. */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AdminUser {
  id: number;
  email: string;
}

/** `POST /api/auth/login` response body. */
export interface LoginResponse {
  token: string;
  admin: AdminUser;
}

export interface AdminSession {
  token: string;
  admin: AdminUser;
  /** Epoch milliseconds read from the JWT `exp` claim, if present. */
  expiresAt: number | null;
}
