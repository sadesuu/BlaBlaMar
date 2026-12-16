import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CurrentUser } from '../../core/auth/current-user';
import { NotificationsStore } from '../../core/notifications/notifications.store';
import { Viewport } from '../../core/viewport';
import { NotificationBell } from '../notifications/notification-bell';
import { NotificationPanel } from '../notifications/notification-panel';

/** Estructura común de la app autenticada: cabecera, navegación y pie. */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationBell, NotificationPanel],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly isMobile = inject(Viewport).isMobile;
  /** El diseño móvil de Eventos usa una cabecera distinta (botón «Perfil» y pestañas subrayadas). */
  protected readonly tabsHeader = computed(() => this.url().startsWith('/eventos'));
  /** Perfil (móvil): botón «Perfil» activo y pestañas sin relleno. */
  protected readonly profileHeader = computed(() => /^\/(perfil|mis-viajes|mis-eventos)/.test(this.url()));
  /** Publicar evento (móvil): logo cuadrado, botón «Perfil» y tres píldoras iguales. */
  protected readonly eventHeader = computed(() => this.url().startsWith('/publicar-evento'));
  /** El diseño móvil de Publicar viaje tiene su propia cabecera (logo cuadrado, «Perfil» y pestañas). */
  protected readonly publishHeader = computed(() => this.url().startsWith('/publicar-viaje'));
  private readonly auth = inject(AuthService);
  private readonly currentUser = inject(CurrentUser);
  protected readonly profileImg = this.currentUser.image;
  protected readonly profileInitials = this.currentUser.initials;
  protected readonly year = 2026;

  constructor() {
    this.currentUser.load();
    // Mientras la persona esté dentro, se consulta el contador de notificaciones sin leer.
    inject(NotificationsStore).start(inject(DestroyRef));
  }

  protected logout(event: Event): void {
    event.preventDefault();
    this.auth.logout();
  }
}
