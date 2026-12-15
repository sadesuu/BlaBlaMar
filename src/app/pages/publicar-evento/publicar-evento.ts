import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/api/api-error';
import { EventosService } from '../../core/api/eventos.service';
import { EventoCreate } from '../../core/api/models';
import { Viewport } from '../../core/viewport';

const MAX_DESCRIPTION = 500;
/** A partir de aquí el contador del móvil se pone en rojo. */
const WARN_DESCRIPTION = 480;
/** Límite de la API para la URL de la imagen. */
const MAX_IMAGE_URL = 600;

/** Formulario para publicar un evento: se guarda en la API, con la imagen como URL. */
@Component({
  selector: 'app-publicar-evento',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './publicar-evento.html',
  styleUrl: './publicar-evento.css',
})
export class PublicarEvento {
  private readonly router = inject(Router);
  private readonly api = inject(EventosService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly maxDescription = MAX_DESCRIPTION;
  protected readonly maxImageUrl = MAX_IMAGE_URL;

  protected readonly title = signal('');
  protected readonly capacity = signal('');
  protected readonly location = signal('');
  protected readonly description = signal('');
  /** Escritorio: un único campo `datetime-local`. Móvil: fecha y hora por separado. */
  protected readonly datetime = signal('');
  protected readonly date = signal('');
  protected readonly time = signal('');

  /** URL de la imagen de portada (la API guarda un texto, no el archivo). */
  protected readonly coverUrl = signal('');
  /** La imagen de la URL no se pudo cargar. */
  protected readonly coverBroken = signal(false);

  protected readonly descriptionLength = computed(() => this.description().length);
  protected readonly descriptionWarn = computed(() => this.descriptionLength() >= WARN_DESCRIPTION);

  /** URL válida (http/https) o vacía. */
  protected readonly coverValid = computed(() => {
    const url = this.coverUrl().trim();
    return !url || (/^https?:\/\/\S+$/i.test(url) && url.length <= MAX_IMAGE_URL);
  });
  /** Vista previa: solo con una URL válida. */
  protected readonly coverPreview = computed(() => {
    const url = this.coverUrl().trim();
    return url && this.coverValid() ? url : null;
  });

  /** Escritorio: «Cargando…» → mensaje de éxito. Móvil: «Publicando…» → «¡Evento publicado!». */
  protected readonly submitState = signal<'idle' | 'loading' | 'done'>('idle');
  /** Móvil: el título vacío se marca unos instantes en rojo. */
  protected readonly titleError = signal(false);
  /** Error de validación o de la API. */
  protected readonly error = signal<string | null>(null);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected onCoverUrl(event: Event): void {
    this.coverUrl.set(this.value(event));
    this.coverBroken.set(false);
    this.error.set(null);
  }

  // ---- Envío ----
  protected submitDesktop(event: Event, form: HTMLFormElement): void {
    event.preventDefault();
    if (this.submitState() !== 'idle') return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    this.send(this.datetime(), 1400);
  }

  protected publishMobile(titleInput: HTMLInputElement): void {
    if (this.submitState() !== 'idle') return;
    if (!this.title().trim()) {
      titleInput.focus();
      this.titleError.set(true);
      this.later(() => this.titleError.set(false), 1500);
      return;
    }
    if (!this.date() || !this.time() || !this.location().trim() || !this.description().trim()) {
      this.error.set('Completa la fecha, la hora, el lugar y la descripción.');
      return;
    }
    this.send(`${this.date()}T${this.time()}`, 1000);
  }

  private send(dateTime: string, redirectMs: number): void {
    if (!this.coverValid()) {
      this.error.set('La imagen debe ser una URL que empiece por http:// o https://');
      return;
    }
    const capacity = Number(this.capacity());
    const place = this.location().trim();
    const dto: EventoCreate = {
      nombre: this.title().trim(),
      descripcion: this.description().trim(),
      fechaHora: dateTime.length === 16 ? `${dateTime}:00` : dateTime,
      lugar: place,
      // El diseño solo pide «Lugar»; la API exige también una dirección.
      direccion: place,
      imagen: this.coverUrl().trim() || null,
      aforo: this.capacity().trim() && capacity > 0 ? capacity : null,
    };

    this.error.set(null);
    this.submitState.set('loading');
    this.api
      .crear(dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitState.set('done');
          this.later(() => void this.router.navigate(['/eventos']), redirectMs);
        },
        error: (err: unknown) => {
          this.submitState.set('idle');
          this.error.set(apiErrorMessage(err, 'No se pudo publicar el evento. Inténtalo de nuevo.'));
        },
      });
  }

  protected cancel(): void {
    void this.router.navigate(['/eventos']);
  }

  /** `setTimeout` que se cancela al salir de la pantalla. */
  private later(fn: () => void, ms: number): void {
    const id = setTimeout(fn, ms);
    this.destroyRef.onDestroy(() => clearTimeout(id));
  }
}
