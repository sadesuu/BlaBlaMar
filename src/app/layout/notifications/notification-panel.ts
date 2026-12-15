import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Notificacion } from '../../core/api/models';
import { relativeDay, timeOf } from '../../core/format';
import { NotificationsStore } from '../../core/notifications/notifications.store';

interface Look {
  icon: string;
  tone: 'info' | 'ok' | 'bad';
}

const LOOKS: Record<string, Look> = {
  SOLICITUD_NUEVA: { icon: 'person_add', tone: 'info' },
  SOLICITUD_ACEPTADA: { icon: 'check_circle', tone: 'ok' },
  SOLICITUD_RECHAZADA: { icon: 'cancel', tone: 'bad' },
  SOLICITUD_CANCELADA: { icon: 'person_remove', tone: 'info' },
  VIAJE_CANCELADO: { icon: 'no_crash', tone: 'bad' },
  EVENTO_CANCELADO: { icon: 'event_busy', tone: 'bad' },
};

/** Lista de notificaciones: desplegable en escritorio y hoja desde abajo en móvil. */
@Component({
  selector: 'app-notification-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-panel.html',
  styleUrl: './notification-panel.css',
  host: { '(document:keydown.escape)': 'store.close()' },
})
export class NotificationPanel {
  private readonly router = inject(Router);
  protected readonly store = inject(NotificationsStore);

  constructor() {
    // Si se navega por otro lado (enlace, atrás…), el panel no se queda abierto encima.
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.store.close());
    // Evita que la página de detrás se desplace mientras la hoja móvil está abierta.
    effect((onCleanup) => {
      if (!this.store.panelOpen()) return;
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      onCleanup(() => (document.body.style.overflow = previous));
    });
  }

  protected look(n: Notificacion): Look {
    return LOOKS[n.tipo] ?? { icon: 'notifications', tone: 'info' };
  }

  /** «Hoy · 10:15». La fecha llega en UTC («…Z»): se muestra en hora local. */
  protected when(n: Notificacion): string {
    const d = new Date(n.fecha);
    return `${relativeDay(d)} · ${timeOf(d)}`;
  }

  /** Marca como leída y lleva a donde tenga sentido para ese aviso. */
  protected open(n: Notificacion): void {
    this.store.markRead(n);
    this.store.close();
    switch (n.tipo) {
      case 'SOLICITUD_NUEVA':
        void this.router.navigate(['/mis-viajes'], { queryParams: n.idViaje ? { solicitudes: n.idViaje } : {} });
        break;
      case 'EVENTO_CANCELADO':
        void this.router.navigate(['/eventos']);
        break;
      default:
        void this.router.navigate(['/mis-viajes']);
    }
  }
}
