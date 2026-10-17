// Proteger acceso: si no hay token, redirigir al login
if (typeof getToken === 'function' && !getToken()) {
  window.location.href = 'index.html';
}

// Datos de demostración en cliente para pruebas inmediatas antes del backend
let estadoApp = {
  rutinas: [
    {
      id: 1,
      nombre: 'Tren Superior',
      descripcion: 'Enfocada en pecho, hombro y tríceps',
      ejercicios: [
        { id: 1, nombre: 'Press de banca', series: 4, repeticiones: 10, notas: 'Codos a 45 grados' },
        { id: 2, nombre: 'Fondos en paralelas', series: 3, repeticiones: 12, notas: 'Controlar bajada' }
      ]
    },
    {
      id: 2,
      nombre: 'Pierna y Core',
      descripcion: 'Fuerza en tren inferior y zona media',
      ejercicios: [
        { id: 3, nombre: 'Sentadilla con barra', series: 4, repeticiones: 8, notas: 'Espalda recta' },
        { id: 4, nombre: 'Plancha isométrica', series: 3, repeticiones: 45, notas: 'Segundos' }
      ]
    }
  ],
  progreso: [
    { id: 1, fecha: '2026-10-15', rutina: 'Tren Superior', peso: 72.5, notas: 'Entrenamiento completo' },
    { id: 2, fecha: '2026-10-16', rutina: 'Pierna y Core', peso: 72.2, notas: 'Aumento de carga en sentadilla' }
  ],
  libros: [
    { id: 1, titulo: 'Hábitos Atómicos', autor: 'James Clear', categoria: 'Hábitos', descripcion: 'Cambios pequeños para resultados extraordinarios.', estado: 'leyendo' },
    { id: 2, titulo: 'El Poder del Ahora', autor: 'Eckhart Tolle', categoria: 'Mentalidad', descripcion: 'Guía hacia la iluminación espiritual y el presente.', estado: 'terminado' },
    { id: 3, titulo: 'Meditaciones', autor: 'Marco Aurelio', categoria: 'Filosofía', descripcion: 'Pensamientos estoicos para serenidad y disciplina.', estado: 'pendiente' },
    { id: 4, titulo: 'Can\'t Hurt Me', autor: 'David Goggins', categoria: 'Disciplina', descripcion: 'Superación personal a través de la fortaleza mental.', estado: 'pendiente' },
    { id: 5, titulo: 'El Obstáculo es el Camino', autor: 'Ryan Holiday', categoria: 'Estoicismo', descripcion: 'El arte de convertir las pruebas en triunfo.', estado: 'pendiente' }
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  // Mostrar nombre del usuario
  const usuario = typeof getUsuario === 'function' ? getUsuario() : null;
  const elNombre = document.getElementById('usuario-nombre');
  if (elNombre) {
    elNombre.textContent = usuario ? usuario.nombre : 'Usuario';
  }

  // Cerrar sesión
  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      if (typeof clearAuth === 'function') clearAuth();
      window.location.href = 'index.html';
    });
  }

  // Enrutamiento por Hash (#inicio, #rutinas, #progreso, #lecturas)
  window.addEventListener('hashchange', gestionarRuta);
  gestionarRuta();

  // Inicializar formularios y renderizado
  inicializarRutinas();
  inicializarProgreso();
  inicializarLecturas();
  actualizarMetricasDashboard();
});

// Control de vistas por hash
function gestionarRuta() {
  const hash = window.location.hash.replace('#', '') || 'inicio';
  const rutasValidas = ['inicio', 'rutinas', 'progreso', 'lecturas'];
  const seccionActiva = rutasValidas.includes(hash) ? hash : 'inicio';

  rutasValidas.forEach(ruta => {
    const sec = document.getElementById(`sec-${ruta}`);
    const nav = document.getElementById(`nav-link-${ruta}`);
    if (sec) sec.classList.toggle('active', ruta === seccionActiva);
    if (nav) nav.classList.toggle('active', ruta === seccionActiva);
  });

  if (seccionActiva === 'inicio') actualizarMetricasDashboard();
  if (seccionActiva === 'rutinas') renderizarRutinas();
  if (seccionActiva === 'progreso') renderizarProgreso();
  if (seccionActiva === 'lecturas') renderizarLecturas();
}

