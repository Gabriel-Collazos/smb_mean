const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA_YYYY_MM_DD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const asegurarBodyObjeto = (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ mensaje: 'Cuerpo de solicitud inválido.' });
    return false;
  }
  return true;
};

const esTextoOpcionalValido = (valor) => valor === undefined || valor === null || typeof valor === 'string';

const esNumeroFinitoEnRango = (valor, min, max) =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= min && valor <= max;

const validarFechaNacimientoStr = (valor) => {
  if (typeof valor !== 'string') {
    return 'La fecha de nacimiento no tiene un formato válido.';
  }
  const fechaStr = valor.trim().slice(0, 10);
  if (!FECHA_YYYY_MM_DD_REGEX.test(fechaStr)) {
    return 'La fecha de nacimiento no tiene un formato válido.';
  }
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  if (anio < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return 'La fecha de nacimiento no tiene un formato válido.';
  }
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    d.getUTCFullYear() !== anio ||
    d.getUTCMonth() !== mes - 1 ||
    d.getUTCDate() !== dia
  ) {
    return 'La fecha de nacimiento no tiene un formato válido.';
  }
  const hoyUtcMas14 = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (fechaStr > hoyUtcMas14) {
    return 'La fecha de nacimiento no puede ser una fecha futura.';
  }
  return null;
};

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
  if (!asegurarBodyObjeto(req, res)) return;
  const { nombre, correo, password, fechaNacimiento, objetivoPersonal, objetivo } = req.body;
  const errores = [];

  if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 100) {
    errores.push('El nombre es requerido y debe tener entre 2 y 100 caracteres.');
  }

  if (!correo || typeof correo !== 'string' || correo.trim().length > 254 || !EMAIL_REGEX.test(correo.trim())) {
    errores.push('Por favor ingresa un correo electrónico válido.');
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errores.push('La contraseña es requerida y debe tener al menos 6 caracteres.');
  } else if (Buffer.byteLength(password, 'utf8') > 72) {
    errores.push('La contraseña no puede superar los 72 bytes.');
  }

  if (fechaNacimiento !== undefined && fechaNacimiento !== null && fechaNacimiento !== '') {
    const errorFecha = validarFechaNacimientoStr(fechaNacimiento);
    if (errorFecha) {
      errores.push(errorFecha);
    }
  }

  const obj = objetivoPersonal !== undefined ? objetivoPersonal : objetivo;
  if (!esTextoOpcionalValido(obj)) {
    errores.push('El objetivo debe ser texto válido.');
  } else if (typeof obj === 'string' && obj.length > 120) {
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { correo, password } = req.body;
  const errores = [];

  if (!correo || typeof correo !== 'string' || correo.trim().length > 254 || !EMAIL_REGEX.test(correo.trim())) {
    errores.push('Ingresa un correo electrónico válido.');
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errores.push('La contraseña es requerida.');
  } else if (Buffer.byteLength(password, 'utf8') > 256) {
    errores.push('Credenciales inválidas.');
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { passwordActual, passwordNueva } = req.body;
  const errores = [];

  if (!passwordActual || typeof passwordActual !== 'string' || Buffer.byteLength(passwordActual, 'utf8') > 256) {
    errores.push('Debes ingresar la contraseña actual.');
  }

  if (!passwordNueva || typeof passwordNueva !== 'string' || passwordNueva.length < 6) {
    errores.push('La nueva contraseña debe tener al menos 6 caracteres.');
  } else if (Buffer.byteLength(passwordNueva, 'utf8') > 72) {
    errores.push('La nueva contraseña no puede superar los 72 bytes.');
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { nombre, descripcion, ejercicios } = req.body;
  const errores = [];

  if (req.method === 'POST') {
    if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
      errores.push('El nombre de la rutina es requerido.');
    }
  } else if (nombre !== undefined && (typeof nombre !== 'string' || !nombre.trim())) {
    errores.push('El nombre de la rutina no puede estar vacío.');
  }

  if (typeof nombre === 'string' && nombre.trim().length > 120) {
    errores.push('El nombre de la rutina no puede superar los 120 caracteres.');
  }

  if (!esTextoOpcionalValido(descripcion)) {
    errores.push('La descripción debe ser texto válido.');
  } else if (typeof descripcion === 'string' && descripcion.length > 500) {
    errores.push('La descripción no puede superar los 500 caracteres.');
  }

  if (ejercicios !== undefined) {
    if (!Array.isArray(ejercicios)) {
      errores.push('El listado de ejercicios debe ser un arreglo.');
    } else if (ejercicios.length > 50) {
      errores.push('Una rutina no puede tener más de 50 ejercicios.');
    } else {
      ejercicios.forEach((ej, idx) => {
        if (!ej || typeof ej !== 'object' || Array.isArray(ej) || !ej.nombre || typeof ej.nombre !== 'string' || !ej.nombre.trim()) {
          errores.push(`El ejercicio en la posición ${idx + 1} debe tener un nombre válido.`);
        } else if (ej.nombre.trim().length > 120) {
          errores.push(`El nombre del ejercicio ${idx + 1} no puede superar los 120 caracteres.`);
        }
        if (ej && typeof ej === 'object' && !Array.isArray(ej)) {
          if (!esTextoOpcionalValido(ej.notas)) {
            errores.push(`Las notas del ejercicio ${idx + 1} deben ser texto válido.`);
          } else if (typeof ej.notas === 'string' && ej.notas.length > 500) {
            errores.push(`Las notas del ejercicio ${idx + 1} no pueden superar los 500 caracteres.`);
          }
          if (ej.series !== undefined && ej.series !== null) {
            if (!esNumeroFinitoEnRango(ej.series, 1, 100)) {
              errores.push(`Las series del ejercicio ${idx + 1} deben ser un número válido entre 1 y 100.`);
            }
          }
          if (ej.repeticiones !== undefined && ej.repeticiones !== null) {
            if (!esNumeroFinitoEnRango(ej.repeticiones, 1, 1000)) {
              errores.push(`Las repeticiones del ejercicio ${idx + 1} deben ser un número válido entre 1 y 1000.`);
            }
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { fecha, rutina, peso, notas } = req.body;
  const errores = [];

  if (fecha !== undefined && fecha !== null && fecha !== '') {
    if (typeof fecha !== 'string') {
      errores.push('La fecha de la sesión no tiene un formato válido.');
    } else {
      const d = new Date(fecha);
      if (isNaN(d.getTime())) {
        errores.push('La fecha de la sesión no tiene un formato válido.');
      }
    }
  }

  if (peso !== undefined && peso !== null) {
    if (!esNumeroFinitoEnRango(peso, 0, 700)) {
      errores.push('El peso debe ser un número válido entre 0 y 700 kg.');
    }
  }

  if (!esTextoOpcionalValido(rutina)) {
    errores.push('El nombre de la rutina asociada debe ser texto válido.');
  } else if (typeof rutina === 'string' && rutina.length > 120) {
    errores.push('El nombre de la rutina asociada no puede superar los 120 caracteres.');
  }

  if (!esTextoOpcionalValido(notas)) {
    errores.push('Las notas de la sesión deben ser texto válido.');
  } else if (typeof notas === 'string' && notas.length > 1000) {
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { titulo, autor, categoria, descripcion, estado } = req.body;
  const errores = [];

  if (req.method === 'POST') {
    if (!titulo || typeof titulo !== 'string' || !titulo.trim()) {
      errores.push('El título del libro es obligatorio.');
    }
  } else if (titulo !== undefined && (typeof titulo !== 'string' || !titulo.trim())) {
    errores.push('El título del libro no puede estar vacío.');
  }

  if (typeof titulo === 'string' && titulo.trim().length > 200) {
    errores.push('El título del libro no puede superar los 200 caracteres.');
  }

  if (!esTextoOpcionalValido(autor)) {
    errores.push('El autor debe ser texto válido.');
  } else if (typeof autor === 'string' && autor.length > 150) {
    errores.push('El nombre del autor no puede superar los 150 caracteres.');
  }

  if (!esTextoOpcionalValido(categoria)) {
    errores.push('La categoría debe ser texto válido.');
  } else if (typeof categoria === 'string' && categoria.length > 100) {
    errores.push('La categoría no puede superar los 100 caracteres.');
  }

  if (!esTextoOpcionalValido(descripcion)) {
    errores.push('La descripción debe ser texto válido.');
  } else if (typeof descripcion === 'string' && descripcion.length > 2000) {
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
  if (!asegurarBodyObjeto(req, res)) return;
  const { nombre, correo, email, fechaNacimiento, peso, objetivo, objetivoPersonal } = req.body;
  const errores = [];

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 100) {
      errores.push('El nombre debe tener entre 2 y 100 caracteres.');
    }
  }

  const nuevoCorreo = correo !== undefined ? correo : email;
  if (nuevoCorreo !== undefined) {
    if (typeof nuevoCorreo !== 'string' || nuevoCorreo.trim().length > 254 || !EMAIL_REGEX.test(nuevoCorreo.trim())) {
      errores.push('Por favor ingresa un correo electrónico válido.');
    }
  }

  if (fechaNacimiento !== undefined && fechaNacimiento !== null && fechaNacimiento !== '') {
    const errorFecha = validarFechaNacimientoStr(fechaNacimiento);
    if (errorFecha) {
      errores.push(errorFecha);
    }
  }

  if (peso !== undefined && peso !== null) {
    if (!esNumeroFinitoEnRango(peso, 0, 700)) {
      errores.push('El peso corporal debe ser un número válido entre 0 y 700 kg.');
    }
  }

  const obj = objetivoPersonal !== undefined ? objetivoPersonal : objetivo;
  if (!esTextoOpcionalValido(obj)) {
    errores.push('El objetivo debe ser texto válido.');
  } else if (typeof obj === 'string' && obj.trim().length > 120) {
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
