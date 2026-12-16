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
/** Tamaño máximo del archivo elegido. */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
/** La foto se reduce a este lado máximo y se guarda como data URL (JPEG). */
const MAX_IMAGE_SIDE = 1280;
const JPEG_QUALITY = 0.8;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Formulario para publicar un evento: se guarda en la API; la foto se guarda como data URL. */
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

  protected readonly title = signal('');
  protected readonly capacity = signal('');
  protected readonly location = signal('');
  protected readonly description = signal('');
  /** Escritorio: un único campo `datetime-local`. Móvil: fecha y hora por separado. */
  protected readonly datetime = signal('');
  protected readonly date = signal('');
  protected readonly time = signal('');

  /** Foto de portada reducida, como data URL: es lo que se guarda en `imagen`. */
  protected readonly coverPreview = signal<string | null>(null);

  protected readonly descriptionLength = computed(() => this.description().length);
  protected readonly descriptionWarn = computed(() => this.descriptionLength() >= WARN_DESCRIPTION);

  /** Escritorio: «Cargando…» → mensaje de éxito. Móvil: «Publicando…» → «¡Evento publicado!». */
  protected readonly submitState = signal<'idle' | 'loading' | 'done'>('idle');
  /** Móvil: el título vacío se marca unos instantes en rojo. */
  protected readonly titleError = signal(false);
  /** Error de validación o de la API. */
  protected readonly error = signal<string | null>(null);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected onCoverFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      this.error.set('La foto debe ser PNG, JPG o WEBP.');
      input.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.error.set('La foto no puede superar los 10 MB.');
      input.value = '';
      return;
    }
    this.error.set(null);
    this.shrink(file).then(
      (dataUrl) => this.coverPreview.set(dataUrl),
      () => {
        input.value = '';
        this.error.set('No se pudo leer la foto. Prueba con otra.');
      },
    );
  }

  protected removeCover(input: HTMLInputElement): void {
    input.value = '';
    this.coverPreview.set(null);
  }

  /** Reduce la foto y la devuelve como data URL JPEG. */
  private async shrink(file: File): Promise<string> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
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
    const capacity = Number(this.capacity());
    const place = this.location().trim();
    const dto: EventoCreate = {
      nombre: this.title().trim(),
      descripcion: this.description().trim(),
      fechaHora: dateTime.length === 16 ? `${dateTime}:00` : dateTime,
      lugar: place,
      // El diseño solo pide «Lugar»; la API exige también una dirección.
      direccion: place,
      imagen: this.coverPreview(),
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