// -------------------------------------------------------------
// METRICAS DASHBOARD
// -------------------------------------------------------------
function actualizarMetricasDashboard() {
  const elRutinas = document.getElementById('dash-rutinas-total');
  const elProgreso = document.getElementById('dash-progreso-total');
  const elLecturas = document.getElementById('dash-lecturas-total');

  if (elRutinas) elRutinas.textContent = estadoApp.rutinas.length;
  if (elProgreso) elProgreso.textContent = estadoApp.progreso.length;
  if (elLecturas) elLecturas.textContent = estadoApp.libros.length;
}

// -------------------------------------------------------------
// SECCIÓN RUTINAS Y EJERCICIOS
// -------------------------------------------------------------
function inicializarRutinas() {
  const formRutina = document.getElementById('rutinas-form');
  if (formRutina) {
    formRutina.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = document.getElementById('rutinas-nombre').value.trim();
      const descripcion = document.getElementById('rutinas-descripcion').value.trim();

      if (!nombre) return;

      const nuevaRutina = {
        id: Date.now(),
        nombre,
        descripcion,
        ejercicios: []
      };

      estadoApp.rutinas.unshift(nuevaRutina);
      formRutina.reset();

      const collapseEl = document.getElementById('rutinas-form-wrap');
      if (collapseEl && window.bootstrap) {
        const bsCollapse = bootstrap.Collapse.getInstance(collapseEl) || new bootstrap.Collapse(collapseEl);
        bsCollapse.hide();
      }

      renderizarRutinas();
      actualizarSelectRutinasProgreso();
    });
  }

  // Formulario agregar ejercicio
  const formEjercicio = document.getElementById('form-ejercicio');
  if (formEjercicio) {
    formEjercicio.addEventListener('submit', (e) => {
      e.preventDefault();
      const rutinaId = parseInt(document.getElementById('ejercicio-rutina-id').value, 10);
      const nombre = document.getElementById('ejercicio-nombre').value.trim();
      const series = parseInt(document.getElementById('ejercicio-series').value, 10);
      const repeticiones = parseInt(document.getElementById('ejercicio-repeticiones').value, 10);
      const notas = document.getElementById('ejercicio-notas').value.trim();

      const rutina = estadoApp.rutinas.find(r => r.id === rutinaId);
      if (rutina && nombre) {
        rutina.ejercicios.push({ id: Date.now(), nombre, series, repeticiones, notas });
        renderizarRutinas();
      }

      formEjercicio.reset();
      const modalEl = document.getElementById('modal-ejercicio');
      if (modalEl && window.bootstrap) {
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();
      }
    });
  }

  actualizarSelectRutinasProgreso();
}

