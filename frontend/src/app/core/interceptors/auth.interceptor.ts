import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { API, isApiRequest } from '../config/api.config';
import { AuthService } from '../services/auth.service';

/** Attaches the admin JWT to API calls and ends the session on 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  const isApi = isApiRequest(req.url);
  const isLogin = req.url === API.auth.login;

  const request =
    token && isApi && !isLogin
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(request).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi && !isLogin && token) {
        auth.handleUnauthorized();
      }
      return throwError(() => err);
    }),
  );
};
