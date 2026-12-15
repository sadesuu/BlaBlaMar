import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { TAJAMAR_API_URL } from '../config';
import { CurrentUser } from './current-user';
import { TokenStore } from './token-store';

/** Respuesta de `POST /api/Auth/Login` de Tajamar. */
interface LoginResponse {
  /** El token JWT. */
  response: string;
  role: string;
  idrole: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly store = inject(TokenStore);
  private readonly current = inject(CurrentUser);

  readonly isLoggedIn = this.store.isLoggedIn;

  /** Inicia sesión en Tajamar y guarda el token. Devuelve el rol. */
  login(email: string, password: string, remember = false): Observable<string> {
    return this.http
      .post<LoginResponse>(`${TAJAMAR_API_URL}/api/Auth/Login`, {
        userName: email.trim(),
        password,
      })
      .pipe(
        tap((res) => this.store.set(res.response, remember)),
        map((res) => res.role),
      );
  }

  logout(): void {
    this.store.clear();
    this.current.clear();
    void this.router.navigateByUrl('/login');
  }
}
