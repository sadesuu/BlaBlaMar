import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { PERFIL_IMG } from './perfil.images';

export type PerfilTab = 'viajes' | 'eventos' | 'ajustes';

interface Preference {
  icon: string;
  tone: 'primary' | 'secondary' | 'neutral' | 'error';
  title: string;
  hint: string;
  checked: boolean;
  locked?: boolean;
}

const TOAST_MS = 3200;

/** Perfil de la persona usuaria. Solo diseño: datos de ejemplo, sin backend. */
@Component({
  selector: 'app-perfil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly isMobile = inject(Viewport).isMobile;
  protected readonly img = PERFIL_IMG;

  /** Pestaña inicial; llega desde los datos de la ruta (`/mis-viajes`, `/mis-eventos`). */
  readonly tab = input<PerfilTab>('viajes');
  private readonly picked = signal<PerfilTab | null>(null);
  protected readonly activeTab = computed(() => this.picked() ?? this.tab());

  /** Vista detallada de los viajes próximos (botón «Próximos» del escritorio). */
  protected readonly detailed = signal(false);
  /** Reserva de pasajera cancelada. */
  protected readonly reservationCancelled = signal(false);
  protected readonly upcomingCount = computed(() => (this.reservationCancelled() ? 1 : 2));

  // Ajustes
  protected readonly name = signal('Laura García');
  protected readonly bio = signal(
    'Alumna de Máster. Viajo casi a diario desde Moncloa a Campus Tajamar. ¡Me encanta la música indie y charlar de tech en el camino!',
  );
  protected readonly preferences = signal<Preference[]>([
    { icon: 'music_note', tone: 'primary', title: 'Música durante el viaje', hint: 'Indie, Pop, Podcasts tech', checked: true },
    { icon: 'forum', tone: 'secondary', title: 'Charlar durante el trayecto', hint: 'Me encanta conocer compañeros', checked: true },
    { icon: 'pets', tone: 'neutral', title: 'Permitir mascotas', hint: 'Por alergia, preferiblemente no', checked: false },
    { icon: 'smoke_free', tone: 'error', title: 'Prohibido fumar', hint: 'Tampoco cigarrillos electrónicos', checked: true, locked: true },
  ]);

  // Aviso (toast)
  protected readonly toastOpen = signal(false);
  protected readonly toastTitle = signal('Cambios guardados');
  protected readonly toastMessage = signal('');
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectTab(tab: PerfilTab): void {
    this.picked.set(tab);
  }

  protected toggleDetailed(): void {
    this.detailed.update((v) => !v);
  }

  protected cancelReservation(): void {
    this.reservationCancelled.set(true);
    this.showToast('Reserva cancelada', 'Hemos avisado a Diego de que ya no viajas con él.');
  }

  protected togglePreference(index: number): void {
    this.preferences.update((list) =>
      list.map((p, i) => (i === index && !p.locked ? { ...p, checked: !p.checked } : p)),
    );
  }

  protected changeAvatar(): void {
    this.showToast('Foto de perfil', 'Selecciona una nueva foto desde tu dispositivo.');
  }

  protected editProfile(): void {
    if (this.isMobile()) {
      this.showToast('Editar perfil', 'La edición del perfil estará disponible próximamente.');
      return;
    }
    this.selectTab('ajustes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected save(): void {
    this.showToast('Cambios guardados', 'Tus datos y vehículo han sido actualizados con éxito.');
  }

  protected soon(title: string): void {
    this.showToast(title, 'Esta acción estará disponible próximamente.');
  }

  protected logout(): void {
    void this.router.navigate(['/login']);
  }

  private showToast(title: string, message: string): void {
    clearTimeout(this.toastTimer);
    this.toastTitle.set(title);
    this.toastMessage.set(message);
    this.toastOpen.set(true);
    this.toastTimer = setTimeout(() => this.toastOpen.set(false), TOAST_MS);
  }
}
