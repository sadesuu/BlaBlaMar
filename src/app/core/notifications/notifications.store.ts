import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY, Subscription, catchError, exhaustMap, filter, fromEvent, merge, timer } from 'rxjs';
import { Notificacion } from '../api/models';
import { NotificacionesService } from '../api/notificaciones.service';

/** Cada cuánto se pregunta al servidor si hay notificaciones nuevas (la API no tiene push). */
const POLL_MS = 45_000;

type ListState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Estado global de las notificaciones: contador de no leídas (consultado cada poco mientras la
 * pestaña está visible), lista completa (solo al abrir el panel) y si el panel está abierto.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  private readonly api = inject(NotificacionesService);
  private polling?: Subscription;

  /** No leídas, según el último aviso del servidor. */
  readonly unread = signal(0);
  readonly items = signal<Notificacion[]>([]);
  readonly state = signal<ListState>('idle');
  readonly panelOpen = signal(false);
  readonly hasUnread = computed(() => this.unread() > 0);

  /** Empieza a consultar el contador. Se llama una vez al entrar en la app autenticada. */
  start(destroyRef: DestroyRef): void {
    if (this.polling) return;
    this.polling = merge(
      timer(0, POLL_MS),
      fromEvent(document, 'visibilitychange'),
    )
      .pipe(
        filter(() => !document.hidden),
        exhaustMap(() => this.api.getNoLeidas().pipe(catchError(() => EMPTY))),
      )
      .subscribe(({ noLeidas }) => {
        const changed = noLeidas !== this.unread();
        this.unread.set(noLeidas);
        // Con el panel abierto, la lista se actualiza sola cuando llega algo nuevo.
        if (changed && this.panelOpen()) this.loadList(true);
      });
    destroyRef.onDestroy(() => this.stop());
  }

  /** Deja de consultar y olvida todo (al cerrar sesión). */
  stop(): void {
    this.polling?.unsubscribe();
    this.polling = undefined;
    this.unread.set(0);
    this.items.set([]);
    this.state.set('idle');
    this.panelOpen.set(false);
  }

  toggle(): void {
    if (this.panelOpen()) this.close();
    else this.open();
  }

  open(): void {
    this.panelOpen.set(true);
    this.loadList();
  }

  close(): void {
    this.panelOpen.set(false);
  }

  /** Pide la lista; `silent` evita enseñar la pantalla de carga si ya hay contenido. */
  loadList(silent = false): void {
    if (!silent || !this.items().length) this.state.set('loading');
    this.api.getAll().subscribe({
      next: (list) => {
        const sorted = [...list].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        this.items.set(sorted);
        this.unread.set(sorted.filter((n) => !n.leida).length);
        this.state.set('ready');
      },
      error: () => {
        if (!silent) this.state.set('error');
      },
    });
  }

  markRead(n: Notificacion): void {
    if (n.leida) return;
    this.items.update((list) => list.map((x) => (x.idNotificacion === n.idNotificacion ? { ...x, leida: true } : x)));
    this.unread.update((c) => Math.max(0, c - 1));
    this.api.marcarLeida(n.idNotificacion).subscribe({ error: () => this.loadList(true) });
  }

  markAllRead(): void {
    if (!this.unread()) return;
    this.items.update((list) => list.map((x) => ({ ...x, leida: true })));
    this.unread.set(0);
    this.api.marcarTodasLeidas().subscribe({ error: () => this.loadList(true) });
  }
}
