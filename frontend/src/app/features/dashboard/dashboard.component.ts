import { Component, OnInit, AfterViewInit, inject, signal, computed, HostListener, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { RutinaService } from '../../core/services/rutina.service';
import { SesionService } from '../../core/services/sesion.service';
import { LibroService } from '../../core/services/libro.service';
import { Rutina, Ejercicio } from '../../core/models/rutina.model';
import { Sesion } from '../../core/models/sesion.model';
import { Libro, EstadoLectura } from '../../core/models/libro.model';
import { ObjetivoBienestar } from '../../core/models/user.model';

declare const lucide: any;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, AfterViewInit {
  readonly authService = inject(AuthService);
  private readonly rutinaService = inject(RutinaService);
  private readonly sesionService = inject(SesionService);
  private readonly libroService = inject(LibroService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly activeSection = signal<'inicio' | 'rutinas' | 'progreso' | 'lecturas'>('inicio');
  readonly mobileNavOpen = signal<boolean>(false);
  readonly isInitialLoading = signal<boolean>(true);

  readonly rutinas = signal<Rutina[]>([]);
  readonly sesiones = signal<Sesion[]>([]);
  readonly libros = signal<Libro[]>([]);

  readonly formRutinaOpen = signal<boolean>(false);
  readonly formProgresoOpen = signal<boolean>(false);
  readonly formLibroOpen = signal<boolean>(false);
  readonly modalEjercicioOpen = signal<boolean>(false);
  readonly configModalOpen = signal<boolean>(false);

  readonly tabConfig = signal<'perfil' | 'seguridad'>('perfil');

  readonly chipsObjetivos: string[] = [
    'Manejar el estrés',
    'Mejorar el sueño',
    'Crear hábitos saludables',
    'Enfoque y calma',
    'Ganar fuerza y masa',
    'Equilibrio integral'
  ];

  readonly objetivoUsuario = computed<string>(() => {
    const user = this.authService.currentUser();
    const obj = (user?.objetivoPersonal || user?.objetivo || '').trim();
    return obj || 'Equilibrio integral';
  });

  readonly guiaObjetivo = computed<{ consejo: string; accion: string; iconoAccion: string; targetSection: 'rutinas' | 'progreso' | 'lecturas' }>(() => {
    const obj = this.objetivoUsuario().toLowerCase();
    if (obj.includes('estrés') || obj.includes('estres')) {
      return {
        consejo: 'Prioriza sesiones de movilidad consciente y lecturas reflexivas para reducir el cortisol y despejar la mente.',
        accion: 'Explorar lecturas de calma',
        iconoAccion: 'book-open',
        targetSection: 'lecturas'
      };
    }
    if (obj.includes('sueño') || obj.includes('sueno')) {
      return {
        consejo: 'Entrena con regularidad y desconecta con un buen libro antes de dormir para optimizar tus ciclos circadianos.',
        accion: 'Registrar sesión del día',
        iconoAccion: 'flame',
        targetSection: 'progreso'
      };
    }
    if (obj.includes('hábito') || obj.includes('habito')) {
      return {
        consejo: 'La constancia diaria es tu mejor activo. Completa una acción física y otra cognitiva para afianzar el hábito.',
        accion: 'Crear nueva rutina',
        iconoAccion: 'dumbbell',
        targetSection: 'rutinas'
      };
    }
    if (obj.includes('calma') || obj.includes('enfoque')) {
      return {
        consejo: 'Concentra tu energía en la ejecución técnica de tus ejercicios y en lecturas que expandan tu perspectiva.',
        accion: 'Comenzar entrenamiento',
        iconoAccion: 'dumbbell',
        targetSection: 'rutinas'
      };
    }
    if (obj.includes('fuerza') || obj.includes('masa')) {
      return {
        consejo: 'Asegura intensidad progresiva en tus series y anota cada entrenamiento para verificar tus avances semanales.',
        accion: 'Registrar sesión',
        iconoAccion: 'flame',
        targetSection: 'progreso'
      };
    }
    return {
      consejo: 'Integra tu esfuerzo físico con el hábito de la lectura diaria para mantener una mente clara en un cuerpo fuerte.',
      accion: 'Ver catálogo de lecturas',
      iconoAccion: 'book-open',
      targetSection: 'lecturas'
    };
  });

  readonly perfilFechaNacimiento = signal<string>('');
  readonly maxDate = new Date().toISOString().split('T')[0];

  readonly edadCalculada = computed<number | null>(() => {
    const fechaStr = this.perfilFechaNacimiento();
    if (!fechaStr) return null;
    const nacimiento = new Date(fechaStr + 'T00:00:00');
    if (isNaN(nacimiento.getTime())) return null;
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad >= 0 && edad < 130 ? edad : null;
  });

  readonly isSavingPerfil = signal<boolean>(false);
  readonly isSavingPassword = signal<boolean>(false);

  readonly alertPerfil = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly alertPassword = signal<{ mensaje: string; tipo: string } | null>(null);

  readonly cfgObjetivoTipo = signal<string>('integral');
  readonly cfgObjetivoPersonalizado = signal<string>('');

  perfilForm = {
    nombre: '',
    correo: '',
    peso: null as number | null
  };

  passwordForm = {
    passwordActual: '',
    passwordNueva: '',
    confirmarPassword: ''
  };

  readonly activeRutinaForEjercicio = signal<Rutina | null>(null);

  readonly alertRutinas = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly alertProgreso = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly alertLecturas = signal<{ mensaje: string; tipo: string } | null>(null);

  nuevaRutina = {
    nombre: '',
    descripcion: ''
  };

  nuevaSesion = {
    fecha: new Date().toISOString().split('T')[0],
    rutina: '',
    peso: null as number | null,
    notas: ''
  };

  nuevoEjercicio: Ejercicio = {
    nombre: '',
    series: 4,
    repeticiones: 12,
    notas: ''
  };

  nuevoLibro = {
    titulo: '',
    autor: '',
    categoria: '',
    descripcion: '',
    estado: 'pendiente' as EstadoLectura
  };

  private readonly librosSemilla: Partial<Libro>[] = [
    {
      titulo: 'Hábitos Atómicos',
      autor: 'James Clear',
      categoria: 'Hábitos',
      descripcion: 'Cambios pequeños para resultados extraordinarios en disciplina y constancia.',
      estado: 'leyendo'
    },
    {
      titulo: 'El Poder del Ahora',
      autor: 'Eckhart Tolle',
      categoria: 'Mentalidad',
      descripcion: 'Guía hacia la atención plena, reduciendo el ruido mental y el estrés.',
      estado: 'terminado'
    },
    {
      titulo: 'Meditaciones',
      autor: 'Marco Aurelio',
      categoria: 'Filosofía',
      descripcion: 'Pensamientos y principios estoicos para la serenidad, resiliencia y carácter.',
      estado: 'pendiente'
    },
    {
      titulo: "Can't Hurt Me",
      autor: 'David Goggins',
      categoria: 'Disciplina',
      descripcion: 'Superación personal a través del dominio mental y resistencia física.',
      estado: 'pendiente'
    },
    {
      titulo: 'El Obstáculo es el Camino',
      autor: 'Ryan Holiday',
      categoria: 'Estoicismo',
      descripcion: 'El arte de convertir las pruebas y dificultades en oportunidades de triunfo.',
      estado: 'pendiente'
    }
  ];

  ngOnInit(): void {
    // Escuchar hash para navegación SPA interna (#inicio, #rutinas, #progreso, #lecturas)
    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frag) => {
        if (frag && ['inicio', 'rutinas', 'progreso', 'lecturas'].includes(frag)) {
          this.activeSection.set(frag as any);
        }
        setTimeout(() => this.refreshIcons(), 50);
      });

    // Validar sesión y cargar datos de MongoDB
    this.authService.verificarSesion()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.cargarDatos();
        },
        error: () => {
          this.authService.logout();
        }
      });
  }

  ngAfterViewInit(): void {
    this.refreshIcons();
  }

  setSection(section: 'inicio' | 'rutinas' | 'progreso' | 'lecturas'): void {
    this.activeSection.set(section);
    this.mobileNavOpen.set(false);
    setTimeout(() => this.refreshIcons(), 50);
  }

  toggleMobileNav(): void {
    this.mobileNavOpen.update((v) => !v);
    setTimeout(() => this.refreshIcons(), 50);
  }

  logout(): void {
    this.authService.logout();
  }

  seleccionarChipObjetivo(chip: string): void {
    this.cfgObjetivoTipo.set(chip);
    this.cfgObjetivoPersonalizado.set('');
  }

  abrirModalConfigConEnfoque(): void {
    this.abrirModalConfig();
  }

  // --- MODAL DE CONFIGURACIÓN ESTILO CLAUDE ---
  abrirModalConfig(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.perfilForm = {
        nombre: user.nombre || '',
        correo: user.correo || '',
        peso: user.peso ?? null
      };
      const fecha = user.fechaNacimiento ? ('' + user.fechaNacimiento).split('T')[0] : '';
      this.perfilFechaNacimiento.set(fecha);

      const objGuardado = (user.objetivoPersonal || user.objetivo || '').trim();
      if (this.chipsObjetivos.includes(objGuardado)) {
        this.cfgObjetivoTipo.set(objGuardado);
        this.cfgObjetivoPersonalizado.set('');
      } else if (objGuardado) {
        this.cfgObjetivoTipo.set('otro');
        this.cfgObjetivoPersonalizado.set(objGuardado);
      } else {
        this.cfgObjetivoTipo.set('Equilibrio integral');
        this.cfgObjetivoPersonalizado.set('');
      }
    }
    this.passwordForm = {
      passwordActual: '',
      passwordNueva: '',
      confirmarPassword: ''
    };
    this.alertPerfil.set(null);
    this.alertPassword.set(null);
    this.tabConfig.set('perfil');
    this.configModalOpen.set(true);
    setTimeout(() => this.refreshIcons(), 50);
  }

  cerrarModalConfig(): void {
    this.configModalOpen.set(false);
    this.alertPerfil.set(null);
    this.alertPassword.set(null);
  }

  @HostListener('window:keydown.escape')
  onEscapeKey(): void {
    if (this.configModalOpen()) {
      this.cerrarModalConfig();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('config-overlay')) {
      this.cerrarModalConfig();
    }
  }

  setTabConfig(tab: 'perfil' | 'seguridad'): void {
    this.tabConfig.set(tab);
    setTimeout(() => this.refreshIcons(), 50);
  }

  onFechaNacimientoChange(valor: string): void {
    this.perfilFechaNacimiento.set(valor);
  }

  guardarPerfil(): void {
    const nombre = this.perfilForm.nombre.trim();
    const correo = this.perfilForm.correo.trim();

    if (!nombre) {
      this.alertPerfil.set({ mensaje: 'El nombre no puede estar vacío.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      this.alertPerfil.set({ mensaje: 'Ingresa un correo electrónico válido.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    const pesoValido = this.perfilForm.peso !== null && this.perfilForm.peso !== undefined && String(this.perfilForm.peso) !== ''
      ? Number(this.perfilForm.peso)
      : null;

    let objetivoFinal = this.cfgObjetivoTipo();
    if (objetivoFinal === 'otro') {
      const custom = this.cfgObjetivoPersonalizado().trim();
      objetivoFinal = custom || 'Equilibrio integral';
    }

    this.isSavingPerfil.set(true);
    this.alertPerfil.set(null);

    this.authService.actualizarPerfil({
      nombre,
      correo,
      fechaNacimiento: this.perfilFechaNacimiento() || null,
      peso: pesoValido,
      objetivo: objetivoFinal,
      objetivoPersonal: objetivoFinal
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSavingPerfil.set(false);
          this.alertPerfil.set({
            mensaje: res.mensaje || 'Perfil actualizado exitosamente.',
            tipo: 'success'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.isSavingPerfil.set(false);
          this.alertPerfil.set({
            mensaje: err.error?.mensaje || 'Error al actualizar el perfil.',
            tipo: 'danger'
          });
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }

  cambiarPassword(): void {
    const { passwordActual, passwordNueva, confirmarPassword } = this.passwordForm;

    if (!passwordActual || !passwordNueva) {
      this.alertPassword.set({ mensaje: 'Ingresa la contraseña actual y la nueva contraseña.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (passwordNueva.length < 6) {
      this.alertPassword.set({ mensaje: 'La nueva contraseña debe tener al menos 6 caracteres.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    if (passwordNueva !== confirmarPassword) {
      this.alertPassword.set({ mensaje: 'La nueva contraseña y su confirmación no coinciden.', tipo: 'warning' });
      setTimeout(() => this.refreshIcons(), 50);
      return;
    }

    this.isSavingPassword.set(true);
    this.alertPassword.set(null);

    this.authService.actualizarPassword({ passwordActual, passwordNueva })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSavingPassword.set(false);
          this.passwordForm = { passwordActual: '', passwordNueva: '', confirmarPassword: '' };
          this.alertPassword.set({
            mensaje: res.mensaje || 'Contraseña actualizada con éxito.',
            tipo: 'success'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.isSavingPassword.set(false);
          this.alertPassword.set({
            mensaje: err.error?.mensaje || 'Error al cambiar la contraseña.',
            tipo: 'danger'
          });
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }

  cargarDatos(): void {
    this.isInitialLoading.set(true);

    forkJoin({
      rutinas: this.rutinaService.getRutinas(),
      sesiones: this.sesionService.getSesiones(),
      libros: this.libroService.getLibros()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ rutinas, sesiones, libros }) => {
          this.rutinas.set(rutinas || []);
          this.sesiones.set(sesiones || []);

          const userId = this.authService.currentUser()?._id;
          const seedKey = userId ? `smb_seed_libros_${userId}` : 'smb_seed_libros';
          const yaSembrado = localStorage.getItem(seedKey);

          if (libros && libros.length > 0) {
            this.libros.set(libros);
            localStorage.setItem(seedKey, 'true');
          } else if (!yaSembrado) {
            // Cuentas nuevas sin libros registrados reciben la colección inicial una sola vez
            this.sembrarLibrosIniciales();
          } else {
            // El usuario ya tuvo la colección y deliberadamente la vació
            this.libros.set([]);
          }

          this.isInitialLoading.set(false);
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: () => {
          this.isInitialLoading.set(false);
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }

  sembrarLibrosIniciales(): void {
    const userId = this.authService.currentUser()?._id;
    const seedKey = userId ? `smb_seed_libros_${userId}` : 'smb_seed_libros';
    localStorage.setItem(seedKey, 'true');

    const creados: Libro[] = [];
    let pendientes = this.librosSemilla.length;

    this.librosSemilla.forEach((lib) => {
      this.libroService.crearLibro(lib)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (libroCreado) => {
            creados.push(libroCreado);
            pendientes--;
            if (pendientes === 0) {
              this.libros.set(creados);
              this.alertLecturas.set({
                mensaje: 'Colección de lecturas recomendadas cargada correctamente.',
                tipo: 'success'
              });
              setTimeout(() => this.refreshIcons(), 50);
            }
          },
          error: () => {
            pendientes--;
          }
        });
    });
  }

  // --- CRUD RUTINAS ---
  toggleFormRutina(): void {
    this.formRutinaOpen.update((v) => !v);
    this.alertRutinas.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  guardarRutina(): void {
    const nombre = this.nuevaRutina.nombre.trim();
    const descripcion = this.nuevaRutina.descripcion.trim();

    if (!nombre) return;

    this.rutinaService.crearRutina({ nombre, descripcion, ejercicios: [] }).subscribe({
      next: (rutinaCreada) => {
        this.rutinas.update((list) => [rutinaCreada, ...list]);
        this.nuevaRutina = { nombre: '', descripcion: '' };
        this.formRutinaOpen.set(false);
        this.alertRutinas.set({ mensaje: `Rutina "${rutinaCreada.nombre}" creada con éxito.`, tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertRutinas.set({ mensaje: `Error al crear rutina: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  eliminarRutina(rutina: Rutina): void {
    if (!rutina._id) return;
    if (!confirm(`¿Estás seguro de eliminar la rutina "${rutina.nombre}"?`)) return;

    this.rutinaService.eliminarRutina(rutina._id).subscribe({
      next: () => {
        this.rutinas.update((list) => list.filter((r) => r._id !== rutina._id));
        this.alertRutinas.set({ mensaje: `Rutina "${rutina.nombre}" eliminada correctamente.`, tipo: 'info' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertRutinas.set({ mensaje: `Error al eliminar rutina: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- MODAL AGREGAR EJERCICIO ---
  abrirModalEjercicio(rutina: Rutina): void {
    this.activeRutinaForEjercicio.set(rutina);
    this.nuevoEjercicio = { nombre: '', series: 4, repeticiones: 12, notas: '' };
    this.modalEjercicioOpen.set(true);
    setTimeout(() => this.refreshIcons(), 50);
  }

  cerrarModalEjercicio(): void {
    this.modalEjercicioOpen.set(false);
    this.activeRutinaForEjercicio.set(null);
  }

  guardarEjercicio(): void {
    const rutina = this.activeRutinaForEjercicio();
    if (!rutina || !rutina._id) return;

    const nombre = this.nuevoEjercicio.nombre.trim();
    if (!nombre) return;

    const series = Number(this.nuevoEjercicio.series);
    const repeticiones = Number(this.nuevoEjercicio.repeticiones);

    if (!Number.isInteger(series) || series < 1 || series > 100) {
      this.alertRutinas.set({ mensaje: 'Las series deben ser un número entero entre 1 y 100.', tipo: 'warning' });
      return;
    }

    if (!Number.isInteger(repeticiones) || repeticiones < 1 || repeticiones > 500) {
      this.alertRutinas.set({ mensaje: 'Las repeticiones deben ser un número entero entre 1 y 500.', tipo: 'warning' });
      return;
    }

    const nuevosEjercicios = [
      ...(rutina.ejercicios || []),
      {
        ...this.nuevoEjercicio,
        nombre,
        series,
        repeticiones,
        notas: this.nuevoEjercicio.notas ? this.nuevoEjercicio.notas.trim() : ''
      }
    ];

    this.rutinaService.actualizarRutina(rutina._id, { ejercicios: nuevosEjercicios }).subscribe({
      next: (rutinaActualizada) => {
        this.rutinas.update((list) =>
          list.map((r) => (r._id === rutina._id ? rutinaActualizada : r))
        );
        this.cerrarModalEjercicio();
        this.alertRutinas.set({ mensaje: `Ejercicio agregado a "${rutina.nombre}".`, tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertRutinas.set({ mensaje: `Error al agregar ejercicio: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- CRUD PROGRESO / SESIONES ---
  toggleFormProgreso(): void {
    this.formProgresoOpen.update((v) => !v);
    this.alertProgreso.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  guardarSesion(): void {
    const fecha = this.nuevaSesion.fecha;
    if (!fecha) return;

    const rutina = this.nuevaSesion.rutina || '(General)';
    const peso = this.nuevaSesion.peso !== null && this.nuevaSesion.peso !== undefined && String(this.nuevaSesion.peso) !== ''
      ? Number(this.nuevaSesion.peso)
      : null;
    const notas = (this.nuevaSesion.notas || '').trim();

    this.sesionService.crearSesion({ fecha, rutina, peso, notas }).subscribe({
      next: (sesionCreada) => {
        this.sesiones.update((list) => [sesionCreada, ...list]);
        this.nuevaSesion = {
          fecha: new Date().toISOString().split('T')[0],
          rutina: '',
          peso: null,
          notas: ''
        };
        this.formProgresoOpen.set(false);
        this.alertProgreso.set({ mensaje: 'Entrenamiento registrado con éxito.', tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertProgreso.set({ mensaje: `Error al registrar sesión: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  eliminarSesion(sesion: Sesion): void {
    if (!sesion._id) return;
    if (!confirm('¿Eliminar este registro de entrenamiento?')) return;

    this.sesionService.eliminarSesion(sesion._id).subscribe({
      next: () => {
        this.sesiones.update((list) => list.filter((s) => s._id !== sesion._id));
        this.alertProgreso.set({ mensaje: 'Registro de entrenamiento eliminado.', tipo: 'info' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertProgreso.set({ mensaje: `Error al eliminar registro: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- MÓDULO MENTAL (LECTURAS) ---
  toggleFormLibro(): void {
    this.formLibroOpen.update((v) => !v);
    this.alertLecturas.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  guardarLibro(): void {
    const titulo = this.nuevoLibro.titulo.trim();
    const autor = this.nuevoLibro.autor.trim();
    const categoria = this.nuevoLibro.categoria.trim();
    const descripcion = this.nuevoLibro.descripcion.trim();
    const estado = this.nuevoLibro.estado;

    if (!titulo) return;

    this.libroService.crearLibro({
      titulo,
      autor: autor || 'Desconocido',
      categoria: categoria || 'General',
      descripcion: descripcion || '',
      estado
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (libroCreado) => {
          this.libros.update((list) => [libroCreado, ...list]);
          this.nuevoLibro = {
            titulo: '',
            autor: '',
            categoria: '',
            descripcion: '',
            estado: 'pendiente'
          };
          this.formLibroOpen.set(false);
          this.alertLecturas.set({
            mensaje: `Lectura "${libroCreado.titulo}" registrada con éxito.`,
            tipo: 'success'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.alertLecturas.set({
            mensaje: `Error al registrar lectura: ${err.error?.mensaje || err.message}`,
            tipo: 'danger'
          });
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }
  actualizarEstadoLibro(libro: Libro, nuevoEstado: string): void {
    if (!libro._id) return;
    const estado = nuevoEstado as EstadoLectura;

    this.libroService.actualizarEstado(libro._id, estado).subscribe({
      next: (actualizado) => {
        this.libros.update((list) =>
          list.map((l) => (l._id === libro._id ? { ...l, estado: actualizado.estado } : l))
        );
        this.alertLecturas.set({
          mensaje: `Estado de "${libro.titulo}" actualizado a ${estado.toUpperCase()}.`,
          tipo: 'success'
        });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.alertLecturas.set({ mensaje: `Error al actualizar libro: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  eliminarLibro(libro: Libro): void {
    if (!libro._id) return;
    if (!confirm(`¿Eliminar "${libro.titulo}" de tus lecturas?`)) return;

    this.libroService.eliminarLibro(libro._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.libros.update((list) => list.filter((l) => l._id !== libro._id));
          this.alertLecturas.set({
            mensaje: `"${libro.titulo}" eliminado de tus lecturas.`,
            tipo: 'info'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.alertLecturas.set({
            mensaje: `Error al eliminar lectura: ${err.message}`,
            tipo: 'danger'
          });
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }

  getIconoEstadoLectura(estado: string): string {
    const mapa: Record<string, string> = {
      pendiente: 'clock',
      leyendo: 'book-open',
      terminado: 'check-circle'
    };
    return mapa[estado] || 'bookmark';
  }

  private refreshIcons(): void {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }
}
