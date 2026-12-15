import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NotificationsStore } from '../../core/notifications/notifications.store';

/** Botón de la campana con el contador de no leídas. Abre y cierra el panel de notificaciones. */
@Component({
  selector: 'app-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="bell"
      type="button"
      aria-haspopup="dialog"
      [attr.aria-expanded]="store.panelOpen()"
      [attr.aria-label]="label()"
      (click)="store.toggle()"
    >
      <span class="material-symbols-outlined" [class.fill]="store.hasUnread()">notifications</span>
      <!-- Se recrea al cambiar el número: así la insignia vuelve a animarse con cada novedad. -->
      @for (n of [store.unread()]; track n) {
        @if (n > 0) {
          <span class="bell__badge" aria-hidden="true">{{ n > 99 ? '99+' : n }}</span>
        }
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .bell {
      position: relative;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      border-radius: 9999px;
      background: var(--surface-container);
      color: var(--on-surface-variant);
      cursor: pointer;
      transition:
        background-color 200ms ease,
        color 200ms ease,
        transform 150ms ease;
    }
    .bell:hover {
      background: var(--surface-container-high);
      color: var(--on-surface);
    }
    .bell:active {
      transform: scale(0.92);
    }
    .bell[aria-expanded='true'] {
      background: var(--primary-fixed);
      color: var(--primary);
    }
    .bell:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 2px;
    }
    .bell .material-symbols-outlined {
      font-size: 24px;
    }
    .bell__badge {
      position: absolute;
      top: 2px;
      right: 0;
      display: grid;
      place-items: center;
      min-width: 1.25rem;
      height: 1.25rem;
      padding: 0 0.3rem;
      border: 2px solid var(--surface-container-lowest, #fff);
      border-radius: 9999px;
      background: var(--error);
      color: var(--on-error);
      font-size: 0.6875rem;
      font-weight: 700;
      line-height: 1;
      animation: badge-pop 420ms var(--ease-out) both;
    }
    @keyframes badge-pop {
      0% {
        transform: scale(0.3);
      }
      60% {
        transform: scale(1.25);
      }
      100% {
        transform: scale(1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .bell__badge {
        animation: none;
      }
    }
  `,
})
export class NotificationBell {
  protected readonly store = inject(NotificationsStore);
  protected readonly label = computed(() => {
    const n = this.store.unread();
    return n ? `Notificaciones, ${n} sin leer` : 'Notificaciones';
  });
}