function renderizarRutinas() {
  const contenedor = document.getElementById('rutinas-lista');
  if (!contenedor) return;
  contenedor.innerHTML = '';

  if (estadoApp.rutinas.length === 0) {
    const col = document.createElement('div');
    col.className = 'col-12';
    const p = document.createElement('p');
    p.className = 'text-muted-custom small text-center py-4';
    p.textContent = 'No hay rutinas creadas todavía.';
    col.appendChild(p);
    contenedor.appendChild(col);
    return;
  }

  estadoApp.rutinas.forEach(rutina => {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6';

    const card = document.createElement('div');
    card.className = 'card card-smb p-3 h-100';

    const header = document.createElement('div');
    header.className = 'd-flex justify-content-between align-items-start mb-2';

    const h3 = document.createElement('h2');
    h3.className = 'h5 fw-bold mb-0';
    h3.textContent = rutina.nombre;

    const btnAddEj = document.createElement('button');
    btnAddEj.className = 'btn btn-sm btn-smb-secondary';
    btnAddEj.textContent = '+ Ejercicio';
    btnAddEj.addEventListener('click', () => abrirModalEjercicio(rutina.id, rutina.nombre));

    header.appendChild(h3);
    header.appendChild(btnAddEj);
    card.appendChild(header);

    if (rutina.descripcion) {
      const desc = document.createElement('p');
      desc.className = 'small text-muted-custom mb-3';
      desc.textContent = rutina.descripcion;
      card.appendChild(desc);
    }

    // Lista de ejercicios
    const ul = document.createElement('ul');
    ul.className = 'list-unstyled small mb-0';

    if (rutina.ejercicios.length === 0) {
      const li = document.createElement('li');
      li.className = 'text-muted-custom fst-italic';
      li.textContent = 'Sin ejercicios agregados.';
      ul.appendChild(li);
    } else {
      rutina.ejercicios.forEach(ej => {
        const li = document.createElement('li');
        li.className = 'py-1 border-top border-secondary-subtle d-flex justify-content-between';
        
        const spanNombre = document.createElement('span');
        spanNombre.textContent = `${ej.nombre} (${ej.series}x${ej.repeticiones})`;
        
        const spanNotas = document.createElement('span');
        spanNotas.className = 'text-muted-custom ms-2';
        spanNotas.textContent = ej.notas || '';

        li.appendChild(spanNombre);
        li.appendChild(spanNotas);
        ul.appendChild(li);
      });
    }

    card.appendChild(ul);
    col.appendChild(card);
    contenedor.appendChild(col);
  });
}

function abrirModalEjercicio(rutinaId, nombreRutina) {
  document.getElementById('ejercicio-rutina-id').value = rutinaId;
  const titulo = document.getElementById('modal-ejercicio-titulo');
  if (titulo) titulo.textContent = `Agregar ejercicio a: ${nombreRutina}`;

  const modalEl = document.getElementById('modal-ejercicio');
  if (modalEl && window.bootstrap) {
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
  }
}

// -------------------------------------------------------------
// SECCIÓN PROGRESO
// -------------------------------------------------------------
function inicializarProgreso() {
  const inputFecha = document.getElementById('progreso-fecha');
  if (inputFecha && !inputFecha.value) {
    inputFecha.value = new Date().toISOString().split('T')[0];
  }

  const formProgreso = document.getElementById('progreso-form');
  if (formProgreso) {
    formProgreso.addEventListener('submit', (e) => {
      e.preventDefault();
      const fecha = document.getElementById('progreso-fecha').value;
      const rutinaSelect = document.getElementById('progreso-rutina-select');
      const rutinaNombre = rutinaSelect.options[rutinaSelect.selectedIndex].text;
      const peso = parseFloat(document.getElementById('progreso-peso').value) || null;
      const notas = document.getElementById('progreso-notas').value.trim();

      if (!fecha) return;

      estadoApp.progreso.unshift({
        id: Date.now(),
        fecha,
        rutina: rutinaNombre,
        peso,
        notas
      });

      formProgreso.reset();
      inputFecha.value = new Date().toISOString().split('T')[0];

      const collapseEl = document.getElementById('progreso-form-wrap');
      if (collapseEl && window.bootstrap) {
        const bsCollapse = bootstrap.Collapse.getInstance(collapseEl) || new bootstrap.Collapse(collapseEl);
        bsCollapse.hide();
      }

      renderizarProgreso();
    });
  }
}

function actualizarSelectRutinasProgreso() {
  const select = document.getElementById('progreso-rutina-select');
  if (!select) return;
  select.innerHTML = '<option value="">(Sin rutina fija / General)</option>';

  estadoApp.rutinas.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.nombre;
    select.appendChild(opt);
  });
}

