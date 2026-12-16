import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

type SubmitState = 'idle' | 'loading' | 'success';

const DOMAIN = '@tajamar365.com';

/** Pantalla de inicio de sesión: valida el dominio y entra con la API de Tajamar. */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private timer?: ReturnType<typeof setTimeout>;


  protected readonly domain = DOMAIN;
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly remember = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly state = signal<SubmitState>('idle');
  /** Error devuelto por el servidor (credenciales incorrectas, sin conexión…). */
  protected readonly serverError = signal<string | null>(null);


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
    this.serverError.set(null);
    if (this.state() === 'success') this.state.set('idle');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.state() === 'loading') return;

    this.submitted.set(true);
    if (!this.emailValid() || !this.passwordValid()) return;

    this.serverError.set(null);
    this.state.set('loading');
    this.auth.login(this.email(), this.password(), this.remember()).subscribe({
      next: () => {
        this.state.set('success');
        this.timer = setTimeout(() => this.router.navigate(['/viajes']), 800);
      },
      error: (err: unknown) => {
        this.state.set('idle');
        const badCredentials = err instanceof HttpErrorResponse && (err.status === 401 || err.status === 400);
        this.serverError.set(
          badCredentials
            ? 'Correo o contraseña incorrectos'
            : 'No se pudo conectar con el servidor. Inténtalo de nuevo.',
        );
      },
    });
  }
}
