import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { Solicitud, SolicitudesViaje, UsuarioActual, Viaje } from '../../core/api/models';
import { PerfilService } from '../../core/api/perfil.service';
import { SolicitudesService } from '../../core/api/solicitudes.service';
import { ViajesService } from '../../core/api/viajes.service';
import { AuthService } from '../../core/auth/auth.service';
import { initialsOf, relativeDay, timeOf } from '../../core/format';
import { Viewport } from '../../core/viewport';
import { EventItem, toEventItem } from '../eventos/eventos.model';
import { TripItem, driverTrip, isHistory, isUpcoming, passengerTrip } from './perfil.model';

export type PerfilTab = 'viajes' | 'eventos' | 'ajustes';
type LoadState = 'loading' | 'ready' | 'error';

const TOAST_MS = 3200;
/** Tiempo que espera la segunda pulsación de una acción destructiva. */
const CONFIRM_MS = 4000;
const HISTORY_LIMIT = 5;

/** Perfil de la persona usuaria: sus datos, viajes y eventos, desde la API. */
@Component({
  selector: 'app-perfil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
  host: { '(document:keydown.escape)': 'closeRequests()' },
})
export class Perfil {
  private readonly auth = inject(AuthService);
  private readonly perfilApi = inject(PerfilService);
  private readonly viajesApi = inject(ViajesService);
  private readonly eventosApi = inject(EventosService);
  private readonly solicitudesApi = inject(SolicitudesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly isMobile = inject(Viewport).isMobile;

  /** Pestaña inicial; llega desde los datos de la ruta (`/mis-viajes`, `/mis-eventos`). */
  readonly tab = input<PerfilTab>('viajes');
  private readonly picked = signal<PerfilTab | null>(null);
  protected readonly activeTab = computed(() => this.picked() ?? this.tab());

  protected readonly state = signal<LoadState>('loading');
  protected readonly user = signal<UsuarioActual | null>(null);
  private readonly trips = signal<TripItem[]>([]);
  private readonly created = signal<EventItem[]>([]);
  private readonly attended = signal<EventItem[]>([]);

  protected readonly fullName = computed(() => {
    const u = this.user();
    return [u?.nombre, u?.apellidos].filter(Boolean).join(' ') || 'Tu perfil';
  });
  protected readonly initials = computed(() => initialsOf(this.fullName()));

  /** Viajes próximos, del más cercano al más lejano. */
  protected readonly upcoming = computed(() =>
    this.trips()
      .filter(isUpcoming)
      .sort((a, b) => a.timestamp - b.timestamp),
  );
  protected readonly upcomingDriver = computed(() => this.upcoming().filter((t) => t.role === 'driver'));
  protected readonly upcomingPassenger = computed(() => this.upcoming().filter((t) => t.role === 'passenger'));
  protected readonly history = computed(() =>
    this.trips()
      .filter(isHistory)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, HISTORY_LIMIT),
  );
  protected readonly upcomingCount = computed(() => this.upcoming().length);

  /** Eventos que organizo (solo los vigentes). */
  protected readonly createdEvents = computed(() => this.created().filter((e) => e.status === 'PUBLICADO'));
  /** Eventos a los que voy, sin repetir los que organizo yo. */
  protected readonly attendedEvents = computed(() => {
    const mine = new Set(this.created().map((e) => e.id));
    return this.attended().filter((e) => e.status === 'PUBLICADO' && !mine.has(e.id));
  });
  protected readonly eventsCount = computed(() => this.createdEvents().length + this.attendedEvents().length);

  /** Vista detallada de los viajes próximos (botón «Próximos» del escritorio). */
  protected readonly detailed = signal(false);

  /** Acción destructiva a la espera de confirmación («trip-3», «event-7»). */
  protected readonly confirming = signal<string | null>(null);
  /** Acción en curso. */
  protected readonly busy = signal<string | null>(null);

  // Solicitudes de plaza de mis viajes (conductor)
  /** Solicitudes pendientes por viaje, para el contador del botón. */
  private readonly pending = signal<Record<number, number>>({});
  /** Viaje cuyas solicitudes se están viendo (null = panel cerrado). */
  protected readonly requestsTrip = signal<TripItem | null>(null);
  protected readonly requests = signal<SolicitudesViaje | null>(null);
  protected readonly requestsState = signal<LoadState>('loading');

