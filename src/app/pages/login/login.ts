import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

type SubmitState = 'idle' | 'loading' | 'success';

const DOMAIN = '@tajamar365.com';

/** Pantalla de inicio de sesión. Solo diseño: aún no hay autenticación real. */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly domain = DOMAIN;
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly remember = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly state = signal<SubmitState>('idle');

  protected readonly emailValid = computed(() => {
    const value = this.email().trim().toLowerCase();
    return value.endsWith(DOMAIN) && value.length > DOMAIN.length;
  });
  protected readonly passwordValid = computed(() => this.password().trim().length > 0);

  protected readonly emailError = computed(() => this.submitted() && !this.emailValid());
  protected readonly passwordError = computed(() => this.submitted() && !this.passwordValid());

  /** Variante móvil (< 640px): el diseño usa un placeholder distinto en la contraseña. */
  protected readonly isMobile = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.timer));

    const query = window.matchMedia('(max-width: 639.98px)');
    this.isMobile.set(query.matches);
    const onChange = (e: MediaQueryListEvent) => this.isMobile.set(e.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  protected onEmail(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
    this.touched();
  }

  protected onPassword(event: Event): void {
    this.password.set((event.target as HTMLInputElement).value);
    this.touched();
  }

  /** Igual que en el diseño: el error desaparece al volver a escribir. */
  private touched(): void {
    this.submitted.set(false);
    if (this.state() === 'success') this.state.set('idle');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.state() === 'loading') return;

    this.submitted.set(true);
    if (!this.emailValid() || !this.passwordValid()) return;

    // Simulación visual del estado de carga (sin backend todavía): carga → éxito → viajes.
    this.state.set('loading');
    this.timer = setTimeout(() => {
      this.state.set('success');
      this.timer = setTimeout(() => this.router.navigate(['/viajes']), 800);
    }, 1200);
  }
}
