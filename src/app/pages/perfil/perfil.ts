import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { UsuarioActual } from '../../core/api/models';
import { PerfilService } from '../../core/api/perfil.service';
import { SolicitudesService } from '../../core/api/solicitudes.service';
import { ViajesService } from '../../core/api/viajes.service';
import { AuthService } from '../../core/auth/auth.service';
import { initialsOf } from '../../core/format';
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
})
export class Perfil {
  private readonly auth = inject(AuthService);
  private readonly perfilApi = inject(PerfilService);
  private readonly viajesApi = inject(ViajesService);
  private readonly eventosApi = inject(EventosService);
  private readonly solicitudesApi = inject(SolicitudesService);
  private readonly destroyRef = inject(DestroyRef);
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

  // Aviso (toast)
  protected readonly toastOpen = signal(false);
  protected readonly toastTitle = signal('');
  protected readonly toastMessage = signal('');
  protected readonly toastError = signal(false);
  private toastTimer: ReturnType<typeof setTimeout> | undefined;
  private confirmTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.toastTimer);
      clearTimeout(this.confirmTimer);
    });
    this.load();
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
          this.created.set(eventos.creados.map(toEventItem));
          this.attended.set(eventos.asisto.map(toEventItem));
          this.state.set('ready');
        },
        error: () => {
          if (!silent) this.state.set('error');
        },
      });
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
