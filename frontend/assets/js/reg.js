// Lógica del flujo de registro en pasos.
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasoVisible() {
  var pasos = document.querySelectorAll('.paso');
  for (var i = 0; i < pasos.length; i++) {
    if (!pasos[i].classList.contains('oculto')) return i + 1;
  }
  return 1;
}

function limpiarErroresPaso(paso) {
  if (paso === 1) {
    setErr('errUsuario', '');
    setErr('errCorreo', '');
  } else if (paso === 2) {
    setErr('errNombre', '');
    setErr('errFecha', '');
  } else if (paso === 3) {
    setErr('errPass1', '');
    setErr('errPass2', '');
  }
}

function setErr(id, msg) {
  var el = document.getElementById(id);
  if (el) el.textContent = msg || '';
}

function validarPaso1() {
  var u = document.getElementById('inputUsuario').value.trim();
  var c = document.getElementById('inputCorreo').value.trim();
  var ok = true;
  if (u.length < 3) {
    setErr('errUsuario', 'Mínimo 3 caracteres');
    ok = false;
  }
  if (!emailRegex.test(c)) {
    setErr('errCorreo', 'Correo inválido');
    ok = false;
  }
  return ok;
}

function calcularEdad(fechaStr) {
  var nac = new Date(fechaStr + 'T12:00:00');
  if (isNaN(nac.getTime())) return null;
  var hoy = new Date();
  var edad = hoy.getFullYear() - nac.getFullYear();
  var m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

function validarPaso2() {
  var nombre = document.getElementById('inputNombre').value.trim();
  var fecha = document.getElementById('inputFecha').value;
  var ok = true;
  if (nombre === '') {
    setErr('errNombre', 'Ingresa tu nombre completo');
    ok = false;
  }
  if (fecha === '') {
    setErr('errFecha', 'Ingresa tu fecha de nacimiento');
    ok = false;
  } else {
    var edad = calcularEdad(fecha);
    if (edad === null || edad < 13) {
      setErr('errFecha', 'Debes tener al menos 13 años');
      ok = false;
    }
  }
  return ok;
}

// Muestra el siguiente paso del formulario y valida los datos ingresados.
function siguiente(paso) {
  var actual = getPasoVisible();

  if (paso > actual) {
    limpiarErroresPaso(actual);
    if (actual === 1 && paso === 2 && !validarPaso1()) return;
    if (actual === 2 && paso === 3 && !validarPaso2()) return;
  }

  document.querySelectorAll('.paso').forEach(function (p) {
    p.classList.add('oculto');
  });
  document.querySelectorAll('.step').forEach(function (s) {
    s.classList.remove('active', 'done');
  });
  document.querySelectorAll('.line').forEach(function (l) {
    l.classList.remove('active');
  });
  document.getElementById('paso' + paso).classList.remove('oculto');
  document.getElementById('s' + paso).classList.add('active');

  if (paso >= 2) {
    document.getElementById('s1').classList.add('done');
    document.getElementById('l1').classList.add('active');
  }
  if (paso >= 3) {
    document.getElementById('s2').classList.add('done');
    document.getElementById('l2').classList.add('active');
  }
}

function existeUsuarioDuplicado(usuarios, usuario, correo) {
  var usuarioNormalizado = String(usuario).trim().toLowerCase();
  var correoNormalizado = String(correo).trim().toLowerCase();

  for (var i = 0; i < usuarios.length; i++) {
    var actual = usuarios[i];
    if (!actual) continue;

    var usuarioActual = String(actual.usuario || '').trim().toLowerCase();
    var correoActual = String(actual.correo || '').trim().toLowerCase();

    if (usuarioActual === usuarioNormalizado || correoActual === correoNormalizado) {
      return true;
    }
  }

  return false;
}

// Guarda el nuevo usuario en localStorage y finaliza el proceso de registro.
function registrarse() {
  limpiarErroresPaso(3);
  var pass1 = document.getElementById('pass1').value;
  var pass2 = document.getElementById('pass2').value;
  var usuario = document.getElementById('inputUsuario').value.trim();
  var correo = document.getElementById('inputCorreo').value.trim();

  if (pass1.length < 8) {
    setErr('errPass1', 'Mínimo 8 caracteres');
    return;
  }
  if (!/[A-Z]/.test(pass1) || !/[0-9]/.test(pass1)) {
    setErr('errPass1', 'Debe tener mayúscula y número');
    return;
  }
  if (pass1 !== pass2) {
    setErr('errPass2', 'Las contraseñas no coinciden');
    return;
  }

  var usuarios = [];
  try {
    var raw = localStorage.getItem('smb_usuarios');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) usuarios = parsed;
    }
  } catch (e) {
    usuarios = [];
  }

  if (existeUsuarioDuplicado(usuarios, usuario, correo)) {
    setErr('errUsuario', 'Este usuario o correo ya está registrado');
    setErr('errCorreo', 'Este usuario o correo ya está registrado');
    return;
  }

  usuarios.push({
    usuario: usuario,
    correo: correo,
    nombre: document.getElementById('inputNombre').value.trim(),
    password: pass1
  });
  localStorage.setItem('smb_usuarios', JSON.stringify(usuarios));
  window.location.href = window.location.pathname.indexOf('/pages/') !== -1
    ? 'rcompletado.html'
    : '../pages/rcompletado.html';
}

function verPass(id, icono) {
  var input = document.getElementById(id);
  if (input.type === 'password') {
    input.type = 'text';
    icono.textContent = '🙈';
  } else {
    input.type = 'password';
    icono.textContent = '👁️';
  }
}

function prepararTransicionLogin() {
  var linkLogin = document.querySelector('.panel-left .btn-outline');
  var card = document.querySelector('.card');

  if (!linkLogin || !card) return;

  linkLogin.addEventListener('click', function (e) {
    e.preventDefault();

    var destino = linkLogin.href;
    card.classList.add('is-switching-login');

    window.setTimeout(function () {
      window.location.href = destino;
    }, 640);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  var map = [
    ['inputUsuario', 'errUsuario'],
    ['inputCorreo', 'errCorreo'],
    ['inputNombre', 'errNombre'],
    ['inputFecha', 'errFecha'],
    ['pass1', 'errPass1'],
    ['pass2', 'errPass2']
  ];
  map.forEach(function (pair) {
    var inp = document.getElementById(pair[0]);
    if (inp) {
      inp.addEventListener('input', function () {
        setErr(pair[1], '');
      });
    }
  });

  prepararTransicionLogin();
});
