import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Viewport } from '../../core/viewport';

const MAX_DESCRIPTION = 500;
/** A partir de aquí el contador del móvil se pone en rojo. */
const WARN_DESCRIPTION = 480;

/** Formulario para publicar un evento. Solo diseño: sin backend (la portada solo se previsualiza). */
@Component({
  selector: 'app-publicar-evento',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './publicar-evento.html',
  styleUrl: './publicar-evento.css',
})
export class PublicarEvento {
  private readonly router = inject(Router);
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

  /** Portada elegida (data URL para previsualizar) y nombre del archivo. */
  protected readonly coverSrc = signal<string | null>(null);
  protected readonly coverName = signal('');
  protected readonly dragging = signal(false);

  protected readonly descriptionLength = computed(() => this.description().length);
  protected readonly descriptionWarn = computed(() => this.descriptionLength() >= WARN_DESCRIPTION);

  /** Escritorio: «Cargando…» → mensaje de éxito. Móvil: «Publicando…» → «¡Evento publicado!». */
  protected readonly submitState = signal<'idle' | 'loading' | 'done'>('idle');
  /** Móvil: el título vacío se marca unos instantes en rojo. */
  protected readonly titleError = signal(false);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  // ---- Portada ----
  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.readCover(input.files?.[0]);
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDragLeave(): void {
    this.dragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.readCover(event.dataTransfer?.files?.[0]);
  }

  private readCover(file: File | undefined): void {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.coverSrc.set(reader.result as string);
      this.coverName.set(file.name);
    };
    reader.readAsDataURL(file);
  }

  // ---- Envío ----
  protected submitDesktop(event: Event, form: HTMLFormElement): void {
    event.preventDefault();
    if (this.submitState() !== 'idle') return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    this.submitState.set('loading');
    this.later(() => {
      this.submitState.set('done');
      this.later(() => void this.router.navigate(['/eventos']), 1400);
    }, 700);
  }

  protected publishMobile(titleInput: HTMLInputElement): void {
    if (this.submitState() !== 'idle') return;
    if (!this.title().trim()) {
      titleInput.focus();
      this.titleError.set(true);
      this.later(() => this.titleError.set(false), 1500);
      return;
    }
    this.submitState.set('loading');
    this.later(() => {
      this.submitState.set('done');
      this.later(() => void this.router.navigate(['/eventos']), 1000);
    }, 1200);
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
