// Función compartida para proteger pantallas internas y redirigir al login si no hay sesión activa.
function checkSesion() {
  var usuario = sessionStorage.getItem('usuario');
  if (usuario === null || usuario === undefined || String(usuario).trim() === '') {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    var dest = 'index.html';
    if (path.indexOf('/pages/fisico/') !== -1 || path.indexOf('/pages/mental/') !== -1) {
      dest = '../../index.html';
    } else if (path.indexOf('/pages/') !== -1) {
      dest = '../index.html';
    }
    window.location.href = dest;
  }
}

// Clave de fecha unificada YYYY-MM-DD para calendario, racha y dashboard.
function fechaClave(fecha) {
  var d = fecha instanceof Date ? fecha : new Date(fecha);
  var anio = d.getFullYear();
  var mes = String(d.getMonth() + 1).padStart(2, '0');
  var dia = String(d.getDate()).padStart(2, '0');
  return anio + '-' + mes + '-' + dia;
}

// Convierte fechas sueltas (2026-9-20) al formato con ceros (2026-09-20).
function normalizarFechas(dias) {
  if (!Array.isArray(dias)) return [];
  var vistos = {};
  var salida = [];
  for (var i = 0; i < dias.length; i++) {
    var partes = String(dias[i] || '').split('-');
    if (partes.length !== 3) continue;
    var anio = parseInt(partes[0], 10);
    var mes = parseInt(partes[1], 10);
    var dia = parseInt(partes[2], 10);
    if (isNaN(anio) || isNaN(mes) || isNaN(dia)) continue;
    var clave = anio + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
    if (!vistos[clave]) {
      vistos[clave] = true;
      salida.push(clave);
    }
  }
  return salida;
}
