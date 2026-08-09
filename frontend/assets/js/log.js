// Lógica de inicio de sesión y validación de formulario.
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function leerUsuarios() {
  try {
    var raw = localStorage.getItem('smb_usuarios');
    if (!raw) return [];
    var arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function limpiarMsgError(id) {
  var el = document.getElementById(id);
  if (el) el.textContent = '';
}

function setMsgError(id, texto) {
  var el = document.getElementById(id);
  if (el) el.textContent = texto || '';
}

function esEntradaCorreo(valor) {
  return valor.indexOf('@') !== -1 && valor.indexOf('.') !== -1;
}

function togglePasswordVisibility() {
  var inputPassword = document.getElementById('password');
  var showPasswordButton = document.getElementById('showPassword');
  var showPasswordIcon = document.getElementById('showPasswordIcon');

  if (!inputPassword || !showPasswordButton || !showPasswordIcon) return;

  var isVisible = inputPassword.type === 'text';
  inputPassword.type = isVisible ? 'password' : 'text';
  showPasswordButton.setAttribute('aria-pressed', String(!isVisible));
  showPasswordIcon.src = isVisible ? 'assets/img/showye.png' : 'assets/img/showno.png';
}

// Valida las credenciales ingresadas y redirige al dashboard si todo está correcto.
function acceder() {
  var inputUsuario = document.getElementById('usuario');
  var inputPassword = document.getElementById('password');
  var rememberMe = document.getElementById('rememberMe');
  var usuario = inputUsuario.value.trim();
  var contrasena = inputPassword.value;

  setMsgError('errUsuario', '');
  setMsgError('errPassword', '');

  if (usuario === '') {
    setMsgError('errUsuario', 'Ingresa tu usuario o correo');
    return;
  }

  if (contrasena.trim() === '') {
    setMsgError('errPassword', 'Ingresa tu contraseña');
    return;
  }

  if (esEntradaCorreo(usuario) && !emailRegex.test(usuario)) {
    setMsgError('errUsuario', 'Formato de correo inválido');
    return;
  }

  if (usuario === 'admin' && contrasena === 'admin') {
    if (rememberMe && rememberMe.checked) {
      localStorage.setItem('smb_recordarme', usuario);
    } else {
      localStorage.removeItem('smb_recordarme');
    }
    sessionStorage.setItem('usuario', 'admin');
    window.location.href = 'pages/dashboard.html';
    return;
  }

  var usuarios = leerUsuarios();
  if (usuarios.length === 0) {
    setMsgError('errUsuario', 'No tienes cuenta. Regístrate primero.');
    return;
  }

  var encontrado = null;
  var usuarioNormalizado = usuario.toLowerCase();
  for (var i = 0; i < usuarios.length; i++) {
    var u = usuarios[i];
    if (!u) continue;
    var matchUser = String(u.usuario || '').trim().toLowerCase() === usuarioNormalizado;
    var matchMail = String(u.correo || '').trim().toLowerCase() === usuarioNormalizado;
    if ((matchUser || matchMail) && String(u.password || '') === contrasena) {
      encontrado = u;
      break;
    }
  }

  if (!encontrado) {
    setMsgError('errUsuario', 'Usuario o contraseña incorrectos');
    return;
  }

  if (rememberMe && rememberMe.checked) {
    localStorage.setItem('smb_recordarme', usuario);
  } else {
    localStorage.removeItem('smb_recordarme');
  }

  sessionStorage.setItem('usuario', usuario);
  window.location.href = 'pages/dashboard.html';
}

function prepararTransicionRegistro() {
  var linkRegistro = document.querySelector('.panel-right .btn-outline');
  var card = document.querySelector('.split-card');

  if (!linkRegistro || !card) return;

  linkRegistro.addEventListener('click', function (e) {
    e.preventDefault();

    var destino = linkRegistro.href;
    card.classList.add('is-switching-register');

    window.setTimeout(function () {
      window.location.href = destino;
    }, 640);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  var u = document.getElementById('usuario');
  var p = document.getElementById('password');
  var forgot = document.getElementById('forgotPassword');
  var showPasswordButton = document.getElementById('showPassword');
  var rememberMe = document.getElementById('rememberMe');
  var usuarioRecordado = localStorage.getItem('smb_recordarme');

  if (usuarioRecordado && u) {
    u.value = usuarioRecordado;
    if (rememberMe) rememberMe.checked = true;
  }

  if (u) {
    u.addEventListener('input', function () {
      limpiarMsgError('errUsuario');
    });
  }
  if (p) {
    p.addEventListener('input', function () {
      limpiarMsgError('errPassword');
    });
  }
  if (showPasswordButton) {
    showPasswordButton.addEventListener('click', function () {
      togglePasswordVisibility();
    });
  }
  if (forgot) {
    forgot.addEventListener('click', function (e) {
      e.preventDefault();
    });
  }

  prepararTransicionRegistro();
});
