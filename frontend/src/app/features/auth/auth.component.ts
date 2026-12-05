import { Component, AfterViewInit, OnInit, inject, signal, computed, DestroyRef, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';

declare const lucide: any;

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
export class AuthComponent implements OnInit, AfterViewInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly activeTab = signal<'login' | 'registro'>('login');
  readonly pasoRegistro = signal<1 | 2>(1);
  readonly showLoginPassword = signal<boolean>(false);
  readonly showRegPassword = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly isShaking = signal<boolean>(false);

  readonly maxDate = new Date().toISOString().split('T')[0];

  // Chips para objetivo personal
  readonly chipsObjetivos: string[] = [
    'Manejar el estrés',
    'Mejorar el sueño',
    'Crear hábitos saludables',
    'Enfoque y calma'
  ];
  readonly objetivoSeleccionado = signal<string>('Crear hábitos saludables');
  readonly esObjetivoPersonalizado = signal<boolean>(false);
  readonly objetivoCustomTexto = signal<string>('');

  // Indicador reactivo de fortaleza de contraseña
  readonly passwordStrength = computed(() => {
    const pwd = this.regData.password;
    if (!pwd) return { score: 0, label: '', percent: '0%', color: '' };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: 'Débil', percent: '33%', color: 'var(--color-primario)' };
    if (score <= 3) return { score: 2, label: 'Aceptable', percent: '66%', color: '#f59e0b' };
    return { score: 3, label: 'Fuerte', percent: '100%', color: '#10b981' };
  });

  readonly alert = signal<{ mensaje: string; tipo: 'success' | 'danger' | 'warning' } | null>(null);
  readonly correoDuplicadoError = signal<boolean>(false);

  loginData = {
    correo: '',
    password: ''
  };

  regData = {
    nombre: '',
    correo: '',
    password: '',
    fechaNacimiento: '',
    objetivoPersonal: 'Crear hábitos saludables'
  };

  ngOnInit(): void {
    // Activar pestaña de registro si viene por ?mode=register o #registro
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        if (params['mode'] === 'register') {
          this.activeTab.set('registro');
        }
      });

    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frag) => {
        if (frag === 'registro') {
          this.activeTab.set('registro');
        }
      });
  }

  ngAfterViewInit(): void {
    this.refreshIcons();
  }

  private triggerShake(): void {
    this.isShaking.set(true);
    setTimeout(() => this.isShaking.set(false), 500);
  }

  seleccionarChip(chip: string): void {
    this.objetivoSeleccionado.set(chip);
    this.esObjetivoPersonalizado.set(false);
  }

  activarObjetivoCustom(): void {
    this.esObjetivoPersonalizado.set(true);
  }

  setTab(tab: 'login' | 'registro'): void {
    this.activeTab.set(tab);
    this.pasoRegistro.set(1);
    this.objetivoSeleccionado.set('Crear hábitos saludables');
    this.esObjetivoPersonalizado.set(false);
    this.objetivoCustomTexto.set('');
    this.correoDuplicadoError.set(false);
    this.alert.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  onRegCorreoChange(): void {
    if (this.correoDuplicadoError()) {
      this.correoDuplicadoError.set(false);
    }
  }

  irALoginConCorreo(): void {
    const correo = this.regData.correo.trim();
    this.loginData.correo = correo;
    this.correoDuplicadoError.set(false);
    this.alert.set(null);
    this.activeTab.set('login');
    setTimeout(() => {
      this.refreshIcons();
      document.getElementById('login-password')?.focus();
    }, 50);
  }

  avanzarPaso2(): void {
    this.alert.set(null);
    this.correoDuplicadoError.set(false);
    const nombre = this.regData.nombre.trim();
    const correo = this.regData.correo.trim();
    const password = this.regData.password;

    if (!nombre || !correo || !password) {
      this.alert.set({ mensaje: 'Por favor completa todos los campos del Paso 1.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (password.length < 6) {
      this.alert.set({ mensaje: 'La contraseña debe tener al menos 6 caracteres.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    this.pasoRegistro.set(2);
    setTimeout(() => this.refreshIcons(), 50);
  }

  retrocederPaso1(): void {
    this.pasoRegistro.set(1);
    this.alert.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  toggleLoginPassword(): void {
    this.showLoginPassword.update((v) => !v);
    setTimeout(() => this.refreshIcons(), 50);
  }

  toggleRegPassword(): void {
    this.showRegPassword.update((v) => !v);
    setTimeout(() => this.refreshIcons(), 50);
  }

  onLogin(): void {
    if (this.isLoading()) return;
    this.alert.set(null);
    const correo = this.loginData.correo.trim();
    const password = this.loginData.password;

    if (!correo || !password) {
      this.alert.set({ mensaje: 'Debes ingresar tu correo y contraseña.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    this.isLoading.set(true);
    this.authService.login({ correo, password }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.router.navigate(['/app']);
      },
      error: (err) => {
        this.isLoading.set(false);
        const errorMsg = err.error?.mensaje || 'Credenciales no válidas o error de conexión con el servidor.';
        this.alert.set({ mensaje: errorMsg, tipo: 'danger' });
        this.triggerShake();
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  onRegistro(): void {
    if (this.isLoading()) return;
    this.alert.set(null);
    this.correoDuplicadoError.set(false);
    const nombre = this.regData.nombre.trim();
    const correo = this.regData.correo.trim();
    const password = this.regData.password;

    if (!nombre || !correo || !password) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'Completa los campos obligatorios del Paso 1.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (password.length < 6) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'La contraseña debe tener al menos 6 caracteres.', tipo: 'warning' });
      this.triggerShake();
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const objetivoFinal = this.esObjetivoPersonalizado()
      ? (this.objetivoCustomTexto().trim() || 'Crear hábitos saludables')
      : this.objetivoSeleccionado();

    this.isLoading.set(true);
    this.authService.registro({
      nombre,
      correo,
      password,
      fechaNacimiento: this.regData.fechaNacimiento || null,
      objetivoPersonal: objetivoFinal,
      objetivo: objetivoFinal
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.regData = {
          nombre: '',
          correo: '',
          password: '',
          fechaNacimiento: '',
          objetivoPersonal: 'Crear hábitos saludables'
        };
        this.objetivoSeleccionado.set('Crear hábitos saludables');
        this.esObjetivoPersonalizado.set(false);
        this.objetivoCustomTexto.set('');
        this.pasoRegistro.set(1);
        this.loginData.correo = correo;
        this.activeTab.set('login');
        this.alert.set({
          mensaje: res.mensaje || '¡Cuenta creada con éxito! Ya puedes iniciar sesión con tus credenciales.',
          tipo: 'success'
        });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.isLoading.set(false);
        const rawMsg = err.error?.mensaje || '';
        const esCorreoDuplicado =
          err.status === 400 && rawMsg.toLowerCase().includes('ya existe una cuenta con ese correo');

        if (esCorreoDuplicado) {
          this.alert.set(null);
          this.correoDuplicadoError.set(true);
          this.pasoRegistro.set(1);
          this.triggerShake();
          setTimeout(() => {
            this.refreshIcons();
            document.getElementById('reg-correo')?.focus();
          }, 50);
          return;
        }

        const errorMsg = rawMsg || 'Error al registrar la cuenta.';
        this.alert.set({ mensaje: errorMsg, tipo: 'danger' });
        this.triggerShake();
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  private refreshIcons(): void {
    if (typeof lucide === 'undefined' || !lucide.createIcons) return;
    if (!this.elementRef.nativeElement.querySelector('i[data-lucide]')) return;
    lucide.createIcons();
  }
}
