import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { MisViajes, Pasajero, Viaje } from '../../core/api/models';
import { SolicitudesService } from '../../core/api/solicitudes.service';
import { ViajesService } from '../../core/api/viajes.service';
import { CurrentUser } from '../../core/auth/current-user';
import { dayLabel, initialsOf, plain, priceLabel } from '../../core/format';
import { Viewport } from '../../core/viewport';
import {
  MyTrip,
  TripCard,
  TripFilter,
  driverEntry,
  passengerEntry,
  shortName,
  toTripCard,
} from './viajes.model';

type MyTripsTab = 'pasajero' | 'conductor';
type LoadState = 'loading' | 'ready' | 'error';

interface Toast {
  text: string;
  icon: string;
  error: boolean;
}

/** Listado de viajes compartidos de los eventos activos, con datos reales de la API. */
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
  private readonly eventosApi = inject(EventosService);
  private readonly viajesApi = inject(ViajesService);
  private readonly solicitudesApi = inject(SolicitudesService);
  private readonly currentUser = inject(CurrentUser);
  private readonly route = inject(ActivatedRoute);
  private toastTimer?: ReturnType<typeof setTimeout>;
  private confirmTimer?: ReturnType<typeof setTimeout>;

  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly today = dayLabel(new Date());

  protected readonly filters: { id: TripFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'hoy', label: 'Hoy' },
    { id: 'manana', label: 'Mañana' },
    { id: 'semana', label: 'Esta semana' },
  ];

  protected readonly state = signal<LoadState>('loading');
  protected readonly filter = signal<TripFilter>('all');
  protected readonly tab = signal<MyTripsTab>('pasajero');
  protected readonly toast = signal<Toast | null>(null);

  private readonly viajes = signal<Viaje[]>([]);
  private readonly mios = signal<MisViajes>({ comoConductor: [], comoPasajero: [] });
  /** Viaje al que se está pidiendo o cancelando plaza (desactiva sus botones). */
  protected readonly busyId = signal<number | null>(null);
  /** Viaje propio cuya cancelación espera la segunda pulsación de confirmación. */
  protected readonly confirmingId = signal<number | null>(null);

  /** Evento elegido desde «Buscar viaje» (`/viajes?evento=3`). */
  protected readonly eventId = toSignalParam(this.route);

  // Buscador móvil
  protected readonly origin = signal('');
  protected readonly destination = signal('');

  // Detalle (escritorio)
  protected readonly modalId = signal<number | null>(null);
  protected readonly passengers = signal<Pasajero[] | null>(null);

  private readonly myId = computed(() => this.currentUser.user()?.idCursosUsuarios ?? null);

  private readonly requests = computed(
    () => new Map(this.mios().comoPasajero.map((p) => [p.viaje.idViaje, p])),
  );

  /** Todos los viajes próximos de los eventos activos, ordenados por salida. */
  private readonly cards = computed(() =>
    this.viajes()
      .filter((v) => v.estadoReal === 'PROGRAMADO')
      .map((v) => toTripCard(v, this.myId(), this.requests()))
      .sort((a, b) => a.timestamp - b.timestamp),
  );

  protected readonly eventName = computed(() => {
    const id = this.eventId();
    return id === null ? null : (this.cards().find((c) => c.eventId === id)?.event ?? 'Evento');
  });

  protected readonly trips = computed(() => {
    const f = this.filter();
    const id = this.eventId();
    const from = plain(this.origin());
    const to = plain(this.destination());
    return this.cards().filter(
      (t) =>
        (id === null || t.eventId === id) &&
        (f === 'all' ||
          (f === 'hoy' && t.days === 0) ||
          (f === 'manana' && t.days === 1) ||
          (f === 'semana' && t.days >= 0 && t.days <= 6)) &&
        (!from || plain(t.from).includes(from) || plain(t.meeting).includes(from)) &&
        (!to || plain(t.to).includes(to)),
    );
  });

  protected readonly modalTrip = computed(() => this.cards().find((c) => c.id === this.modalId()) ?? null);

  // ---- Mis viajes ----
  private readonly asPassenger = computed<MyTrip[]>(() =>
    this.mios()
      .comoPasajero.filter(
        (p) =>
          p.viaje.estadoReal === 'PROGRAMADO' &&
          (p.estadoSolicitud === 'ACEPTADA' || p.estadoSolicitud === 'PENDIENTE'),
      )
      .map((p) => passengerEntry(p, priceLabel(p.viaje.precio)))
      .sort((a, b) => a.timestamp - b.timestamp),
  );
  private readonly asDriver = computed<MyTrip[]>(() =>
    this.mios()
      .comoConductor.filter((v) => v.estadoReal === 'PROGRAMADO')
      .map(driverEntry)
      .sort((a, b) => a.timestamp - b.timestamp),
  );
  protected readonly myTrips = computed(() => (this.tab() === 'pasajero' ? this.asPassenger() : this.asDriver()).slice(0, 3));
  protected readonly activeCount = computed(() => this.asPassenger().length + this.asDriver().length);
  /** Resumen móvil: lo próximo que tengo, como pasajero o, si no, como conductor. */
  protected readonly next = computed(() => {
    const all = [...this.asPassenger(), ...this.asDriver()].sort((a, b) => a.timestamp - b.timestamp);
    return all[0] ?? null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.toastTimer);
      clearTimeout(this.confirmTimer);
    });
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.fetch().subscribe({
      next: () => this.state.set('ready'),
      error: () => this.state.set('error'),
    });
  }

  /** Vuelve a pedir los datos sin enseñar la pantalla de carga. */
  private refresh(): void {
    this.fetch().subscribe({ error: () => undefined });
  }

  private fetch() {
    return forkJoin({ eventos: this.eventosApi.getAll(), mios: this.viajesApi.getMios() }).pipe(
      switchMap(({ eventos, mios }) =>
        (eventos.length
          ? forkJoin(eventos.map((e) => this.viajesApi.getPorEvento(e.idEvento).pipe(catchError(() => of([] as Viaje[])))))
          : of([] as Viaje[][])
        ).pipe(
          switchMap((lists) => {
            this.mios.set(mios);
            this.viajes.set(lists.flat());
            return of(true);
          }),
        ),
      ),
      takeUntilDestroyed(this.destroyRef),
    );
  }

  // ---- Presentación ----
  protected seatsText(t: TripCard): string {
    return `${t.seatsFree}/${t.seatsTotal} plazas`;
  }

  protected mobileSeatText(t: TripCard): string {
    if (t.seatsFree === 0) return `0/${t.seatsTotal} plazas`;
    if (t.seatsFree === 1) return `¡Última plaza! (1/${t.seatsTotal})`;
    return `${t.seatsFree}/${t.seatsTotal} libres`;
  }

  protected price(t: TripCard): string {
    const fixed = this.isMobile() || !Number.isInteger(t.price);
    return (
      (t.price ?? 0).toLocaleString('es-ES', {
        minimumFractionDigits: fixed ? 2 : 0,
        maximumFractionDigits: 2,
      }) + ' €'
    );
  }

  protected initials(name: string): string {
    return initialsOf(name);
  }

  protected short(name: string): string {
    return shortName(name);
  }

  protected isFull(t: TripCard): boolean {
    return t.seatsFree === 0;
  }

  /** ¿Se puede pedir plaza? No si es mi viaje, ya tengo plaza o solicitud, o está completo. */
  protected canReserve(t: TripCard): boolean {
    return t.relation === null && !this.isFull(t);
  }

  protected reserveLabel(t: TripCard): string {
    switch (t.relation) {
      case 'own':
        return 'Es tu viaje';
      case 'accepted':
        return 'Plaza reservada';
      case 'pending':
        return 'Solicitud enviada';
      default:
        return this.isFull(t) ? 'Completo' : 'Reservar plaza';
    }
  }

  // ---- Acciones ----
  protected setFilter(f: TripFilter): void {
    this.filter.set(f);
  }

  protected clearEvent(): void {
    this.eventId.set(null);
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

  protected openModal(t: TripCard): void {
    this.modalId.set(t.id);
    this.passengers.set(null);
    this.viajesApi
      .get(t.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => this.modalId() === t.id && this.passengers.set(d.pasajeros),
        error: () => this.modalId() === t.id && this.passengers.set([]),
      });
  }

  protected closeModal(): void {
    this.modalId.set(null);
  }

  protected reserve(t: TripCard, event?: Event): void {
    event?.stopPropagation();
    if (!this.canReserve(t) || this.busyId() !== null) return;
    this.busyId.set(t.id);
    this.solicitudesApi
      .pedirPlaza(t.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.busyId.set(null);
          this.closeModal();
          if (s.estado === 'ACEPTADA') this.showToast('¡Plaza reservada!', 'check_circle');
          else this.showToast('Solicitud enviada: el conductor la revisará', 'hourglass_top');
          this.refresh();
        },
        error: (err) => {
          this.busyId.set(null);
          this.showToast(apiErrorMessage(err, 'No se pudo reservar la plaza'), 'error', true);
        },
      });
  }

  protected cancelReservation(t: TripCard): void {
    if (t.requestId === null || this.busyId() !== null) return;
    this.busyId.set(t.id);
    this.solicitudesApi
      .cancelar(t.requestId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.closeModal();
          this.showToast('Reserva cancelada', 'check_circle');
          this.refresh();
        },
        error: (err) => {
          this.busyId.set(null);
          this.showToast(apiErrorMessage(err, 'No se pudo cancelar la reserva'), 'error', true);
        },
      });
  }

  /** El conductor cancela su viaje: primera pulsación pide confirmar, la segunda (en 4 s) lo cancela. */
  protected cancelTrip(t: TripCard, event?: Event): void {
    event?.stopPropagation();
    if (t.relation !== 'own' || this.busyId() !== null) return;
    if (this.confirmingId() !== t.id) {
      this.confirmingId.set(t.id);
      clearTimeout(this.confirmTimer);
      this.confirmTimer = setTimeout(() => this.confirmingId.set(null), 4000);
      return;
    }
    clearTimeout(this.confirmTimer);
    this.confirmingId.set(null);
    this.busyId.set(t.id);
    this.viajesApi
      .cancelar(t.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.closeModal();
          this.showToast('Viaje cancelado. Hemos avisado a tus pasajeros.', 'check_circle');
          this.refresh();
        },
        error: (err) => {
          this.busyId.set(null);
          this.showToast(apiErrorMessage(err, 'No se pudo cancelar el viaje'), 'error', true);
        },
      });
  }

  protected cancelLabel(t: TripCard): string {
    if (this.busyId() === t.id) return 'Cancelando…';
    return this.confirmingId() === t.id ? '¿Seguro? Confirmar' : 'Cancelar viaje';
  }

  private showToast(text: string, icon: string, error = false): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ text, icon, error });
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}

/** `?evento=3` como señal escribible (null = todos los eventos). */
function toSignalParam(route: ActivatedRoute) {
  const raw = Number(route.snapshot.queryParamMap.get('evento'));
  return signal<number | null>(Number.isInteger(raw) && raw > 0 ? raw : null);
}
