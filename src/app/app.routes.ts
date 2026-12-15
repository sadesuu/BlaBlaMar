import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

/** El perfil se abre en una pestaña distinta según la ruta (`/mis-viajes`, `/mis-eventos`). */
const perfil = (path: string, title: string, tab: 'viajes' | 'eventos') => ({
  path,
  title: `${title} · BlaBlaMar`,
  data: { tab },
  loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Iniciar sesión · BlaBlaMar',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'viajes',
        title: 'Viajes compartidos · BlaBlaMar',
        loadComponent: () => import('./pages/viajes/viajes').then((m) => m.Viajes),
      },
      {
        path: 'eventos',
        title: 'Eventos · BlaBlaMar',
        loadComponent: () => import('./pages/eventos/eventos').then((m) => m.Eventos),
      },
      {
        path: 'publicar-viaje',
        title: 'Publicar viaje · BlaBlaMar',
        loadComponent: () => import('./pages/publicar-viaje/publicar-viaje').then((m) => m.PublicarViaje),
      },
      {
        path: 'publicar-evento',
        title: 'Publicar evento · BlaBlaMar',
        loadComponent: () => import('./pages/publicar-evento/publicar-evento').then((m) => m.PublicarEvento),
      },
      perfil('perfil', 'Mi perfil', 'viajes'),
      perfil('mis-viajes', 'Mis viajes', 'viajes'),
      perfil('mis-eventos', 'Mis eventos', 'eventos'),
    ],
  },
  { path: '**', redirectTo: 'login' },
];
