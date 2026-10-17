// Redirigir a app.html si ya existe sesión activa
if (typeof getToken === 'function' && getToken()) {
  window.location.href = 'app.html';
}

document.addEventListener('DOMContentLoaded', () => {
  // Alternar visibilidad de contraseña (Login)
  const passLogin = document.getElementById('login-password');
  const btnToggleLogin = document.getElementById('btn-toggle-login-pass');
  if (passLogin && btnToggleLogin) {
    btnToggleLogin.addEventListener('click', () => {
      const esPassword = passLogin.type === 'password';
      passLogin.type = esPassword ? 'text' : 'password';
      btnToggleLogin.textContent = esPassword ? 'Ocultar' : 'Mostrar';
    });
  }

  // Alternar visibilidad de contraseña (Registro)
  const passReg = document.getElementById('reg-password');
  const btnToggleReg = document.getElementById('btn-toggle-reg-pass');
  if (passReg && btnToggleReg) {
    btnToggleReg.addEventListener('click', () => {
      const esPassword = passReg.type === 'password';
      passReg.type = esPassword ? 'text' : 'password';
      btnToggleReg.textContent = esPassword ? 'Ocultar' : 'Mostrar';
    });
  }

  // Limpiar alertas al cambiar de pestaña
  const tabs = document.querySelectorAll('#authTabs button[data-bs-toggle="tab"]');
  tabs.forEach(tab => {
    tab.addEventListener('shown.bs.tab', () => {
      if (typeof limpiarAlerta === 'function') {
        limpiarAlerta('auth-alert');
      }
    });
  });

  // Envío del formulario de Login
  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      limpiarAlerta('auth-alert');

      const correo = document.getElementById('login-correo').value.trim();
      const password = document.getElementById('login-password').value;

      if (!correo || !password) {
        mostrarAlerta('auth-alert', 'Debes ingresar usuario y contraseña.', 'warning');
        return;
      }

      // Acceso directo de desarrollo para admin / admin
      if (correo.toLowerCase() === 'admin' && password === 'admin') {
        setAuth('token_dev_admin_smb_2026', { id: 1, nombre: 'Administrador', correo: 'admin@smb.local' });
        window.location.href = 'app.html';
        return;
      }

      // Intento de conexión con la API backend
      try {
        const respuesta = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ correo, password })
        });
        setAuth(respuesta.token, respuesta.usuario);
        window.location.href = 'app.html';
      } catch (err) {
        mostrarAlerta(
          'auth-alert',
          'Credenciales no válidas o backend aún no iniciado. Para pruebas inmediatas usa: admin / admin',
          'danger'
        );
      }
    });
  }

  // Envío del formulario de Registro
  const formReg = document.getElementById('form-registro');
  if (formReg) {
    formReg.addEventListener('submit', async (e) => {
      e.preventDefault();
      limpiarAlerta('auth-alert');

      const nombre = document.getElementById('reg-nombre').value.trim();
      const correo = document.getElementById('reg-correo').value.trim();
      const password = document.getElementById('reg-password').value;

      if (!nombre || !correo || !password) {
        mostrarAlerta('auth-alert', 'Todos los campos son obligatorios.', 'warning');
        return;
      }

      if (password.length < 6) {
        mostrarAlerta('auth-alert', 'La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
      }

      try {
        const respuesta = await apiFetch('/auth/registro', {
          method: 'POST',
          body: JSON.stringify({ nombre, correo, password })
        });
        mostrarAlerta('auth-alert', 'Registro exitoso. Ahora puedes iniciar sesión.', 'success');
        formReg.reset();
      } catch (err) {
        mostrarAlerta(
          'auth-alert',
          'El backend aún no está activo. Se configurará en la Fase 2.',
          'danger'
        );
      }
    });
  }
});
