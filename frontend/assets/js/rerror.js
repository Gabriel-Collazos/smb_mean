const error = sessionStorage.getItem('errorMsg');
if (error === 'campos') {
    document.getElementById('msgError').textContent = 'Por favor completa todos los campos.';
} else if (error === 'contrasenas') {
    document.getElementById('msgError').textContent = 'Las contraseñas no coinciden.';
}