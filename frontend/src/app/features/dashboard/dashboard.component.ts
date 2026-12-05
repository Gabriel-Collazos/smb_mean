import { Component, OnInit, AfterViewInit, OnDestroy, inject, signal, computed, HostListener, HostBinding, DestroyRef, NgZone } from '@angular/core';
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
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly authService = inject(AuthService);
  private readonly rutinaService = inject(RutinaService);
  private readonly sesionService = inject(SesionService);
  private readonly libroService = inject(LibroService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);

  readonly activeSection = signal<'inicio' | 'rutinas' | 'progreso' | 'lecturas'>('inicio');
  readonly mobileNavOpen = signal<boolean>(false);
  readonly isInitialLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly previewEmptyInicio = signal<boolean>(false);

  readonly rutinas = signal<Rutina[]>([]);
  readonly sesiones = signal<Sesion[]>([]);
  readonly libros = signal<Libro[]>([]);

  readonly inicioRutinas = computed<Rutina[]>(() => (this.previewEmptyInicio() ? [] : this.rutinas()));
  readonly inicioSesiones = computed<Sesion[]>(() => (this.previewEmptyInicio() ? [] : this.sesiones()));
  readonly inicioLibros = computed<Libro[]>(() => (this.previewEmptyInicio() ? [] : this.libros()));

  readonly formRutinaOpen = signal<boolean>(false);
  readonly formProgresoOpen = signal<boolean>(false);
  readonly formLibroOpen = signal<boolean>(false);
  readonly modalEjercicioOpen = signal<boolean>(false);
  readonly configModalOpen = signal<boolean>(false);
  readonly filtroRutinaProgreso = signal<string>('todas');

  readonly tabConfig = signal<'perfil' | 'objetivo' | 'seguridad' | 'preferencias' | 'datos' | 'ayuda'>('perfil');

  private readonly prefVistaKey = 'smb_pref_vista_inicial';
  private readonly prefMotionKey = 'smb_pref_reducir_animaciones';
  private readonly prefMetaSemanalKey = 'smb_pref_meta_semanal';
  private readonly prefPrimerDiaKey = 'smb_pref_primer_dia';
  private readonly prefInactividadKey = 'smb_pref_inactividad';

  private readonly vistasPermitidas: readonly ('inicio' | 'rutinas' | 'progreso' | 'lecturas')[] = ['inicio', 'rutinas', 'progreso', 'lecturas'];
  private readonly metasPermitidas: readonly string[] = ['Sin meta', '1', '2', '3', '4', '5', '6', '7'];
  private readonly primerosDiasPermitidos: readonly ('lunes' | 'domingo')[] = ['lunes', 'domingo'];
  private readonly inactividadPermitida: readonly ('nunca' | '15' | '30' | '60')[] = ['nunca', '15', '30', '60'];

  readonly prefVistaInicial = signal<'inicio' | 'rutinas' | 'progreso' | 'lecturas'>(this.leerPrefVistaInicial());
  readonly prefReducirAnimaciones = signal<boolean>(this.leerPrefReducirAnimaciones());
  readonly prefMetaSemanal = signal<string>(this.leerPrefMetaSemanal());
  readonly prefPrimerDia = signal<'lunes' | 'domingo'>(this.leerPrefPrimerDia());
  readonly prefInactividad = signal<'nunca' | '15' | '30' | '60'>(this.leerPrefInactividad());

  readonly isExportingDatos = signal<boolean>(false);
  readonly alertDatos = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly alertPreferencias = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly alertAyuda = signal<{ mensaje: string; tipo: string } | null>(null);
  readonly confirmandoRestablecerPrefs = signal<boolean>(false);
  readonly faqAbiertaIndex = signal<number | null>(null);
  readonly infoAppTextoFallback = signal<string | null>(null);
  readonly inactividadAvisoVisible = signal<boolean>(false);

  private restablecerPrefsTimer: ReturnType<typeof setTimeout> | null = null;
  private inactividadTimer: ReturnType<typeof setTimeout> | null = null;
  private inactividadCountdownTimer: ReturnType<typeof setTimeout> | null = null;
  private inactividadListenersActivos = false;
  private ultimoEventoActividad = 0;
  private readonly onActividadUsuario = (): void => {
    const ahora = Date.now();
    if (ahora - this.ultimoEventoActividad < 1000) return;
    this.ultimoEventoActividad = ahora;
    if (!this.inactividadAvisoVisible()) {
      this.programarTimerInactividad();
    }
  };

  @HostBinding('attr.data-reduce-motion')
  get reduceMotionAttr(): string | null {
    return this.prefReducirAnimaciones() ? 'true' : null;
  }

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
    return this.obtenerGuiaParaObjetivo(this.objetivoUsuario());
  });

  private obtenerGuiaParaObjetivo(objetivoRaw: string): { consejo: string; accion: string; iconoAccion: string; targetSection: 'rutinas' | 'progreso' | 'lecturas' } {
    const obj = (objetivoRaw || '').toLowerCase();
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
  }

  readonly constanciaSemanal = computed<{
    dias: { letra: string; fecha: string; activo: boolean; esHoy: boolean }[];
    diasActivos: number;
    subtexto: string;
  }>(() => {
    const fechasSesiones = new Set(
      this.inicioSesiones()
        .map((s) => (s.fecha ? ('' + s.fecha).split('T')[0] : ''))
        .filter((f) => f.length === 10)
    );

    const hoy = new Date();
    const hoyStr = this.formatLocalYYYYMMDD(hoy);
    const empiezaDomingo = this.prefPrimerDia() === 'domingo';
    const diaSemanaIdx = empiezaDomingo ? hoy.getDay() : (hoy.getDay() + 6) % 7;
    const inicioSemana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - diaSemanaIdx);
    const letras = empiezaDomingo ? ['D', 'L', 'M', 'X', 'J', 'V', 'S'] : ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

    const dias = letras.map((letra, idx) => {
      const d = new Date(inicioSemana.getFullYear(), inicioSemana.getMonth(), inicioSemana.getDate() + idx);
      const fecha = this.formatLocalYYYYMMDD(d);
      return {
        letra,
        fecha,
        activo: fechasSesiones.has(fecha),
        esHoy: fecha === hoyStr
      };
    });

    const diasActivos = dias.filter((d) => d.activo).length;
    const meta = this.prefMetaSemanal();
    const metaNum = Number(meta);
    let subtexto = `${diasActivos} de 7 días esta semana`;
    if (meta !== 'Sin meta' && Number.isFinite(metaNum) && metaNum >= 1 && metaNum <= 7) {
      subtexto = diasActivos >= metaNum
        ? 'Meta cumplida esta semana'
        : `${diasActivos} de ${metaNum} días de tu meta esta semana`;
    }

    return { dias, diasActivos, subtexto };
  });

  readonly ultimaSesionResumen = computed<string | null>(() => {
    const list = this.inicioSesiones();
    if (list.length === 0) return null;
    const ultima = list[0];
    const fecha = ultima.fecha ? ('' + ultima.fecha).split('T')[0] : '-';
    return `${fecha} · ${ultima.rutina || '(General)'}`;
  });

  readonly totalEjercicios = computed<number>(() => {
    return this.inicioRutinas().reduce((acc, r) => acc + (r.ejercicios?.length || 0), 0);
  });

  readonly conteoLibros = computed<{ leyendo: number; pendiente: number; terminado: number }>(() => {
    const list = this.inicioLibros();
    return {
      leyendo: list.filter((l) => l.estado === 'leyendo').length,
      pendiente: list.filter((l) => l.estado === 'pendiente').length,
      terminado: list.filter((l) => l.estado === 'terminado').length
    };
  });

  readonly rutinaSugerida = computed<Rutina | null>(() => {
    const listaRutinas = this.inicioRutinas();
    if (listaRutinas.length === 0) return null;

    const listaSesiones = this.inicioSesiones();
    let huboCoincidencia = false;

    const evaluadas = listaRutinas.map((rutina, index) => {
      const nombreNorm = rutina.nombre.trim().toLowerCase();
      let ultimaFecha: string | null = null;

      for (const s of listaSesiones) {
        const sesionRutinaNorm = (s.rutina || '').trim().toLowerCase();
        if (sesionRutinaNorm && sesionRutinaNorm === nombreNorm) {
          const fechaStr = s.fecha ? ('' + s.fecha).split('T')[0] : '';
          if (fechaStr && (!ultimaFecha || fechaStr > ultimaFecha)) {
            ultimaFecha = fechaStr;
          }
          huboCoincidencia = true;
        }
      }

      return { rutina, ultimaFecha, index };
    });

    if (!huboCoincidencia) {
      return listaRutinas[0];
    }

    evaluadas.sort((a, b) => {
      if (a.ultimaFecha === null && b.ultimaFecha === null) return a.index - b.index;
      if (a.ultimaFecha === null) return -1;
      if (b.ultimaFecha === null) return 1;
      if (a.ultimaFecha !== b.ultimaFecha) return a.ultimaFecha.localeCompare(b.ultimaFecha);
      return a.index - b.index;
    });

    return evaluadas[0].rutina;
  });

  readonly lecturaEnCurso = computed<Libro | null>(() => {
    return this.inicioLibros().find((l) => l.estado === 'leyendo') || null;
  });

  readonly sesionesEsteMes = computed<{ total: number; mesLabel: string }>(() => {
    const hoyStr = this.fechaLocalHoy();
    const prefijoMes = hoyStr.slice(0, 7);
    const total = this.sesiones().filter((s) => s.fecha && ('' + s.fecha).slice(0, 7) === prefijoMes).length;
    const hoy = new Date();
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return {
      total,
      mesLabel: `${meses[hoy.getMonth()]} ${hoy.getFullYear()}`
    };
  });

  readonly ultimoPesoCorporal = computed<{ peso: number; fecha: string } | null>(() => {
    const conPeso = this.sesiones().find((s) => this.parsePesoValido(s.peso) !== null);
    if (!conPeso) return null;
    const peso = this.parsePesoValido(conPeso.peso);
    if (peso === null) return null;
    return {
      peso,
      fecha: conPeso.fecha ? ('' + conPeso.fecha).split('T')[0] : '-'
    };
  });

  readonly rutinaMasFrecuente = computed<{ nombre: string; cantidad: number } | null>(() => {
    const list = this.sesiones();
    if (list.length === 0) return null;

    const conteo = new Map<string, number>();
    for (const s of list) {
      const nombre = (s.rutina || '').trim() || 'General';
      conteo.set(nombre, (conteo.get(nombre) || 0) + 1);
    }

    let mejorNombre = '';
    let mejorCantidad = 0;
    for (const [nombre, cantidad] of conteo.entries()) {
      if (cantidad > mejorCantidad) {
        mejorNombre = nombre;
        mejorCantidad = cantidad;
      }
    }

    return mejorNombre ? { nombre: mejorNombre, cantidad: mejorCantidad } : null;
  });

  readonly filtrosProgreso = computed<{ key: string; label: string }[]>(() => {
    const list = this.sesiones();
    const filtros: { key: string; label: string }[] = [{ key: 'todas', label: 'Todas' }];
    const vistas = new Set<string>();
    let tieneGeneral = false;

    for (const s of list) {
      const raw = (s.rutina || '').trim();
      if (!raw || raw === '(General)') {
        tieneGeneral = true;
      } else if (!vistas.has(raw)) {
        vistas.add(raw);
        filtros.push({ key: raw, label: raw });
      }
    }

    if (tieneGeneral) {
      filtros.push({ key: '__general__', label: 'General' });
    }

    return filtros;
  });

  readonly sesionesFiltradas = computed<Sesion[]>(() => {
    const filtro = this.filtroRutinaProgreso();
    const list = this.sesiones();
    if (filtro === 'todas') return list;
    if (filtro === '__general__') {
      return list.filter((s) => {
        const raw = (s.rutina || '').trim();
        return !raw || raw === '(General)';
      });
    }
    return list.filter((s) => (s.rutina || '').trim() === filtro);
  });

  readonly perfilFechaNacimiento = signal<string>('');
  readonly maxDate = this.fechaLocalHoy();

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
  readonly isClosingConfig = signal<boolean>(false);
  readonly isClosingEjercicio = signal<boolean>(false);
  readonly showPasswordActual = signal<boolean>(false);
  readonly showPasswordNueva = signal<boolean>(false);
  readonly showPasswordConfirmar = signal<boolean>(false);

  private lastFocusedElement: HTMLElement | null = null;
  private initialPerfilSnapshot = {
    nombre: '',
    correo: '',
    fechaNacimiento: '',
    peso: '',
    objetivoTipo: '',
    objetivoCustom: ''
  };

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
  readonly alertToastClosing = signal<boolean>(false);

  private alertAutoHideTimer: ReturnType<typeof setTimeout> | null = null;
  private alertExitAnimTimer: ReturnType<typeof setTimeout> | null = null;

  readonly confirmandoCompletarId = signal<string | null>(null);
  readonly completandoRutinaId = signal<string | null>(null);
  readonly errorCompletarRutinaId = signal<string | null>(null);
  readonly confirmandoEliminarRutinaId = signal<string | null>(null);

  readonly filtroEstadoLecturas = signal<'todos' | EstadoLectura>('todos');
  readonly busquedaLecturas = signal<string>('');
  readonly actualizandoLibroId = signal<string | null>(null);
  readonly errorActualizarLibro = signal<{ id: string; estado: EstadoLectura } | null>(null);
  readonly confirmandoEliminarLibroId = signal<string | null>(null);

  private completarTimer: ReturnType<typeof setTimeout> | null = null;
  private eliminarRutinaTimer: ReturnType<typeof setTimeout> | null = null;
  private eliminarLibroTimer: ReturnType<typeof setTimeout> | null = null;

  readonly conteosLecturas = computed(() => {
    const lista = this.libros();
    return {
      todos: lista.length,
      leyendo: lista.filter((l) => l.estado === 'leyendo').length,
      pendiente: lista.filter((l) => l.estado === 'pendiente').length,
      terminado: lista.filter((l) => l.estado === 'terminado').length
    };
  });

  readonly librosFiltrados = computed<Libro[]>(() => {
    const filtro = this.filtroEstadoLecturas();
    const q = this.normalizarTexto(this.busquedaLecturas());
    return this.libros().filter((l) => {
      if (filtro !== 'todos' && l.estado !== filtro) return false;
      if (!q) return true;
      const hay = [l.titulo, l.autor, l.categoria]
        .map((v) => this.normalizarTexto(v || ''))
        .some((v) => v.includes(q));
      return hay;
    });
  });

  nuevaRutina = {
    nombre: '',
    descripcion: ''
  };

  nuevaSesion = {
    fecha: this.fechaLocalHoy(),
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
    const initialFrag = this.route.snapshot.fragment;
    if (!initialFrag || !['inicio', 'rutinas', 'progreso', 'lecturas'].includes(initialFrag)) {
      this.activeSection.set(this.prefVistaInicial());
    }

    // Escuchar hash para navegación SPA interna (#inicio, #rutinas, #progreso, #lecturas)
    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frag) => {
        if (frag && ['inicio', 'rutinas', 'progreso', 'lecturas'].includes(frag)) {
          this.activeSection.set(frag as any);
        }
        setTimeout(() => this.refreshIcons(), 50);
      });

    // Parámetro opcional (?empty=1) para verificar estados vacíos de cuenta nueva sin alterar datos reales
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.previewEmptyInicio.set(params.get('empty') === '1');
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

    this.iniciarMonitorInactividad();
  }

  ngAfterViewInit(): void {
    this.refreshIcons();
  }

  ngOnDestroy(): void {
    this.detenerMonitorInactividad();
    this.limpiarTimersAlertaSeccion();
    if (this.restablecerPrefsTimer) {
      clearTimeout(this.restablecerPrefsTimer);
      this.restablecerPrefsTimer = null;
    }
  }

  private limpiarTimersAlertaSeccion(): void {
    if (this.alertAutoHideTimer) {
      clearTimeout(this.alertAutoHideTimer);
      this.alertAutoHideTimer = null;
    }
    if (this.alertExitAnimTimer) {
      clearTimeout(this.alertExitAnimTimer);
      this.alertExitAnimTimer = null;
    }
    this.alertToastClosing.set(false);
  }

  private limpiarAlertasSeccion(): void {
    this.limpiarTimersAlertaSeccion();
    this.alertRutinas.set(null);
    this.alertProgreso.set(null);
    this.alertLecturas.set(null);
  }

  private mostrarAlertaSeccion(
    seccion: 'rutinas' | 'progreso' | 'lecturas',
    alerta: { mensaje: string; tipo: string } | null
  ): void {
    this.limpiarTimersAlertaSeccion();
    const target =
      seccion === 'rutinas'
        ? this.alertRutinas
        : seccion === 'progreso'
          ? this.alertProgreso
          : this.alertLecturas;

    target.set(alerta);
    if (!alerta) return;

    if (alerta.tipo === 'success' || alerta.tipo === 'info') {
      const duracionSalida = this.prefReducirAnimaciones() ? 0 : 180;
      this.alertAutoHideTimer = setTimeout(() => {
        this.alertAutoHideTimer = null;
        if (duracionSalida === 0) {
          target.set(null);
          return;
        }
        this.alertToastClosing.set(true);
        this.alertExitAnimTimer = setTimeout(() => {
          this.alertExitAnimTimer = null;
          this.alertToastClosing.set(false);
          target.set(null);
        }, duracionSalida);
      }, 4000);
    }
  }

  setSection(section: 'inicio' | 'rutinas' | 'progreso' | 'lecturas'): void {
    this.limpiarAlertasSeccion();
    this.activeSection.set(section);
    this.mobileNavOpen.set(false);
    if (section === 'progreso') {
      this.formProgresoOpen.set(false);
    }
    if (section === 'rutinas') {
      this.formRutinaOpen.set(false);
      this.cancelarConfirmacionCompletar();
      this.cancelarConfirmacionEliminarRutina();
    }
    if (section === 'lecturas') {
      this.formLibroOpen.set(false);
      this.cancelarConfirmacionEliminarLibro();
    }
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
    this.tabConfig.set('objetivo');
    setTimeout(() => {
      const target = document.querySelector<HTMLElement>('#panel-objetivo .config-chip, #cfg-objetivo-custom');
      target?.focus();
    }, 60);
  }

  irAEntrenarHoy(): void {
    this.nuevaSesion.fecha = this.formatLocalYYYYMMDD(new Date());
    this.alertProgreso.set(null);
    this.setSection('progreso');
    this.formProgresoOpen.set(true);
  }

  irARegistrarLectura(): void {
    this.alertLecturas.set(null);
    this.setSection('lecturas');
    this.formLibroOpen.set(true);
  }

  irACrearRutina(): void {
    this.alertRutinas.set(null);
    this.setSection('rutinas');
    this.formRutinaOpen.set(true);
  }

  parsePesoValido(peso: unknown): number | null {
    if (peso === null || peso === undefined || String(peso).trim() === '') return null;
    const num = Number(peso);
    if (!Number.isFinite(num) || num <= 0) return null;
    return num;
  }

  private fechaLocalHoy(): string {
    return this.formatLocalYYYYMMDD(new Date());
  }

  setFiltroProgreso(filtro: string): void {
    this.filtroRutinaProgreso.set(filtro);
    setTimeout(() => this.refreshIcons(), 50);
  }

  private formatLocalYYYYMMDD(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // --- MODAL DE CONFIGURACIÓN ESTILO CLAUDE ---
  abrirModalConfig(): void {
    if (!this.configModalOpen()) {
      this.lastFocusedElement = document.activeElement as HTMLElement | null;
    }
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
    this.syncPerfilSnapshot();
    this.passwordForm = {
      passwordActual: '',
      passwordNueva: '',
      confirmarPassword: ''
    };
    this.showPasswordActual.set(false);
    this.showPasswordNueva.set(false);
    this.showPasswordConfirmar.set(false);
    this.isClosingConfig.set(false);
    this.alertPerfil.set(null);
    this.alertPassword.set(null);
    this.alertDatos.set(null);
    this.alertPreferencias.set(null);
    this.alertAyuda.set(null);
    this.cancelarRestablecerPrefs();
    this.infoAppTextoFallback.set(null);
    this.tabConfig.set('perfil');
    this.configModalOpen.set(true);
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      this.refreshIcons();
      if (this.tabConfig() === 'perfil') {
        document.getElementById('cfg-nombre')?.focus();
      }
    }, 50);
  }

  private syncPerfilSnapshot(): void {
    this.initialPerfilSnapshot = {
      nombre: this.perfilForm.nombre,
      correo: this.perfilForm.correo,
      fechaNacimiento: this.perfilFechaNacimiento(),
      peso: this.perfilForm.peso !== null && this.perfilForm.peso !== undefined ? String(this.perfilForm.peso) : '',
      objetivoTipo: this.cfgObjetivoTipo(),
      objetivoCustom: this.cfgObjetivoPersonalizado()
    };
  }

  hasPerfilChanges(): boolean {
    const pesoActual = this.perfilForm.peso !== null && this.perfilForm.peso !== undefined ? String(this.perfilForm.peso) : '';
    return (
      this.perfilForm.nombre !== this.initialPerfilSnapshot.nombre ||
      this.perfilForm.correo !== this.initialPerfilSnapshot.correo ||
      this.perfilFechaNacimiento() !== this.initialPerfilSnapshot.fechaNacimiento ||
      pesoActual !== this.initialPerfilSnapshot.peso ||
      this.cfgObjetivoTipo() !== this.initialPerfilSnapshot.objetivoTipo ||
      this.cfgObjetivoPersonalizado() !== this.initialPerfilSnapshot.objetivoCustom
    );
  }

  isPasswordFormValid(): boolean {
    const { passwordActual, passwordNueva, confirmarPassword } = this.passwordForm;
    return Boolean(
      passwordActual &&
      passwordNueva.length >= 6 &&
      passwordNueva === confirmarPassword
    );
  }

  cerrarModalConfig(): void {
    if (!this.configModalOpen() || this.isClosingConfig()) return;
    this.isClosingConfig.set(true);
    setTimeout(() => {
      this.configModalOpen.set(false);
      this.isClosingConfig.set(false);
      this.passwordForm = { passwordActual: '', passwordNueva: '', confirmarPassword: '' };
      this.showPasswordActual.set(false);
      this.showPasswordNueva.set(false);
      this.showPasswordConfirmar.set(false);
      this.alertPerfil.set(null);
      this.alertPassword.set(null);
      this.alertDatos.set(null);
      document.body.style.overflow = '';
      this.lastFocusedElement?.focus();
      this.lastFocusedElement = null;
    }, 120);
  }

  togglePasswordVisibility(field: 'actual' | 'nueva' | 'confirmar'): void {
    if (field === 'actual') {
      this.showPasswordActual.update((v) => !v);
    } else if (field === 'nueva') {
      this.showPasswordNueva.update((v) => !v);
    } else {
      this.showPasswordConfirmar.update((v) => !v);
    }
  }

  @HostListener('window:keydown.escape')
  onEscapeKey(): void {
    if (this.configModalOpen()) {
      this.cerrarModalConfig();
    } else if (this.modalEjercicioOpen()) {
      this.cerrarModalEjercicio();
    }
  }

  @HostListener('window:keydown', ['$event'])
  onModalKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || (!this.configModalOpen() && !this.modalEjercicioOpen())) return;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) return;

    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none' && el.offsetParent !== null;
    });

    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('config-overlay')) {
      this.cerrarModalConfig();
    }
  }

  onEjercicioBackdropClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('modal-overlay')) {
      this.cerrarModalEjercicio();
    }
  }

  setTabConfig(tab: 'perfil' | 'objetivo' | 'seguridad' | 'preferencias' | 'datos' | 'ayuda'): void {
    this.tabConfig.set(tab);
  }

  onTablistKeydown(event: KeyboardEvent): void {
    const orden: ('perfil' | 'objetivo' | 'seguridad' | 'preferencias' | 'datos' | 'ayuda')[] = [
      'perfil', 'objetivo', 'seguridad', 'preferencias', 'datos', 'ayuda'
    ];
    const currentIndex = orden.indexOf(this.tabConfig());
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % orden.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + orden.length) % orden.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = orden.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = orden[nextIndex];
      this.setTabConfig(nextTab);
      document.getElementById(`tab-btn-${nextTab}`)?.focus();
    }
  }

  private leerPrefVistaInicial(): 'inicio' | 'rutinas' | 'progreso' | 'lecturas' {
    try {
      const saved = localStorage.getItem(this.prefVistaKey);
      if (saved && (this.vistasPermitidas as readonly string[]).includes(saved)) {
        return saved as 'inicio' | 'rutinas' | 'progreso' | 'lecturas';
      }
    } catch {
      // Almacenamiento bloqueado o modo privado
    }
    return 'inicio';
  }

  private leerPrefReducirAnimaciones(): boolean {
    try {
      const saved = localStorage.getItem(this.prefMotionKey);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // Almacenamiento bloqueado o modo privado
    }
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  onVistaInicialChange(valor: string): void {
    if (!(this.vistasPermitidas as readonly string[]).includes(valor)) return;
    const vista = valor as 'inicio' | 'rutinas' | 'progreso' | 'lecturas';
    this.prefVistaInicial.set(vista);
    try {
      localStorage.setItem(this.prefVistaKey, vista);
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }

  readonly perfilInicialGuardada = computed<string>(() => {
    const nombre = (this.authService.currentUser()?.nombre || '').trim();
    return nombre ? nombre.charAt(0).toUpperCase() : '?';
  });

  readonly ultimaSesionFecha = computed<string>(() => {
    const list = this.sesiones();
    if (list.length === 0 || !list[0]?.fecha) return 'Sin sesiones';
    const fecha = String(list[0].fecha).slice(0, 10);
    return fecha.length === 10 ? fecha : 'Sin sesiones';
  });

  readonly vistaPreviaObjetivoConsejo = computed<string>(() => {
    const tipo = this.cfgObjetivoTipo();
    if (tipo === 'otro') {
      const custom = this.cfgObjetivoPersonalizado().trim();
      if (!custom) {
        return 'Escribe tu objetivo para ver la recomendación.';
      }
      return this.obtenerGuiaParaObjetivo(custom).consejo;
    }
    return this.obtenerGuiaParaObjetivo(tipo || 'Equilibrio integral').consejo;
  });

  readonly resumenDatosTexto = computed<string>(() => {
    const nRutinas = this.rutinas().length;
    const nSesiones = this.sesiones().length;
    const nLibros = this.libros().length;
    const tRutinas = `${nRutinas} ${nRutinas === 1 ? 'rutina' : 'rutinas'}`;
    const tSesiones = `${nSesiones} ${nSesiones === 1 ? 'sesión' : 'sesiones'}`;
    const tLibros = `${nLibros} ${nLibros === 1 ? 'libro' : 'libros'}`;
    return `Se incluirán: ${tRutinas}, ${tSesiones} y ${tLibros}.`;
  });

  getPasswordStrength(): { score: number; segments: number; label: 'Débil' | 'Media' | 'Fuerte'; level: 'weak' | 'medium' | 'strong' } {
    const pwd = this.passwordForm.passwordNueva || '';
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;

    let tipos = 0;
    if (/[a-z]/.test(pwd)) tipos += 1;
    if (/[A-Z]/.test(pwd)) tipos += 1;
    if (/[0-9]/.test(pwd)) tipos += 1;
    if (/[^a-zA-Z0-9]/.test(pwd)) tipos += 1;

    if (tipos >= 2) score += 1;
    if (tipos >= 3) score += 1;

    if (score <= 1) {
      return { score, segments: 1, label: 'Débil', level: 'weak' };
    }
    if (score === 2) {
      return { score, segments: 2, label: 'Media', level: 'medium' };
    }
    return { score, segments: 3, label: 'Fuerte', level: 'strong' };
  }

  private leerPrefMetaSemanal(): string {
    try {
      const saved = localStorage.getItem(this.prefMetaSemanalKey);
      if (saved && this.metasPermitidas.includes(saved)) {
        return saved;
      }
    } catch {
      // Almacenamiento bloqueado o modo privado
    }
    return 'Sin meta';
  }

  private leerPrefPrimerDia(): 'lunes' | 'domingo' {
    try {
      const saved = localStorage.getItem(this.prefPrimerDiaKey);
      if (saved && (this.primerosDiasPermitidos as readonly string[]).includes(saved)) {
        return saved as 'lunes' | 'domingo';
      }
    } catch {
      // Almacenamiento bloqueado o modo privado
    }
    return 'lunes';
  }

  private leerPrefInactividad(): 'nunca' | '15' | '30' | '60' {
    try {
      const saved = localStorage.getItem(this.prefInactividadKey);
      if (saved && (this.inactividadPermitida as readonly string[]).includes(saved)) {
        return saved as 'nunca' | '15' | '30' | '60';
      }
    } catch {
      // Almacenamiento bloqueado o modo privado
    }
    return 'nunca';
  }

  onMetaSemanalChange(valor: string): void {
    if (!this.metasPermitidas.includes(valor)) return;
    this.prefMetaSemanal.set(valor);
    try {
      localStorage.setItem(this.prefMetaSemanalKey, valor);
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }

  onPrimerDiaChange(valor: string): void {
    if (!(this.primerosDiasPermitidos as readonly string[]).includes(valor)) return;
    const dia = valor as 'lunes' | 'domingo';
    this.prefPrimerDia.set(dia);
    try {
      localStorage.setItem(this.prefPrimerDiaKey, dia);
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }

  onInactividadChange(valor: string): void {
    if (!(this.inactividadPermitida as readonly string[]).includes(valor)) return;
    const minutos = valor as 'nunca' | '15' | '30' | '60';
    this.prefInactividad.set(minutos);
    try {
      localStorage.setItem(this.prefInactividadKey, minutos);
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
    this.inactividadAvisoVisible.set(false);
    this.iniciarMonitorInactividad();
  }

  iniciarRestablecerPrefs(): void {
    if (this.restablecerPrefsTimer) {
      clearTimeout(this.restablecerPrefsTimer);
    }
    this.confirmandoRestablecerPrefs.set(true);
    this.restablecerPrefsTimer = setTimeout(() => {
      this.confirmandoRestablecerPrefs.set(false);
      this.restablecerPrefsTimer = null;
    }, 5000);
  }

  cancelarRestablecerPrefs(): void {
    if (this.restablecerPrefsTimer) {
      clearTimeout(this.restablecerPrefsTimer);
      this.restablecerPrefsTimer = null;
    }
    this.confirmandoRestablecerPrefs.set(false);
  }

  confirmarRestablecerPrefs(): void {
    this.cancelarRestablecerPrefs();
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('smb_pref_')) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
    this.prefVistaInicial.set('inicio');
    this.prefReducirAnimaciones.set(this.leerPrefReducirAnimaciones());
    this.prefPrimerDia.set('lunes');
    this.prefMetaSemanal.set('Sin meta');
    this.prefInactividad.set('nunca');
    this.inactividadAvisoVisible.set(false);
    this.detenerMonitorInactividad();
    this.alertPreferencias.set({ mensaje: 'Preferencias restablecidas correctamente.', tipo: 'success' });
  }

  private iniciarMonitorInactividad(): void {
    this.detenerMonitorInactividad();
    if (this.prefInactividad() === 'nunca' || typeof window === 'undefined') return;

    this.ngZone.runOutsideAngular(() => {
      if (!this.inactividadListenersActivos) {
        window.addEventListener('pointerdown', this.onActividadUsuario, { passive: true });
        window.addEventListener('keydown', this.onActividadUsuario, { passive: true });
        window.addEventListener('scroll', this.onActividadUsuario, { passive: true });
        this.inactividadListenersActivos = true;
      }
      this.programarTimerInactividad();
    });
  }

  private detenerMonitorInactividad(): void {
    if (this.inactividadTimer) {
      clearTimeout(this.inactividadTimer);
      this.inactividadTimer = null;
    }
    if (this.inactividadCountdownTimer) {
      clearTimeout(this.inactividadCountdownTimer);
      this.inactividadCountdownTimer = null;
    }
    if (this.inactividadListenersActivos && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.onActividadUsuario);
      window.removeEventListener('keydown', this.onActividadUsuario);
      window.removeEventListener('scroll', this.onActividadUsuario);
      this.inactividadListenersActivos = false;
    }
  }

  private programarTimerInactividad(): void {
    if (this.inactividadTimer) {
      clearTimeout(this.inactividadTimer);
      this.inactividadTimer = null;
    }
    const mins = Number(this.prefInactividad());
    if (!Number.isFinite(mins) || mins <= 0) return;

    this.inactividadTimer = setTimeout(() => {
      this.ngZone.run(() => {
        this.inactividadAvisoVisible.set(true);
        this.inactividadCountdownTimer = setTimeout(() => {
          this.inactividadAvisoVisible.set(false);
          this.logout();
        }, 60000);
      });
    }, mins * 60000);
  }

  seguirConectado(): void {
    if (this.inactividadCountdownTimer) {
      clearTimeout(this.inactividadCountdownTimer);
      this.inactividadCountdownTimer = null;
    }
    this.inactividadAvisoVisible.set(false);
    this.iniciarMonitorInactividad();
  }

  toggleFaq(index: number): void {
    this.faqAbiertaIndex.update((actual) => (actual === index ? null : index));
  }

  copiarInfoApp(): void {
    const ancho = typeof window !== 'undefined' ? window.innerWidth : 0;
    const alto = typeof window !== 'undefined' ? window.innerHeight : 0;
    const resW = typeof screen !== 'undefined' ? screen.width : 0;
    const resH = typeof screen !== 'undefined' ? screen.height : 0;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const info = [
      'App: SMB — Salud Mental y Bienestar',
      `Fecha: ${this.fechaLocalHoy()}`,
      `Navegador: ${ua}`,
      `Ventana: ${ancho}x${alto}`,
      `Resolución: ${resW}x${resH}`
    ].join('\n');

    this.alertAyuda.set(null);
    this.infoAppTextoFallback.set(null);

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(info).then(
        () => {
          this.alertAyuda.set({ mensaje: 'Información técnica copiada al portapapeles.', tipo: 'success' });
        },
        () => {
          this.infoAppTextoFallback.set(info);
          this.alertAyuda.set({ mensaje: 'No se pudo copiar automáticamente. Cópialo manualmente desde el campo.', tipo: 'warning' });
        }
      );
    } else {
      this.infoAppTextoFallback.set(info);
      this.alertAyuda.set({ mensaje: 'Copia manualmente la información desde el campo inferior.', tipo: 'warning' });
    }
  }

  toggleReducirAnimaciones(): void {
    const next = !this.prefReducirAnimaciones();
    this.prefReducirAnimaciones.set(next);
    try {
      localStorage.setItem(this.prefMotionKey, String(next));
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }

  descargarDatosJson(): void {
    if (this.isInitialLoading() || this.isExportingDatos()) return;
    this.isExportingDatos.set(true);
    this.alertDatos.set(null);

    try {
      const user = this.authService.currentUser();
      const payload = {
        exportadoEl: this.fechaLocalHoy(),
        perfil: user ? {
          nombre: user.nombre,
          correo: user.correo,
          fechaNacimiento: user.fechaNacimiento ? String(user.fechaNacimiento).slice(0, 10) : null,
          peso: user.peso ?? null,
          objetivo: user.objetivoPersonal || user.objetivo || 'Equilibrio integral'
        } : null,
        rutinas: this.rutinas().map((r) => ({
          nombre: r.nombre,
          descripcion: r.descripcion || '',
          ejercicios: (r.ejercicios || []).map((e) => ({
            nombre: e.nombre,
            series: e.series,
            repeticiones: e.repeticiones,
            notas: e.notas || ''
          }))
        })),
        sesiones: this.sesiones().map((s) => ({
          fecha: String(s.fecha || '').slice(0, 10),
          rutina: s.rutina || '',
          peso: s.peso ?? null,
          notas: s.notas || ''
        })),
        libros: this.libros().map((l) => ({
          titulo: l.titulo,
          autor: l.autor || '',
          categoria: l.categoria || '',
          descripcion: l.descripcion || '',
          estado: l.estado
        }))
      };

      const json = JSON.stringify(payload, null, 2);
      this.triggerFileDownload(json, 'application/json;charset=utf-8', `smb-datos-${this.fechaLocalHoy()}.json`);
      this.alertDatos.set({ mensaje: 'Archivo JSON descargado correctamente.', tipo: 'success' });
    } catch {
      this.alertDatos.set({ mensaje: 'No se pudo generar el archivo JSON.', tipo: 'danger' });
    } finally {
      this.isExportingDatos.set(false);
    }
  }

  descargarSesionesCsv(): void {
    if (this.isInitialLoading() || this.sesiones().length === 0 || this.isExportingDatos()) return;
    this.isExportingDatos.set(true);
    this.alertDatos.set(null);

    try {
      const encabezado = 'fecha,rutina,peso,notas';
      const filas = this.sesiones().map((s) => {
        const fecha = String(s.fecha || '').slice(0, 10);
        const rutina = this.escapeCsvText(s.rutina || '');
        const peso = s.peso !== null && s.peso !== undefined && Number(s.peso) !== 0 ? String(s.peso) : '';
        const notas = this.escapeCsvText(s.notas || '');
        return `${this.escapeCsvText(fecha)},${rutina},${peso},${notas}`;
      });
      const csv = '\uFEFF' + [encabezado, ...filas].join('\r\n');
      this.triggerFileDownload(csv, 'text/csv;charset=utf-8', `smb-sesiones-${this.fechaLocalHoy()}.csv`);
      this.alertDatos.set({ mensaje: 'Archivo CSV descargado correctamente.', tipo: 'success' });
    } catch {
      this.alertDatos.set({ mensaje: 'No se pudo generar el archivo CSV.', tipo: 'danger' });
    } finally {
      this.isExportingDatos.set(false);
    }
  }

  descargarRutinasCsv(): void {
    if (this.isInitialLoading() || this.rutinas().length === 0 || this.isExportingDatos()) return;
    this.isExportingDatos.set(true);
    this.alertDatos.set(null);

    try {
      const encabezado = 'rutina,descripcion,ejercicio,series,repeticiones,notas';
      const filas: string[] = [];
      for (const r of this.rutinas()) {
        const nombre = this.escapeCsvText(r.nombre || '');
        const desc = this.escapeCsvText(r.descripcion || '');
        const ejercicios = r.ejercicios || [];
        if (ejercicios.length === 0) {
          filas.push(`${nombre},${desc},,,,`);
        } else {
          for (const e of ejercicios) {
            const ejNombre = this.escapeCsvText(e.nombre || '');
            const series = e.series !== null && e.series !== undefined ? String(e.series) : '';
            const reps = e.repeticiones !== null && e.repeticiones !== undefined ? String(e.repeticiones) : '';
            const notas = this.escapeCsvText(e.notas || '');
            filas.push(`${nombre},${desc},${ejNombre},${series},${reps},${notas}`);
          }
        }
      }
      const csv = '\uFEFF' + [encabezado, ...filas].join('\r\n');
      this.triggerFileDownload(csv, 'text/csv;charset=utf-8', `smb-rutinas-${this.fechaLocalHoy()}.csv`);
      this.alertDatos.set({ mensaje: 'Archivo CSV de rutinas descargado correctamente.', tipo: 'success' });
    } catch {
      this.alertDatos.set({ mensaje: 'No se pudo generar el archivo CSV de rutinas.', tipo: 'danger' });
    } finally {
      this.isExportingDatos.set(false);
    }
  }

  descargarLibrosCsv(): void {
    if (this.isInitialLoading() || this.libros().length === 0 || this.isExportingDatos()) return;
    this.isExportingDatos.set(true);
    this.alertDatos.set(null);

    try {
      const encabezado = 'titulo,autor,categoria,estado,descripcion';
      const filas = this.libros().map((l) => {
        const titulo = this.escapeCsvText(l.titulo || '');
        const autor = this.escapeCsvText(l.autor || '');
        const categoria = this.escapeCsvText(l.categoria || '');
        const estado = this.escapeCsvText(l.estado || '');
        const descripcion = this.escapeCsvText(l.descripcion || '');
        return `${titulo},${autor},${categoria},${estado},${descripcion}`;
      });
      const csv = '\uFEFF' + [encabezado, ...filas].join('\r\n');
      this.triggerFileDownload(csv, 'text/csv;charset=utf-8', `smb-libros-${this.fechaLocalHoy()}.csv`);
      this.alertDatos.set({ mensaje: 'Archivo CSV de libros descargado correctamente.', tipo: 'success' });
    } catch {
      this.alertDatos.set({ mensaje: 'No se pudo generar el archivo CSV de libros.', tipo: 'danger' });
    } finally {
      this.isExportingDatos.set(false);
    }
  }

  private escapeCsvText(valor: string): string {
    let text = String(valor ?? '');
    if (/^[=+\-@]/.test(text)) {
      text = `'${text}`;
    }
    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }

  private triggerFileDownload(content: string, mimeType: string, filename: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
          this.syncPerfilSnapshot();
          this.alertPerfil.set({
            mensaje: res.mensaje || 'Perfil actualizado exitosamente.',
            tipo: 'success'
          });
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
          this.showPasswordActual.set(false);
          this.showPasswordNueva.set(false);
          this.showPasswordConfirmar.set(false);
          this.alertPassword.set({
            mensaje: res.mensaje || 'Contraseña actualizada con éxito.',
            tipo: 'success'
          });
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
    this.loadError.set(null);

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
          this.loadError.set('No pudimos cargar tu información del servidor. Verifica tu conexión e inténtalo nuevamente.');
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
              this.mostrarAlertaSeccion('lecturas', {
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
    this.mostrarAlertaSeccion('rutinas', null);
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
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Rutina "${rutinaCreada.nombre}" creada con éxito.`, tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Error al crear rutina: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  iniciarConfirmacionEliminarRutina(rutina: Rutina): void {
    if (!rutina._id) return;
    if (this.eliminarRutinaTimer) clearTimeout(this.eliminarRutinaTimer);
    this.confirmandoEliminarRutinaId.set(rutina._id);
    this.eliminarRutinaTimer = setTimeout(() => {
      this.confirmandoEliminarRutinaId.set(null);
      this.eliminarRutinaTimer = null;
    }, 5000);
  }

  cancelarConfirmacionEliminarRutina(): void {
    if (this.eliminarRutinaTimer) {
      clearTimeout(this.eliminarRutinaTimer);
      this.eliminarRutinaTimer = null;
    }
    this.confirmandoEliminarRutinaId.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  eliminarRutina(rutina: Rutina): void {
    if (!rutina._id) return;
    this.cancelarConfirmacionEliminarRutina();

    this.rutinaService.eliminarRutina(rutina._id).subscribe({
      next: () => {
        this.rutinas.update((list) => list.filter((r) => r._id !== rutina._id));
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Rutina "${rutina.nombre}" eliminada correctamente.`, tipo: 'info' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Error al eliminar rutina: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  ultimaVezRutina(rutina: Rutina): string | null {
    const target = (rutina.nombre || '').trim().toLowerCase();
    if (!target) return null;
    const fechas = this.sesiones()
      .filter((s) => (s.rutina || '').trim().toLowerCase() === target && Boolean(s.fecha))
      .map((s) => ('' + s.fecha).split('T')[0])
      .filter((f) => f.length >= 10)
      .sort((a, b) => b.localeCompare(a));
    return fechas.length > 0 ? fechas[0] : null;
  }

  yaRegistradaHoy(rutina: Rutina): boolean {
    const target = (rutina.nombre || '').trim().toLowerCase();
    if (!target) return false;
    const hoy = this.fechaLocalHoy();
    return this.sesiones().some(
      (s) => ('' + (s.fecha || '')).split('T')[0] === hoy && (s.rutina || '').trim().toLowerCase() === target
    );
  }

  iniciarConfirmacionCompletar(rutina: Rutina): void {
    if (!rutina._id || this.yaRegistradaHoy(rutina) || this.completandoRutinaId() === rutina._id) return;
    if (this.completarTimer) clearTimeout(this.completarTimer);
    this.errorCompletarRutinaId.set(null);
    this.confirmandoCompletarId.set(rutina._id);
    this.completarTimer = setTimeout(() => {
      this.confirmandoCompletarId.set(null);
      this.completarTimer = null;
    }, 5000);
  }

  cancelarConfirmacionCompletar(): void {
    if (this.completarTimer) {
      clearTimeout(this.completarTimer);
      this.completarTimer = null;
    }
    this.confirmandoCompletarId.set(null);
  }

  confirmarCompletarHoy(rutina: Rutina): void {
    if (!rutina._id || this.completandoRutinaId() === rutina._id) return;
    this.cancelarConfirmacionCompletar();
    this.errorCompletarRutinaId.set(null);
    this.completandoRutinaId.set(rutina._id);

    this.sesionService.crearSesion({
      fecha: this.fechaLocalHoy(),
      rutina: rutina.nombre,
      peso: null,
      notas: ''
    }).subscribe({
      next: (sesionCreada) => {
        this.sesiones.update((list) => [sesionCreada, ...list]);
        this.completandoRutinaId.set(null);
        this.mostrarAlertaSeccion('rutinas', {
          mensaje: `Sesión "${rutina.nombre}" registrada para hoy.`,
          tipo: 'success'
        });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.completandoRutinaId.set(null);
        this.errorCompletarRutinaId.set(rutina._id!);
        this.mostrarAlertaSeccion('rutinas', {
          mensaje: `Error al registrar sesión de "${rutina.nombre}": ${err.message}`,
          tipo: 'danger'
        });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- MODAL AGREGAR EJERCICIO ---
  abrirModalEjercicio(rutina: Rutina): void {
    if (!this.modalEjercicioOpen()) {
      this.lastFocusedElement = document.activeElement as HTMLElement | null;
    }
    this.activeRutinaForEjercicio.set(rutina);
    this.nuevoEjercicio = { nombre: '', series: 4, repeticiones: 12, notas: '' };
    this.isClosingEjercicio.set(false);
    this.modalEjercicioOpen.set(true);
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      this.refreshIcons();
      document.getElementById('ejercicio-nombre')?.focus();
    }, 50);
  }

  cerrarModalEjercicio(): void {
    if (!this.modalEjercicioOpen() || this.isClosingEjercicio()) return;
    this.isClosingEjercicio.set(true);
    setTimeout(() => {
      this.modalEjercicioOpen.set(false);
      this.isClosingEjercicio.set(false);
      this.activeRutinaForEjercicio.set(null);
      document.body.style.overflow = '';
      this.lastFocusedElement?.focus();
      this.lastFocusedElement = null;
    }, 120);
  }

  guardarEjercicio(): void {
    const rutina = this.activeRutinaForEjercicio();
    if (!rutina || !rutina._id) return;

    const nombre = this.nuevoEjercicio.nombre.trim();
    if (!nombre) return;

    const series = Number(this.nuevoEjercicio.series);
    const repeticiones = Number(this.nuevoEjercicio.repeticiones);

    if (!Number.isInteger(series) || series < 1 || series > 100) {
      this.mostrarAlertaSeccion('rutinas', { mensaje: 'Las series deben ser un número entero entre 1 y 100.', tipo: 'warning' });
      return;
    }

    if (!Number.isInteger(repeticiones) || repeticiones < 1 || repeticiones > 500) {
      this.mostrarAlertaSeccion('rutinas', { mensaje: 'Las repeticiones deben ser un número entero entre 1 y 500.', tipo: 'warning' });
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
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Ejercicio agregado a "${rutina.nombre}".`, tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.mostrarAlertaSeccion('rutinas', { mensaje: `Error al agregar ejercicio: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- CRUD PROGRESO / SESIONES ---
  toggleFormProgreso(): void {
    this.formProgresoOpen.update((v) => !v);
    this.mostrarAlertaSeccion('progreso', null);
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
        this.mostrarAlertaSeccion('progreso', { mensaje: 'Entrenamiento registrado con éxito.', tipo: 'success' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.mostrarAlertaSeccion('progreso', { mensaje: `Error al registrar sesión: ${err.message}`, tipo: 'danger' });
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
        this.mostrarAlertaSeccion('progreso', { mensaje: 'Registro de entrenamiento eliminado.', tipo: 'info' });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.mostrarAlertaSeccion('progreso', { mensaje: `Error al eliminar registro: ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  // --- MÓDULO MENTAL (LECTURAS) ---
  toggleFormLibro(): void {
    this.formLibroOpen.update((v) => !v);
    this.mostrarAlertaSeccion('lecturas', null);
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
          this.mostrarAlertaSeccion('lecturas', {
            mensaje: `Lectura "${libroCreado.titulo}" registrada con éxito.`,
            tipo: 'success'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.mostrarAlertaSeccion('lecturas', {
            mensaje: `Error al registrar lectura: ${err.error?.mensaje || err.message}`,
            tipo: 'danger'
          });
          setTimeout(() => this.refreshIcons(), 50);
        }
      });
  }
  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  setFiltroEstadoLecturas(estado: 'todos' | EstadoLectura): void {
    this.filtroEstadoLecturas.set(estado);
  }

  limpiarFiltrosLecturas(): void {
    this.filtroEstadoLecturas.set('todos');
    this.busquedaLecturas.set('');
  }

  estadoLecturaLabel(estado: EstadoLectura | string): string {
    if (estado === 'leyendo') return 'Leyendo';
    if (estado === 'terminado') return 'Terminado';
    return 'Pendiente';
  }

  accionLibroLabel(estado: EstadoLectura | string): string {
    if (estado === 'pendiente') return 'Empezar a leer';
    if (estado === 'leyendo') return 'Marcar como terminado';
    return 'Releer';
  }

  siguienteEstadoLibro(estado: EstadoLectura | string): EstadoLectura {
    if (estado === 'pendiente') return 'leyendo';
    if (estado === 'leyendo') return 'terminado';
    return 'leyendo';
  }

  actualizarEstadoLibro(libro: Libro, nuevoEstado: string): void {
    if (!libro._id || this.actualizandoLibroId() === libro._id) return;
    const estado = nuevoEstado as EstadoLectura;
    this.errorActualizarLibro.set(null);
    this.actualizandoLibroId.set(libro._id);

    this.libroService.actualizarEstado(libro._id, estado).subscribe({
      next: (actualizado) => {
        this.libros.update((list) =>
          list.map((l) => (l._id === libro._id ? { ...l, estado: actualizado.estado } : l))
        );
        this.actualizandoLibroId.set(null);
        this.mostrarAlertaSeccion('lecturas', {
          mensaje: `Estado de "${libro.titulo}" actualizado a ${this.estadoLecturaLabel(estado)}.`,
          tipo: 'success'
        });
        setTimeout(() => this.refreshIcons(), 50);
      },
      error: (err) => {
        this.actualizandoLibroId.set(null);
        this.errorActualizarLibro.set({ id: libro._id!, estado });
        this.mostrarAlertaSeccion('lecturas', { mensaje: `Error al actualizar "${libro.titulo}": ${err.message}`, tipo: 'danger' });
        setTimeout(() => this.refreshIcons(), 50);
      }
    });
  }

  iniciarConfirmacionEliminarLibro(libro: Libro): void {
    if (!libro._id) return;
    if (this.eliminarLibroTimer) clearTimeout(this.eliminarLibroTimer);
    this.confirmandoEliminarLibroId.set(libro._id);
    this.eliminarLibroTimer = setTimeout(() => {
      this.confirmandoEliminarLibroId.set(null);
      this.eliminarLibroTimer = null;
    }, 5000);
  }

  cancelarConfirmacionEliminarLibro(): void {
    if (this.eliminarLibroTimer) {
      clearTimeout(this.eliminarLibroTimer);
      this.eliminarLibroTimer = null;
    }
    this.confirmandoEliminarLibroId.set(null);
    setTimeout(() => this.refreshIcons(), 50);
  }

  eliminarLibro(libro: Libro): void {
    if (!libro._id) return;
    this.cancelarConfirmacionEliminarLibro();

    this.libroService.eliminarLibro(libro._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.libros.update((list) => list.filter((l) => l._id !== libro._id));
          this.mostrarAlertaSeccion('lecturas', {
            mensaje: `"${libro.titulo}" eliminado de tus lecturas.`,
            tipo: 'info'
          });
          setTimeout(() => this.refreshIcons(), 50);
        },
        error: (err) => {
          this.mostrarAlertaSeccion('lecturas', {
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
