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
