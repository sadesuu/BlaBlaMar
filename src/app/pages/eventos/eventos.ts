import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { Viewport } from '../../core/viewport';
import { EventItem, toEventItem } from './eventos.model';

type LoadState = 'loading' | 'ready' | 'error';

/** Minúsculas y sin tildes, para buscar «padel» y encontrar «Pádel». */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

interface Toast {
  text: string;
  icon: string;
  error: boolean;
}

/** Listado de eventos del campus, con datos de la API. */
@Component({
  selector: 'app-eventos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './eventos.html',
  styleUrl: './eventos.css',
  host: { '(document:keydown.escape)': 'closeModal()' },
})
export class Eventos {
  private readonly api = inject(EventosService);
  private readonly destroyRef = inject(DestroyRef);
  private toastTimer?: ReturnType<typeof setTimeout>;

  protected readonly isMobile = inject(Viewport).isMobile;

  protected readonly state = signal<LoadState>('loading');
  protected readonly query = signal('');
  protected readonly toast = signal<Toast | null>(null);

  /** Todos los eventos publicados, del más próximo al más lejano. */
  private readonly all = signal<EventItem[]>([]);
  /** Ids de los eventos a los que estoy apuntado. */
  private readonly attending = signal<ReadonlySet<number>>(new Set());
  /** Ids con una petición de asistencia en curso. */
  private readonly busy = signal<ReadonlySet<number>>(new Set());
  /** Eventos cuya imagen no carga: se tratan como si no tuvieran. */
  private readonly brokenCovers = signal<ReadonlySet<number>>(new Set());
  private readonly modalId = signal<number | null>(null);

  private readonly items = computed(() =>
    this.all().map((e) => (this.brokenCovers().has(e.id) ? { ...e, cover: null } : e)),
  );

  /** El más próximo es el destacado. */
  protected readonly featured = computed(() => this.items()[0] ?? null);
  /** El resto, filtrados por la búsqueda. */
  protected readonly events = computed(() => this.filter(this.items().slice(1)));
  protected readonly modalEvent = computed(() => this.items().find((e) => e.id === this.modalId()) ?? null);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    forkJoin({
      eventos: this.api.getAll(),
      // Si falla, la lista se ve igual pero sin saber a cuáles estoy apuntado.
      mios: this.api.getMios().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ eventos, mios }) => {
          this.all.set(eventos.map(toEventItem));
          this.attending.set(new Set((mios?.asisto ?? []).map((e) => e.idEvento)));
          this.state.set('ready');
        },
        error: () => this.state.set('error'),
      });
  }

  private filter(list: EventItem[]): EventItem[] {
    const q = plain(this.query());
    if (!q) return list;
    return list.filter((e) => plain(`${e.title} ${e.location} ${e.organizer}`).includes(q));
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected isAttending(e: EventItem): boolean {
    return this.attending().has(e.id);
  }

  protected isBusy(e: EventItem): boolean {
    return this.busy().has(e.id);
  }

  protected toggleAttend(e: EventItem, event?: Event): void {
    event?.stopPropagation();
    if (this.isBusy(e)) return;

    const joining = !this.isAttending(e);
    this.busy.update((s) => new Set(s).add(e.id));

    (joining ? this.api.asistir(e.id) : this.api.desapuntarse(e.id))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.busy.update((s) => {
            const next = new Set(s);
            next.delete(e.id);
            return next;
          });
          const item = toEventItem(updated);
          this.all.update((list) => list.map((x) => (x.id === item.id ? item : x)));
          this.attending.update((s) => {
            const next = new Set(s);
            if (joining) next.add(e.id);
            else next.delete(e.id);
            return next;
          });
          this.showToast(joining ? '¡Te has apuntado al evento!' : 'Has dejado de asistir', 'check_circle');
        },
        error: (err: unknown) => {
          this.busy.update((s) => {
            const next = new Set(s);
            next.delete(e.id);
            return next;
          });
          this.showToast(
            apiErrorMessage(err, joining ? 'No se pudo apuntar al evento.' : 'No se pudo cancelar la asistencia.'),
            'error',
            true,
          );
        },
      });
  }

  protected resultsLabel(n: number): string {
    return `Mostrando ${n} ${n === 1 ? 'evento' : 'eventos'}`;
  }

  protected coverFailed(e: EventItem): void {
    this.brokenCovers.update((s) => new Set(s).add(e.id));
  }

  protected openModal(e: EventItem): void {
    this.modalId.set(e.id);
  }

  protected closeModal(): void {
    this.modalId.set(null);
  }

  private showToast(text: string, icon: string, error = false): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ text, icon, error });
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}
