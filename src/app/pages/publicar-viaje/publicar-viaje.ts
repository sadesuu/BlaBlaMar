import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { IMG } from '../viajes/viajes.images';

interface Preference {
  id: string;
  icon: string;
  label: string;
}

const SUGGESTED_PRICE = 2;
const DEFAULT_DESTINATION = 'Campus Tajamar - C/ Pío Felipe, 12, Madrid';
const MIN_SEATS = 0;
const MAX_SEATS = 8;

/** Formulario para publicar un viaje. Solo diseño: sin validación ni backend. */
@Component({
  selector: 'app-publicar-viaje',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './publicar-viaje.html',
  styleUrl: './publicar-viaje.css',
  host: { '(document:keydown.escape)': 'closeDialog()' },
})
export class PublicarViaje {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly driverImg = IMG.profile;

  /** Ocho iconos de asiento, en dos filas de cuatro. */
  protected readonly seatSlots = Array.from({ length: MAX_SEATS }, (_, i) => i);
  protected readonly minSeats = MIN_SEATS;
  protected readonly maxSeats = MAX_SEATS;

  protected readonly desktopPrefs: Preference[] = [
    { id: 'd-equipaje', icon: 'backpack', label: 'Equipaje / Portátiles OK' },
    { id: 'd-musica', icon: 'music_note', label: 'Música a bordo' },
    { id: 'd-charla', icon: 'forum', label: 'Conversación amigable' },
    { id: 'd-puntualidad', icon: 'timer', label: 'Máxima puntualidad' },
    { id: 'd-nofumar', icon: 'smoke_free', label: 'Prohibido fumar' },
  ];
  protected readonly mobilePrefs: Preference[] = [
    { id: 'm-equipaje', icon: 'luggage', label: 'Equipaje OK' },
    { id: 'm-musica', icon: 'music_note', label: 'Música a bordo' },
    { id: 'm-charla', icon: 'chat', label: 'Conversación' },
    { id: 'm-nofumar', icon: 'smoke_free', label: 'No fumar' },
    { id: 'm-aire', icon: 'ac_unit', label: 'Aire acondicionado' },
  ];

  // ---- Estado del formulario (valores iniciales = los del diseño) ----
  protected readonly origin = signal('Metro Pacífico, Madrid');
  protected readonly destination = signal(this.isMobile() ? 'Tajamar (C/ Pío Felipe, 12)' : DEFAULT_DESTINATION);
  protected readonly stopOpen = signal(false);
  protected readonly stop = signal('');

  // Escritorio
  protected readonly date = signal('2025-11-14');
  protected readonly departure = signal('08:15');
  protected readonly arrival = signal('08:40');
  // Móvil (el diseño usa campos de texto)
  protected readonly mobileDate = signal('Jueves, 24 Oct');
  protected readonly mobileTime = signal('08:15 AM');

  protected readonly seats = signal(3);
  /** Texto del campo de precio, tal cual lo escribe la persona. */
  protected readonly priceText = signal(this.isMobile() ? '2,00 €' : '2.00');
  protected readonly price = computed(() => {
    const n = parseFloat(this.priceText().replace(/[^\d.,]/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  });

  protected readonly activePrefs = signal(
    new Set(['d-equipaje', 'd-musica', 'd-charla', 'd-puntualidad', 'm-equipaje', 'm-musica', 'm-nofumar', 'm-aire']),
  );
  protected readonly notes = signal(
    this.isMobile()
      ? ''
      : 'Espero 5 min en la boca de metro junto al quiosco de prensa. ¡Salimos puntuales para pillar buen sitio en el parking de Tajamar!',
  );
  protected readonly notesLength = computed(() => this.notes().length);

  /** Estado del envío: móvil muestra «Publicando…» → «¡Viaje publicado!»; escritorio abre el diálogo. */
  protected readonly submitState = signal<'idle' | 'loading' | 'done'>('idle');
  protected readonly dialogOpen = signal(false);

  // ---- Resumen en vivo (escritorio) ----
  protected readonly previewPrice = computed(() => `${this.price().toFixed(2)} €`);
  protected readonly previewDate = computed(() => {
    const [y, m, d] = this.date().split('-');
    return y && m && d ? `${d}/${m}/${y}` : '--/--/----';
  });
  protected readonly previewSeats = computed(() => `${this.seats()} ${this.seats() === 1 ? 'plaza' : 'plazas'}`);
  /** El diseño abrevia el destino por defecto a «Campus Tajamar»; si se edita, se muestra lo escrito. */
  protected readonly previewDestination = computed(() => {
    const d = this.destination().trim();
    if (d === DEFAULT_DESTINATION) return 'Campus Tajamar';
    return d || 'Destino';
  });
  protected readonly previewOrigin = computed(() => this.origin().trim() || 'Origen');

  // ---- Manejadores ----
  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected swapRoute(): void {
    const o = this.origin();
    this.origin.set(this.destination());
    this.destination.set(o);
  }

  protected openStop(): void {
    this.stopOpen.set(true);
  }

  protected removeStop(): void {
    this.stopOpen.set(false);
    this.stop.set('');
  }

  protected changeSeats(delta: number): void {
    this.seats.update((n) => Math.min(MAX_SEATS, Math.max(MIN_SEATS, n + delta)));
  }

  protected setPrice(amount: number): void {
    this.priceText.set(this.isMobile() ? `${amount.toFixed(2).replace('.', ',')} €` : amount.toFixed(2));
  }

  protected suggestedPrice(): number {
    return SUGGESTED_PRICE;
  }

  protected isPrefActive(id: string): boolean {
    return this.activePrefs().has(id);
  }

  protected togglePref(id: string): void {
    this.activePrefs.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.submitState() !== 'idle') return;

    if (!this.isMobile()) {
      this.dialogOpen.set(true);
      return;
    }
    this.submitState.set('loading');
    this.later(() => {
      this.submitState.set('done');
      this.later(() => void this.router.navigate(['/viajes']), 900);
    }, 1000);
  }

  /** `setTimeout` que se cancela al salir de la pantalla. */
  private later(fn: () => void, ms: number): void {
    const id = setTimeout(fn, ms);
    this.destroyRef.onDestroy(() => clearTimeout(id));
  }

  protected closeDialog(): void {
    this.dialogOpen.set(false);
  }

  protected viewPublished(): void {
    this.dialogOpen.set(false);
    void this.router.navigate(['/viajes']);
  }

  protected cancel(): void {
    void this.router.navigate(['/viajes']);
  }
}
