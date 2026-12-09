import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { EVENTS, EventItem, FEATURED, SAMPLE_ATTENDEES } from './eventos.data';
import { EVENT_IMG } from './eventos.images';

/** Listado de eventos del campus. Solo diseño: datos de ejemplo, sin backend. */
@Component({
  selector: 'app-eventos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './eventos.html',
  styleUrl: './eventos.css',
  host: { '(document:keydown.escape)': 'closeModal()' },
})
export class Eventos {
  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly img = EVENT_IMG;
  protected readonly featured = FEATURED;
  protected readonly sampleAttendees = SAMPLE_ATTENDEES;

  protected readonly query = signal('');
  protected readonly modalEvent = signal<EventItem | null>(null);
  /** Eventos a los que el usuario está apuntado. */
  private readonly attending = signal(
    new Set([FEATURED, ...EVENTS].filter((e) => e.attendingInitially).map((e) => e.id)),
  );

  /** Escritorio: todos los eventos que coinciden con la búsqueda. */
  protected readonly events = computed(() => this.filter(EVENTS));
  /** Móvil: solo los eventos que muestra el diseño móvil. */
  protected readonly mobileEvents = computed(() => this.filter(EVENTS.filter((e) => e.mobile)));

  private filter(list: EventItem[]): EventItem[] {
    const q = this.query().trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q),
    );
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected isAttending(e: EventItem): boolean {
    return this.attending().has(e.id);
  }

  protected toggleAttend(e: EventItem, event?: Event): void {
    event?.stopPropagation();
    this.attending.update((set) => {
      const next = new Set(set);
      if (!next.delete(e.id)) next.add(e.id);
      return next;
    });
  }

  /** Asistentes totales, sumando o restando al propio usuario según su estado. */
  protected count(e: EventItem): number {
    const delta = Number(this.isAttending(e)) - Number(e.attendingInitially);
    return e.attendees + delta;
  }

  protected resultsLabel(n: number): string {
    return `Mostrando ${n} ${n === 1 ? 'evento' : 'eventos'}`;
  }

  protected openModal(e: EventItem): void {
    this.modalEvent.set(e);
  }

  protected closeModal(): void {
    this.modalEvent.set(null);
  }

  protected modalCover(e: EventItem): string | null {
    return e.id === FEATURED.id ? EVENT_IMG.featured : null;
  }
}