function renderizarProgreso() {
  const tbody = document.getElementById('progreso-tabla-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (estadoApp.progreso.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'text-center text-muted-custom py-4';
    td.textContent = 'No hay entrenamientos registrados aún.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  estadoApp.progreso.forEach(item => {
    const tr = document.createElement('tr');

    const tdFecha = document.createElement('td');
    tdFecha.textContent = item.fecha;

    const tdRutina = document.createElement('td');
    tdRutina.textContent = item.rutina;

    const tdPeso = document.createElement('td');
    tdPeso.textContent = item.peso ? `${item.peso} kg` : '-';

    const tdNotas = document.createElement('td');
    tdNotas.textContent = item.notas || '-';

    const tdAccion = document.createElement('td');
    tdAccion.className = 'text-end';
    const btnBorrar = document.createElement('button');
    btnBorrar.className = 'btn btn-sm btn-smb-secondary py-0 px-2';
    btnBorrar.textContent = 'Eliminar';
    btnBorrar.addEventListener('click', () => {
      estadoApp.progreso = estadoApp.progreso.filter(p => p.id !== item.id);
      renderizarProgreso();
    });
    tdAccion.appendChild(btnBorrar);

    tr.appendChild(tdFecha);
    tr.appendChild(tdRutina);
    tr.appendChild(tdPeso);
    tr.appendChild(tdNotas);
    tr.appendChild(tdAccion);
    tbody.appendChild(tr);
  });
}

// -------------------------------------------------------------
// SECCIÓN LECTURAS (MÓDULO MENTAL)
// -------------------------------------------------------------
function inicializarLecturas() {
  renderizarLecturas();
}

function renderizarLecturas() {
  const contenedor = document.getElementById('lecturas-lista');
  if (!contenedor) return;
  contenedor.innerHTML = '';

  estadoApp.libros.forEach(libro => {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';

    const card = document.createElement('div');
    card.className = 'card card-smb p-3 h-100 d-flex flex-column justify-content-between';

    const top = document.createElement('div');

    const cat = document.createElement('span');
    cat.className = 'badge bg-light text-secondary border border-secondary-subtle mb-2';
    cat.textContent = libro.categoria;

    const h3 = document.createElement('h2');
    h3.className = 'h6 fw-bold mb-1';
    h3.textContent = libro.titulo;

    const autor = document.createElement('p');
    autor.className = 'small text-muted-custom mb-2';
    autor.textContent = `Autor: ${libro.autor}`;

    const desc = document.createElement('p');
    desc.className = 'small mb-3';
    desc.textContent = libro.descripcion;

    top.appendChild(cat);
    top.appendChild(h3);
    top.appendChild(autor);
    top.appendChild(desc);

    const bottom = document.createElement('div');
    bottom.className = 'border-top border-secondary-subtle pt-2 d-flex justify-content-between align-items-center';

    const spanEstado = document.createElement('span');
    spanEstado.className = `badge badge-smb-${libro.estado}`;
    spanEstado.textContent = libro.estado.toUpperCase();

    const select = document.createElement('select');
    select.className = 'form-select form-select-sm form-select-smb w-auto';
    ['pendiente', 'leyendo', 'terminado'].forEach(est => {
      const opt = document.createElement('option');
      opt.value = est;
      opt.textContent = est.charAt(0).toUpperCase() + est.slice(1);
      if (libro.estado === est) opt.selected = true;
      select.appendChild(opt);
    });

    select.addEventListener('change', (e) => {
      libro.estado = e.target.value;
      spanEstado.className = `badge badge-smb-${libro.estado}`;
      spanEstado.textContent = libro.estado.toUpperCase();
    });

    bottom.appendChild(spanEstado);
    bottom.appendChild(select);

    card.appendChild(top);
    card.appendChild(bottom);
    col.appendChild(card);
    contenedor.appendChild(col);
  });
}
