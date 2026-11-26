const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validador de ID de MongoDB en parámetros
 */
const validarObjectId = (req, res, next) => {
  const { id } = req.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ mensaje: 'Formato de identificador no válido' });
  }
  next();
};

/**
 * Validación para POST /api/auth/registro
 */
const validarRegistro = (req, res, next) => {
  const { nombre, correo, password, fechaNacimiento, objetivoPersonal, objetivo } = req.body;
  const errores = [];

  if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 2) {
    errores.push('El nombre es requerido y debe tener al menos 2 caracteres.');
  }

  if (!correo || typeof correo !== 'string' || !EMAIL_REGEX.test(correo.trim())) {
    errores.push('Por favor ingresa un correo electrónico válido.');
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errores.push('La contraseña es requerida y debe tener al menos 6 caracteres.');
  }

  if (fechaNacimiento) {
    const d = new Date(fechaNacimiento);
    if (isNaN(d.getTime())) {
      errores.push('La fecha de nacimiento no tiene un formato válido.');
    }
  }

  const obj = objetivoPersonal || objetivo;
  if (obj && typeof obj === 'string' && obj.length > 120) {
    errores.push('El objetivo no puede superar los 120 caracteres.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para POST /api/auth/login
 */
const validarLogin = (req, res, next) => {
  const { correo, password } = req.body;
  const errores = [];

  if (!correo || typeof correo !== 'string' || !EMAIL_REGEX.test(correo.trim())) {
    errores.push('Ingresa un correo electrónico válido.');
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errores.push('La contraseña es requerida.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para PUT /api/auth/password
 */
const validarActualizarPassword = (req, res, next) => {
  const { passwordActual, passwordNueva } = req.body;
  const errores = [];

  if (!passwordActual || typeof passwordActual !== 'string') {
    errores.push('Debes ingresar la contraseña actual.');
  }

  if (!passwordNueva || typeof passwordNueva !== 'string' || passwordNueva.length < 6) {
    errores.push('La nueva contraseña debe tener al menos 6 caracteres.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para creación y actualización de Rutinas
 */
const validarRutina = (req, res, next) => {
  const { nombre, descripcion, ejercicios } = req.body;
  const errores = [];

  if (req.method === 'POST') {
    if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
      errores.push('El nombre de la rutina es requerido.');
    }
  } else if (nombre !== undefined && (typeof nombre !== 'string' || !nombre.trim())) {
    errores.push('El nombre de la rutina no puede estar vacío.');
  }

  if (nombre && nombre.trim().length > 120) {
    errores.push('El nombre de la rutina no puede superar los 120 caracteres.');
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.length > 500) {
    errores.push('La descripción no puede superar los 500 caracteres.');
  }

  if (ejercicios !== undefined) {
    if (!Array.isArray(ejercicios)) {
      errores.push('El listado de ejercicios debe ser un arreglo.');
    } else {
      ejercicios.forEach((ej, idx) => {
        if (!ej || typeof ej !== 'object' || !ej.nombre || typeof ej.nombre !== 'string' || !ej.nombre.trim()) {
          errores.push(`El ejercicio en la posición ${idx + 1} debe tener un nombre válido.`);
        }
        if (ej.series !== undefined && ej.series !== null && ej.series !== '') {
          const s = Number(ej.series);
          if (isNaN(s) || s < 1 || s > 100) {
            errores.push(`Las series del ejercicio ${idx + 1} deben ser un número válido entre 1 y 100.`);
          }
        }
        if (ej.repeticiones !== undefined && ej.repeticiones !== null && ej.repeticiones !== '') {
          const r = Number(ej.repeticiones);
          if (isNaN(r) || r < 1 || r > 500) {
            errores.push(`Las repeticiones del ejercicio ${idx + 1} deben ser un número válido entre 1 y 500.`);
          }
        }
      });
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para registro de Sesión de progreso
 */
const validarSesion = (req, res, next) => {
  const { fecha, rutina, peso, notas } = req.body;
  const errores = [];

  if (fecha) {
    const d = new Date(fecha);
    if (isNaN(d.getTime())) {
      errores.push('La fecha de la sesión no tiene un formato válido.');
    }
  }

  if (peso !== undefined && peso !== null && peso !== '') {
    const pesoNum = Number(peso);
    if (isNaN(pesoNum) || pesoNum < 20 || pesoNum > 400) {
      errores.push('El peso debe ser un número válido entre 20 y 400 kg.');
    }
  }

  if (rutina && typeof rutina === 'string' && rutina.length > 120) {
    errores.push('El nombre de la rutina asociada no puede superar los 120 caracteres.');
  }

  if (notas && typeof notas === 'string' && notas.length > 1000) {
    errores.push('Las notas de la sesión no pueden superar los 1000 caracteres.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para creación y actualización de Libros
 */
const validarLibro = (req, res, next) => {
  const { titulo, autor, categoria, descripcion, estado } = req.body;
  const errores = [];

  if (req.method === 'POST') {
    if (!titulo || typeof titulo !== 'string' || !titulo.trim()) {
      errores.push('El título del libro es obligatorio.');
    }
  } else if (titulo !== undefined && (typeof titulo !== 'string' || !titulo.trim())) {
    errores.push('El título del libro no puede estar vacío.');
  }

  if (titulo && titulo.trim().length > 200) {
    errores.push('El título del libro no puede superar los 200 caracteres.');
  }

  if (autor && typeof autor === 'string' && autor.length > 150) {
    errores.push('El nombre del autor no puede superar los 150 caracteres.');
  }

  if (categoria && typeof categoria === 'string' && categoria.length > 100) {
    errores.push('La categoría no puede superar los 100 caracteres.');
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.length > 2000) {
    errores.push('La descripción no puede superar los 2000 caracteres.');
  }

  if (estado !== undefined) {
    const estadosPermitidos = ['pendiente', 'leyendo', 'terminado'];
    if (!estadosPermitidos.includes(estado)) {
      errores.push(`El estado debe ser uno de: ${estadosPermitidos.join(', ')}.`);
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

/**
 * Validación para actualización de Perfil (PUT /api/auth/perfil)
 */
const validarPerfil = (req, res, next) => {
  const { nombre, correo, email, fechaNacimiento, peso, objetivo, objetivoPersonal } = req.body;
  const errores = [];

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 100) {
      errores.push('El nombre debe tener entre 2 y 100 caracteres.');
    }
  }

  const nuevoCorreo = correo || email;
  if (nuevoCorreo !== undefined) {
    if (typeof nuevoCorreo !== 'string' || !EMAIL_REGEX.test(nuevoCorreo.trim())) {
      errores.push('Por favor ingresa un correo electrónico válido.');
    }
  }

  if (fechaNacimiento !== undefined && fechaNacimiento !== null && fechaNacimiento !== '') {
    const d = new Date(fechaNacimiento);
    if (isNaN(d.getTime())) {
      errores.push('La fecha de nacimiento no tiene un formato válido.');
    } else if (d > new Date()) {
      errores.push('La fecha de nacimiento no puede ser una fecha futura.');
    }
  }

  if (peso !== undefined && peso !== null && peso !== '') {
    const pesoNum = Number(peso);
    if (isNaN(pesoNum) || pesoNum < 20 || pesoNum > 400) {
      errores.push('El peso corporal debe ser un número válido entre 20 y 400 kg.');
    }
  }

  const obj = objetivoPersonal !== undefined ? objetivoPersonal : objetivo;
  if (obj !== undefined && obj !== null) {
    if (typeof obj !== 'string' || obj.trim().length > 120) {
      errores.push('El objetivo no puede superar los 120 caracteres.');
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: errores[0],
      errores
    });
  }

  next();
};

module.exports = {
  validarObjectId,
  validarRegistro,
  validarLogin,
  validarActualizarPassword,
  validarPerfil,
  validarRutina,
  validarSesion,
  validarLibro
};
