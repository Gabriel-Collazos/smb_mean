import { Component, AfterViewInit, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ObjetivoBienestar } from '../../core/models/user.model';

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

  readonly activeTab = signal<'login' | 'registro'>('login');
  readonly pasoRegistro = signal<1 | 2>(1);
  readonly showLoginPassword = signal<boolean>(false);
  readonly showRegPassword = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);

  readonly maxDate = new Date().toISOString().split('T')[0];
  readonly objetivoTipo = signal<string>('integral');
  readonly objetivoPersonalizado = signal<string>('');

  readonly alert = signal<{ mensaje: string; tipo: 'success' | 'danger' | 'warning' } | null>(null);

  loginData = {
    correo: '',
    password: ''
  };

  regData = {
    nombre: '',
    correo: '',
    password: '',
    fechaNacimiento: '',
    peso: null as number | null
  };

  ngOnInit(): void {
    // Si viene con el hash #registro, activar la pestaña de registro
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

  setTab(tab: 'login' | 'registro'): void {
    this.activeTab.set(tab);
    this.pasoRegistro.set(1);
    this.objetivoTipo.set('integral');
    this.objetivoPersonalizado.set('');
    this.alert.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  avanzarPaso2(): void {
    this.alert.set(null);
    const nombre = this.regData.nombre.trim();
    const correo = this.regData.correo.trim();
    const password = this.regData.password;

    if (!nombre || !correo || !password) {
      this.alert.set({ mensaje: 'Por favor completa todos los campos del Paso 1.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (password.length < 6) {
      this.alert.set({ mensaje: 'La contraseña debe tener al menos 6 caracteres.', tipo: 'warning' });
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
    this.alert.set(null);
    const correo = this.loginData.correo.trim();
    const password = this.loginData.password;

    if (!correo || !password) {
      this.alert.set({ mensaje: 'Debes ingresar tu correo y contraseña.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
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
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  onRegistro(): void {
    this.alert.set(null);
    const nombre = this.regData.nombre.trim();
    const correo = this.regData.correo.trim();
    const password = this.regData.password;

    if (!nombre || !correo || !password) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'Completa los campos obligatorios del Paso 1.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (password.length < 6) {
      this.pasoRegistro.set(1);
      this.alert.set({ mensaje: 'La contraseña debe tener al menos 6 caracteres.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const pesoValido = this.regData.peso !== null && this.regData.peso !== undefined && String(this.regData.peso) !== ''
      ? Number(this.regData.peso)
      : null;

    let objetivoFinal = this.objetivoTipo();
    if (objetivoFinal === 'otro') {
      const custom = this.objetivoPersonalizado().trim();
      objetivoFinal = custom || 'Personalizado';
    }

    this.isLoading.set(true);
    this.authService.registro({
      nombre,
      correo,
      password,
      fechaNacimiento: this.regData.fechaNacimiento || null,
      peso: pesoValido,
      objetivo: objetivoFinal
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.regData = {
          nombre: '',
          correo: '',
          password: '',
          fechaNacimiento: '',
          peso: null
        };
        this.objetivoTipo.set('integral');
        this.objetivoPersonalizado.set('');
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
        const errorMsg = err.error?.mensaje || 'Error al registrar la cuenta.';
        this.alert.set({ mensaje: errorMsg, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  private refreshIcons(): void {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }
}
