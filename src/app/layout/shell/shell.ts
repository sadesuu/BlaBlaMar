import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Viewport } from '../../core/viewport';
import { IMG } from '../../pages/viajes/viajes.images';

/** Estructura común de la app autenticada: cabecera, navegación y pie. */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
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
  protected readonly profileImg = IMG.profile;
  protected readonly year = 2025;
}
