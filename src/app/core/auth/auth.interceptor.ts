import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../config';
import { TokenStore } from './token-store';

/**
 * Añade `Authorization: Bearer <token>` a las peticiones de nuestra API
 * (la API reenvía esa cabecera a Tajamar para identificar al usuario).
 * Si responde 401, el token no vale: se borra y se vuelve al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${API_URL}/api/`)) return next(req);

  const store = inject(TokenStore);
  const router = inject(Router);
  const token = store.token();

  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        store.clear();
        void router.navigateByUrl('/login');
      }
      return throwError(() => err);
    }),
  );
};
