// Configuración base de la API
const API_URL = 'http://localhost:3000/api';

// Obtiene el token JWT almacenado
function getToken() {
  return localStorage.getItem('smb_token');
}

// Guarda token y datos del usuario
function setAuth(token, usuario) {
  localStorage.setItem('smb_token', token);
  localStorage.setItem('smb_usuario', JSON.stringify(usuario));
}

// Elimina datos de sesión
function clearAuth() {
  localStorage.removeItem('smb_token');
  localStorage.removeItem('smb_usuario');
}

// Obtiene el usuario autenticado
function getUsuario() {
  const data = localStorage.getItem('smb_usuario');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

// Petición centralizada a la API con cabeceras y manejo de autorización
async function apiFetch(endpoint, opciones = {}) {
  const url = `${API_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(opciones.headers || {})
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const respuesta = await fetch(url, {
    ...opciones,
    headers
  });

  if (respuesta.status === 401) {
    clearAuth();
    if (!window.location.pathname.endsWith('index.html')) {
      window.location.href = 'index.html';
    }
  }

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const errorMsg = (datos && datos.mensaje) || 'Ocurrió un error en la solicitud.';
    throw new Error(errorMsg);
  }

  return datos;
}

// Muestra alertas de Bootstrap de forma segura usando textContent
function mostrarAlerta(contenedorId, mensaje, tipo = 'danger') {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor) return;

  contenedor.innerHTML = '';
  const alerta = document.createElement('div');
  alerta.className = `alert alert-${tipo} py-2 mb-3`;
  alerta.setAttribute('role', 'alert');
  alerta.textContent = mensaje;

  contenedor.appendChild(alerta);
}

// Limpia el contenedor de alertas
function limpiarAlerta(contenedorId) {
  const contenedor = document.getElementById(contenedorId);
  if (contenedor) {
    contenedor.innerHTML = '';
  }
}