  // Aviso (toast)
  protected readonly toastOpen = signal(false);
  protected readonly toastTitle = signal('');
  protected readonly toastMessage = signal('');
  protected readonly toastError = signal(false);
  private toastTimer: ReturnType<typeof setTimeout> | undefined;
  private confirmTimer: ReturnType<typeof setTimeout> | undefined;

  /** `?solicitudes=7`: abrir las solicitudes del viaje 7 (llega desde una notificación). */
  private readonly wantedRequests = toSignal(
    this.route.queryParamMap.pipe(map((p) => Number(p.get('solicitudes')) || null)),
    { initialValue: null },
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.toastTimer);
      clearTimeout(this.confirmTimer);
    });
    this.load();

    effect(() => {
      const id = this.wantedRequests();
      if (id === null || this.state() !== 'ready') return;
      const trip = this.trips().find((t) => t.role === 'driver' && t.id === id);
      untracked(() => {
        if (trip) this.openRequests(trip);
        // Se quita el parámetro para que cerrar el panel no lo vuelva a abrir.
        void this.router.navigate([], { queryParams: { solicitudes: null }, queryParamsHandling: 'merge', replaceUrl: true });
      });
    });
  }

  protected load(silent = false): void {
    if (!silent) this.state.set('loading');
    forkJoin({
      yo: this.perfilApi.yo(),
      viajes: this.viajesApi.getMios(),
      eventos: this.eventosApi.getMios(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ yo, viajes, eventos }) => {
          this.user.set(yo);
          this.trips.set([...viajes.comoConductor.map(driverTrip), ...viajes.comoPasajero.map(passengerTrip)]);
          this.loadPending(viajes.comoConductor);
          this.created.set(eventos.creados.map(toEventItem));
          this.attended.set(eventos.asisto.map(toEventItem));
          this.state.set('ready');
        },
        error: () => {
          if (!silent) this.state.set('error');
        },
      });
  }

  /** Cuenta las solicitudes pendientes de mis viajes próximos. Un fallo solo oculta el contador. */
  private loadPending(drivers: Viaje[]): void {
    const upcoming = drivers.filter((v) => v.estadoReal === 'PROGRAMADO');
    if (!upcoming.length) {
      this.pending.set({});
      return;
    }
    forkJoin(
      upcoming.map((v) =>
        this.solicitudesApi.getDeViaje(v.idViaje).pipe(
          map((r) => [v.idViaje, r.pendientes.length] as const),
          catchError(() => of([v.idViaje, 0] as const)),
        ),
      ),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((entries) => this.pending.set(Object.fromEntries(entries)));
  }

  protected pendingFor(t: TripItem): number {
    return this.pending()[t.id] ?? 0;
  }

  protected selectTab(tab: PerfilTab): void {
    this.picked.set(tab);
  }

  protected toggleDetailed(): void {
    this.detailed.update((v) => !v);
  }

  protected isBusy(key: string): boolean {
    return this.busy() === key;
  }

  /** Cancela mi reserva como pasajero. */
  protected cancelReservation(t: TripItem): void {
    if (t.requestId === null) return;
    const key = `req-${t.requestId}`;
    if (this.busy()) return;
    this.busy.set(key);
    this.solicitudesApi
      .cancelar(t.requestId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(null);
          this.trips.update((list) =>
            list.map((x) => (x.role === 'passenger' && x.requestId === t.requestId ? { ...x, requestState: 'CANCELADA' } : x)),
          );
          this.showToast('Reserva cancelada', `Hemos avisado a ${t.driverShort} de que ya no viajas en su viaje.`);
        },
        error: (err: unknown) => this.fail(err, 'No se pudo cancelar la reserva.'),
      });
  }

  /** Cancela un viaje que conduzco (pide confirmar con una segunda pulsación). */
  protected cancelTrip(t: TripItem): void {
    this.confirmThen(`trip-${t.id}`, () => {
      this.viajesApi
        .cancelar(t.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.busy.set(null);
            this.trips.update((list) =>
              list.map((x) => (x.role === 'driver' && x.id === t.id ? { ...x, status: 'CANCELADO' } : x)),
            );
            this.showToast('Viaje cancelado', 'Hemos avisado a tus pasajeros.');
          },
          error: (err: unknown) => this.fail(err, 'No se pudo cancelar el viaje.'),
        });
    });
  }

  /** Cancela un evento que organizo (también cancela sus viajes). */
  protected cancelEvent(e: EventItem): void {
    this.confirmThen(`event-${e.id}`, () => {
      this.eventosApi
        .cancelar(e.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.busy.set(null);
            this.created.update((list) => list.map((x) => (x.id === e.id ? { ...x, status: 'CANCELADO' } : x)));
            this.showToast('Evento cancelado', 'Se han cancelado también sus viajes y se ha avisado a los asistentes.');
            this.load(true); // los viajes del evento han cambiado
          },
          error: (err: unknown) => this.fail(err, 'No se pudo cancelar el evento.'),
        });
    });
  }

  // ---- Solicitudes de plaza (soy el conductor) ----
  protected openRequests(t: TripItem): void {
    this.requestsTrip.set(t);
    this.requests.set(null);
    this.fetchRequests(t);
  }

  protected closeRequests(): void {
    this.requestsTrip.set(null);
  }

  protected retryRequests(): void {
    const t = this.requestsTrip();
    if (t) this.fetchRequests(t);
  }

  private fetchRequests(t: TripItem): void {
    this.requestsState.set('loading');
    this.solicitudesApi
      .getDeViaje(t.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          if (this.requestsTrip()?.id !== t.id) return;
          this.requests.set(r);
          this.requestsState.set('ready');
        },
        error: () => this.requestsTrip()?.id === t.id && this.requestsState.set('error'),
      });
  }

  /** El conductor acepta o rechaza a quien espera plaza. */
  protected answerRequest(s: Solicitud, accept: boolean): void {
    const t = this.requestsTrip();
    if (!t || this.busy()) return;
    this.busy.set(`sol-${s.idSolicitud}`);
    const call = accept ? this.solicitudesApi.aceptar(s.idSolicitud) : this.solicitudesApi.rechazar(s.idSolicitud);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.busy.set(null);
        const name = s.nombrePasajero.split(/\s+/)[0];
        this.showToast(
          accept ? 'Pasajero aceptado' : 'Solicitud rechazada',
          accept ? `${name} viaja contigo. Le hemos avisado.` : `Le hemos avisado a ${name}.`,
        );
        this.fetchRequests(t);
        this.load(true); // plazas ocupadas y contadores
      },
      error: (err: unknown) => {
        this.busy.set(null);
        this.showToast('No se pudo completar', apiErrorMessage(err, 'No se pudo responder a la solicitud.'), true);
        this.fetchRequests(t); // por si otra acción ya la había cambiado
      },
    });
  }

  protected initialsOf(name: string): string {
    return initialsOf(name);
  }

  /** «Hoy · 10:15» o «Vie 12 dic · 10:15». */
  protected requestedAt(s: Solicitud): string {
    const d = new Date(s.fechaSolicitud); // el servidor la guarda en UTC («…Z»): se pasa a la hora local
    return `${relativeDay(d)} · ${timeOf(d)}`;
  }

  protected editProfile(): void {
    if (this.isMobile()) {
      this.showToast('Editar perfil', 'Tus datos los gestiona Tajamar. Aquí solo se pueden consultar.');
      return;
    }
    this.selectTab('ajustes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected logout(): void {
    this.auth.logout();
  }

  /** Primera pulsación: pide confirmar. Segunda (en 4 s): ejecuta. */
  private confirmThen(key: string, run: () => void): void {
    if (this.busy()) return;
    if (this.confirming() !== key) {
      this.confirming.set(key);
      clearTimeout(this.confirmTimer);
      this.confirmTimer = setTimeout(() => this.confirming.set(null), CONFIRM_MS);
      return;
    }
    clearTimeout(this.confirmTimer);
    this.confirming.set(null);
    this.busy.set(key);
    run();
  }

  private fail(err: unknown, fallback: string): void {
    this.busy.set(null);
    this.showToast('No se pudo completar', apiErrorMessage(err, fallback), true);
  }

  private showToast(title: string, message: string, error = false): void {
    clearTimeout(this.toastTimer);
    this.toastTitle.set(title);
    this.toastMessage.set(message);
    this.toastError.set(error);
    this.toastOpen.set(true);
    this.toastTimer = setTimeout(() => this.toastOpen.set(false), TOAST_MS);
  }
}
