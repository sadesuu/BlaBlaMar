import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { CAMPUS, MY_TRIPS, TRIPS, Trip, TripFilter } from './viajes.data';
import { AVATARS, IMG } from './viajes.images';

type MyTripsTab = 'pasajero' | 'conductor';

/** Listado de viajes compartidos. Solo diseño: datos de ejemplo, sin backend. */
@Component({
  selector: 'app-viajes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './viajes.html',
  styleUrl: './viajes.css',
  host: { '(document:keydown.escape)': 'closeModal()' },
})
export class Viajes {
  private readonly destroyRef = inject(DestroyRef);
  private toastTimer?: ReturnType<typeof setTimeout>;

  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly img = IMG;
  protected readonly myTrips = MY_TRIPS;

  protected readonly filters: { id: TripFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'hoy', label: 'Hoy' },
    { id: 'manana', label: 'Mañana' },
    { id: 'semana', label: 'Esta semana' },
  ];

  protected readonly filter = signal<TripFilter>('all');
  protected readonly tab = signal<MyTripsTab>('pasajero');
  protected readonly modalTrip = signal<Trip | null>(null);
  protected readonly toastVisible = signal(false);

  // Buscador móvil
  protected readonly origin = signal('Madrid Centro, Pacífico');
  protected readonly destination = signal(CAMPUS);

  protected readonly trips = computed(() => {
    const f = this.filter();
    return f === 'all' ? TRIPS : TRIPS.filter((t) => t.tags.includes(f));
  });

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
  }

  protected avatar(t: Trip): string {
    return AVATARS[t.id][this.isMobile() ? 'mobile' : 'desktop'];
  }

  protected isFull(t: Trip): boolean {
    return t.seatsFree === 0;
  }

  protected seats(t: Trip): boolean[] {
    return Array.from({ length: t.seatsTotal }, (_, i) => i < t.seatsFree);
  }

  protected price(t: Trip): string {
    const fixed = this.isMobile() || !Number.isInteger(t.price);
    return (
      t.price.toLocaleString('es-ES', {
        minimumFractionDigits: fixed ? 2 : 0,
        maximumFractionDigits: 2,
      }) + ' €'
    );
  }

  protected mobileSeatText(t: Trip): string {
    if (this.isFull(t)) return `0/${t.seatsTotal} plazas`;
    if (t.seatsFree === 1) return `¡Última plaza! (1/${t.seatsTotal})`;
    return `${t.seatsFree}/${t.seatsTotal} libres`;
  }

  protected setFilter(f: TripFilter): void {
    this.filter.set(f);
  }

  protected swapRoute(): void {
    const o = this.origin();
    this.origin.set(this.destination());
    this.destination.set(o);
  }

  protected setOrigin(event: Event): void {
    this.origin.set((event.target as HTMLInputElement).value);
  }

  protected setDestination(event: Event): void {
    this.destination.set((event.target as HTMLInputElement).value);
  }

  protected openModal(t: Trip): void {
    this.modalTrip.set(t);
  }

  protected closeModal(): void {
    this.modalTrip.set(null);
  }

  protected reserve(event?: Event): void {
    event?.stopPropagation();
    this.closeModal();
    this.toastVisible.set(true);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastVisible.set(false), 3000);
  }
}
