// Redirigir si ya tiene sesión activa
if (typeof getToken === 'function' && getToken()) {
  window.location.href = 'app.html';
}

document.addEventListener('DOMContentLoaded', () => {
  // Configuración del botón mostrar/ocultar contraseña (Login)
  const passLogin = document.getElementById('login-password');
  const btnToggleLogin = document.getElementById('btn-toggle-login-pass');
  if (passLogin && btnToggleLogin) {
    btnToggleLogin.addEventListener('click', () => {
      const esPassword = passLogin.type === 'password';
      passLogin.type = esPassword ? 'text' : 'password';
      btnToggleLogin.textContent = esPassword ? 'Ocultar' : 'Mostrar';
    });
  }

  // Configuración del botón mostrar/ocultar contraseña (Registro)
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
});
