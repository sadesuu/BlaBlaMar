import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/**
 * Indica si estamos en la variante móvil del diseño (< 768px, el `md` del sistema de diseño).
 * Permite renderizar una sola variante en lugar de duplicar el DOM.
 */
@Injectable({ providedIn: 'root' })
export class Viewport {
  readonly isMobile = signal(false);

  constructor() {
    const query = window.matchMedia('(max-width: 767.98px)');
    this.isMobile.set(query.matches);
    const onChange = (e: MediaQueryListEvent) => this.isMobile.set(e.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }
}
