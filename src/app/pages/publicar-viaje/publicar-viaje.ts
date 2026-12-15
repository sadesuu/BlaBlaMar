import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { Caracteristica, Evento, ViajeCreate } from '../../core/api/models';
import { PerfilService } from '../../core/api/perfil.service';
import { ViajesService } from '../../core/api/viajes.service';
import { CurrentUser } from '../../core/auth/current-user';
import { featureIcon, initialsOf, monthOf, parseApiDate } from '../../core/format';
import { Viewport } from '../../core/viewport';
import { shortName } from '../viajes/viajes.model';

const SUGGESTED_PRICE = 2;
const MIN_SEATS = 0;
const MAX_SEATS = 8;
const MAX_NOTES = 500;

type LoadState = 'loading' | 'ready' | 'error';

/** Formulario para publicar un viaje a un evento activo. */
@Component({
  selector: 'app-publicar-viaje',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './publicar-viaje.html',
  styleUrl: './publicar-viaje.css',
  host: { '(document:keydown.escape)': 'closeDialog()' },
})
export class PublicarViaje {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly eventosApi = inject(EventosService);
  private readonly viajesApi = inject(ViajesService);
  private readonly perfilApi = inject(PerfilService);
  private readonly currentUser = inject(CurrentUser);
  protected readonly isMobile = inject(Viewport).isMobile;

  /** Ocho iconos de asiento, en dos filas de cuatro. */
  protected readonly seatSlots = Array.from({ length: MAX_SEATS }, (_, i) => i);
  protected readonly minSeats = MIN_SEATS;
  protected readonly maxSeats = MAX_SEATS;
  protected readonly maxNotes = MAX_NOTES;
  protected readonly today = new Date().toISOString().slice(0, 10);

  // ---- Datos de la API ----
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly eventos = signal<Evento[]>([]);
  /** Eventos a los que estoy apuntada (o que he creado): la API lo exige para publicar. */
  private readonly attending = signal<ReadonlySet<number>>(new Set());
  protected readonly features = signal<(Caracteristica & { icon: string })[]>([]);

  // ---- Estado del formulario ----
  protected readonly eventId = signal<number | null>(null);
  protected readonly origin = signal('');
  protected readonly destination = signal('');
  private destinationTouched = false;
  protected readonly stopOpen = signal(false);
  protected readonly stop = signal('');

  protected readonly date = signal('');
  protected readonly departure = signal('');
  protected readonly arrival = signal('');

  protected readonly seats = signal(3);
  /** Texto del campo de precio, tal cual lo escribe la persona. */
  protected readonly priceText = signal(this.isMobile() ? '2,00 €' : '2.00');
  protected readonly price = computed(() => {
    const n = parseFloat(this.priceText().replace(/[^\d.,]/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  });

  protected readonly activePrefs = signal<ReadonlySet<number>>(new Set());
  protected readonly notes = signal('');
  protected readonly notesLength = computed(() => this.notes().length);

  /** Estado del envío: móvil muestra «Publicando…» → «¡Viaje publicado!»; escritorio abre el diálogo. */
  protected readonly submitState = signal<'idle' | 'loading' | 'done'>('idle');
  protected readonly dialogOpen = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly joining = signal(false);

  // ---- Derivados ----
  protected readonly event = computed(() => this.eventos().find((e) => e.idEvento === this.eventId()) ?? null);
  protected readonly eventName = computed(() => this.event()?.nombre ?? '');
  /** Hay evento elegido pero no estoy apuntada: hay que apuntarse antes de publicar. */
  protected readonly needsJoin = computed(() => {
    const id = this.eventId();
    return id !== null && !this.attending().has(id);
  });
  protected readonly driverName = computed(() => {
    const u = this.currentUser.user();
    const name = [u?.nombre, u?.apellidos].filter(Boolean).join(' ');
    return name ? shortName(name) : 'Tú';
  });
  protected readonly userImage = this.currentUser.image;
  protected readonly userInitials = computed(() => this.currentUser.initials() || initialsOf(this.driverName()));

  protected readonly tripMinutes = computed(() => {
    const [dh, dm] = this.departure().split(':').map(Number);
    const [ah, am] = this.arrival().split(':').map(Number);
    if ([dh, dm, ah, am].some((n) => !Number.isFinite(n))) return null;
    const mins = ah * 60 + am - (dh * 60 + dm);
    return mins > 0 ? mins : null;
  });

  // ---- Resumen en vivo (escritorio) ----
  protected readonly previewPrice = computed(() => `${this.price().toFixed(2)} €`);
  protected readonly previewDate = computed(() => {
    const [y, m, d] = this.date().split('-');
    return y && m && d ? `${d}/${m}/${y}` : '--/--/----';
  });
  protected readonly previewSeats = computed(() => `${this.seats()} ${this.seats() === 1 ? 'plaza' : 'plazas'}`);
  protected readonly previewDestination = computed(() => this.destination().trim() || 'Destino');
  protected readonly previewOrigin = computed(() => this.origin().trim() || 'Origen');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadState.set('loading');
    forkJoin({
      eventos: this.eventosApi.getAll(),
      mios: this.eventosApi.getMios(),
      caracteristicas: this.perfilApi.getCaracteristicas(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ eventos, mios, caracteristicas }) => {
          this.eventos.set(eventos);
          this.attending.set(new Set([...mios.asisto, ...mios.creados].map((e) => e.idEvento)));
          this.features.set(caracteristicas.map((c) => ({ ...c, icon: featureIcon(c) })));
          this.loadState.set('ready');
          const wanted = Number(this.route.snapshot.queryParamMap.get('evento'));
          if (eventos.some((e) => e.idEvento === wanted)) this.pickEvent(wanted);
        },
        error: () => this.loadState.set('error'),
      });
  }

