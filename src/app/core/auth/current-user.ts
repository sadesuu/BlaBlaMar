import { Injectable, computed, inject, signal } from '@angular/core';
import { UsuarioActual } from '../api/models';
import { PerfilService } from '../api/perfil.service';
import { initialsOf } from '../format';

/** El usuario de la sesión, cargado una sola vez y compartido (cabecera, perfil…). */
@Injectable({ providedIn: 'root' })
export class CurrentUser {
  private readonly api = inject(PerfilService);
  private requested = false;

  readonly user = signal<UsuarioActual | null>(null);
  readonly image = computed(() => this.user()?.imagen ?? null);
  /** Iniciales del nombre; vacío mientras no se conoce. */
  readonly initials = computed(() => {
    const name = [this.user()?.nombre, this.user()?.apellidos].filter(Boolean).join(' ');
    return name ? initialsOf(name) : '';
  });

  /** Pide el usuario si aún no se ha pedido. Un fallo no es grave: la cabecera usa iniciales. */
  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.api.yo().subscribe({
      next: (u) => this.user.set(u),
      error: () => (this.requested = false),
    });
  }

  clear(): void {
    this.user.set(null);
    this.requested = false;
  }
}
