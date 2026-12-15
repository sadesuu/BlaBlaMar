import { Injectable, computed, signal } from '@angular/core';

const KEY = 'blablamar.token';

/** Segundos de caducidad (`exp`) del JWT, o null si no se puede leer. */
function expiry(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const exp = (JSON.parse(atob(payload)) as { exp?: unknown }).exp;
    return typeof exp === 'number' ? exp : null;
  } catch {
    return null;
  }
}

function isExpired(token: string): boolean {
  const exp = expiry(token);
  return exp !== null && exp * 1000 <= Date.now();
}

/**
 * Guarda el token de Tajamar.
 * - Con «Recordarme»: en localStorage, así sobrevive al cerrar el navegador.
 * - Sin él: en sessionStorage, solo mientras la pestaña siga abierta.
 * Un token caducado se descarta al arrancar.
 */
@Injectable({ providedIn: 'root' })
export class TokenStore {
  private readonly _token = signal<string | null>(this.load());

  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null);

  set(token: string, remember = false): void {
    const clean = token.trim().replace(/^Bearer\s+/i, '');
    this.removeStored();
    (remember ? localStorage : sessionStorage).setItem(KEY, clean);
    this._token.set(clean);
  }

  clear(): void {
    this.removeStored();
    this._token.set(null);
  }

  private load(): string | null {
    const token = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
    if (token && isExpired(token)) {
      this.removeStored();
      return null;
    }
    return token;
  }

  private removeStored(): void {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
  }
}