  // ---- Manejadores ----
  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }

  /** «Hackathon · 25 dic». */
  protected eventLabel(e: Evento): string {
    const d = parseApiDate(e.fechaHora);
    return `${e.nombre} · ${d.getDate()} ${monthOf(d).toLowerCase()}`;
  }

  protected selectEvent(event: Event): void {
    const id = Number(this.value(event));
    this.pickEvent(Number.isInteger(id) && id > 0 ? id : null);
  }

  private pickEvent(id: number | null): void {
    this.eventId.set(id);
    this.error.set(null);
    const e = this.eventos().find((x) => x.idEvento === id);
    if (!e) return;
    // Destino y fecha se proponen a partir del evento, sin pisar lo que la persona ya escribió.
    if (!this.destinationTouched) {
      this.destination.set(e.direccion && e.direccion !== e.lugar ? `${e.lugar} - ${e.direccion}` : e.lugar);
    }
    if (!this.date()) this.date.set(e.fechaHora.slice(0, 10));
  }

  protected setDestination(value: string): void {
    this.destinationTouched = true;
    this.destination.set(value);
  }

  protected join(): void {
    const id = this.eventId();
    if (id === null || this.joining()) return;
    this.joining.set(true);
    this.eventosApi
      .asistir(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.joining.set(false);
          this.attending.update((s) => new Set(s).add(id));
          this.error.set(null);
        },
        error: (err) => {
          this.joining.set(false);
          this.error.set(apiErrorMessage(err, 'No se pudo apuntarte al evento'));
        },
      });
  }

  protected swapRoute(): void {
    const o = this.origin();
    this.destinationTouched = true;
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

  protected isPrefActive(id: number): boolean {
    return this.activePrefs().has(id);
  }

  protected togglePref(id: number): void {
    this.activePrefs.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  /** Primer problema del formulario, o null si se puede enviar. */
  private validate(): string | null {
    if (this.eventId() === null) return 'Elige el evento al que vas.';
    if (this.needsJoin()) return 'Apúntate al evento para poder publicar un viaje.';
    if (!this.origin().trim()) return 'Indica el punto de salida.';
    if (!this.destination().trim()) return 'Indica el punto de destino.';
    if (!this.date()) return 'Indica la fecha del viaje.';
    if (!this.departure()) return 'Indica la hora de salida.';
    if (new Date(`${this.date()}T${this.departure()}:00`).getTime() <= Date.now()) {
      return 'La salida tiene que ser en el futuro.';
    }
    if (this.arrival() && this.arrival() <= this.departure()) return 'La llegada tiene que ser posterior a la salida.';
    if (this.seats() < 1) return 'Ofrece al menos 1 plaza.';
    if (this.price() < 0 || this.price() > 9999) return 'La aportación no es válida.';
    if (this.notes().length > MAX_NOTES) return `Las notas no pueden pasar de ${MAX_NOTES} caracteres.`;
    return null;
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.submitState() !== 'idle') return;

    const problem = this.validate();
    this.error.set(problem);
    if (problem) return;

    const dto: ViajeCreate = {
      fechaHoraSalida: `${this.date()}T${this.departure()}:00`,
      fechaHoraLlegadaEstimada: this.arrival() ? `${this.date()}T${this.arrival()}:00` : null,
      plazasTotales: this.seats(),
      puntoSalida: this.origin().trim(),
      puntoRecogida: this.stop().trim() || null,
      puntoLlegada: this.destination().trim(),
      descripcion: this.notes().trim() || null,
      precio: this.price() > 0 ? this.price() : null,
      caracteristicas: [...this.activePrefs()],
    };

    this.submitState.set('loading');
    this.viajesApi
      .crear(this.eventId()!, dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitState.set('done');
          if (this.isMobile()) this.later(() => void this.router.navigate(['/mis-viajes']), 900);
          else this.dialogOpen.set(true);
        },
        error: (err) => {
          this.submitState.set('idle');
          this.error.set(apiErrorMessage(err, 'No se pudo publicar el viaje. Inténtalo de nuevo.'));
        },
      });
  }

  /** `setTimeout` que se cancela al salir de la pantalla. */
  private later(fn: () => void, ms: number): void {
    const id = setTimeout(fn, ms);
    this.destroyRef.onDestroy(() => clearTimeout(id));
  }

  protected closeDialog(): void {
    if (this.submitState() === 'done') this.viewPublished();
    else this.dialogOpen.set(false);
  }

  protected viewPublished(): void {
    this.dialogOpen.set(false);
    void this.router.navigate(['/mis-viajes']);
  }

  protected cancel(): void {
    void this.router.navigate(['/viajes']);
  }
}
