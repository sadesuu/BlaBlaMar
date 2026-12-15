import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenStore } from './token-store';

/** Solo deja pasar con sesión iniciada; si no, lleva al login. */
export const authGuard: CanActivateFn = () => {
  const store = inject(TokenStore);
  return store.isLoggedIn() ? true : inject(Router).createUrlTree(['/login']);
};

/** Para el login: si ya hay sesión, va directo a viajes. */
export const guestGuard: CanActivateFn = () => {
  const store = inject(TokenStore);
  return store.isLoggedIn() ? inject(Router).createUrlTree(['/viajes']) : true;
};
