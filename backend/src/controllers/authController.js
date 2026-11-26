const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generador de Token JWT
const generarToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

// @desc    Registrar nuevo usuario
// @route   POST /api/auth/registro
// @access  Público
const registro = async (req, res, next) => {
  try {
    const { nombre, correo, password, fechaNacimiento, objetivoPersonal, objetivo } = req.body;

    // Verificar si el usuario ya existe
    const usuarioExiste = await User.findOne({ correo: correo.toLowerCase() });
    if (usuarioExiste) {
      return res.status(400).json({ mensaje: 'Ya existe una cuenta con ese correo electrónico' });
    }

    // Objetivo personal con valor por defecto si viene vacío
    const objetivoLimpio = (objetivoPersonal || objetivo || 'Crear hábitos saludables')
      .toString()
      .trim()
      .substring(0, 120);

    const nuevoUserData = {
      nombre: nombre.trim(),
      correo: correo.toLowerCase().trim(),
      password,
      objetivoPersonal: objetivoLimpio,
      objetivo: objetivoLimpio
    };

    if (fechaNacimiento) {
      nuevoUserData.fechaNacimiento = new Date(fechaNacimiento);
    }

    // Crear usuario (sin peso en el flujo de registro)
    const usuario = await User.create(nuevoUserData);

    if (usuario) {
      res.status(201).json({
        mensaje: 'Usuario creado correctamente',
        usuario: {
          _id: usuario._id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          fechaNacimiento: usuario.fechaNacimiento,
          objetivoPersonal: usuario.objetivoPersonal || usuario.objetivo,
          objetivo: usuario.objetivo || usuario.objetivoPersonal
        }
      });
    } else {
      res.status(400).json({ mensaje: 'Datos de usuario inválidos' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Iniciar sesión (Login)
// @route   POST /api/auth/login
// @access  Público
const login = async (req, res, next) => {
  try {
    const { correo, password } = req.body;

    if (typeof correo !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ mensaje: 'Credenciales inválidas' });
    }

    // Buscar usuario por correo
    const usuario = await User.findOne({ correo: correo.toLowerCase().trim() });

    if (usuario && (await usuario.compararPassword(password))) {
      res.json({
        mensaje: 'Inicio de sesión exitoso',
        token: generarToken(usuario._id),
        usuario: {
          _id: usuario._id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          fechaNacimiento: usuario.fechaNacimiento,
          peso: usuario.peso,
          objetivoPersonal: usuario.objetivoPersonal || usuario.objetivo,
          objetivo: usuario.objetivo || usuario.objetivoPersonal
        }
      });
    } else {
      res.status(401).json({ mensaje: 'Credenciales inválidas: correo o contraseña incorrectos' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener datos del usuario autenticado (optimizado con .lean())
// @route   GET /api/auth/me
// @access  Privado (requiere JWT)
const getMe = async (req, res, next) => {
  try {
    const usuario = await User.findById(req.usuario._id)
      .select('-password')
      .lean();
    res.json(usuario);
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar perfil del usuario
// @route   PUT /api/auth/perfil
// @access  Privado (requiere JWT)
const actualizarPerfil = async (req, res, next) => {
  try {
    const usuario = await User.findById(req.usuario._id);
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    const { nombre, correo, email, fechaNacimiento, peso, objetivo, objetivoPersonal } = req.body;
    const nuevoCorreo = (correo || email)?.toLowerCase().trim();

    // Validar cambio de correo si se proporciona
    if (nuevoCorreo && nuevoCorreo !== usuario.correo) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(nuevoCorreo)) {
        return res.status(400).json({ mensaje: 'Por favor ingresa un correo electrónico válido' });
      }

      const existeOtro = await User.findOne({ correo: nuevoCorreo });
      if (existeOtro && existeOtro._id.toString() !== usuario._id.toString()) {
        return res.status(400).json({ mensaje: 'Ya existe otra cuenta con ese correo electrónico' });
      }
      usuario.correo = nuevoCorreo;
    }

    if (nombre && nombre.trim()) {
      usuario.nombre = nombre.trim();
    }

    if (fechaNacimiento !== undefined) {
      usuario.fechaNacimiento = fechaNacimiento ? new Date(fechaNacimiento) : null;
    }

    if (peso !== undefined) {
      const pesoNum = Number(peso);
      usuario.peso = !isNaN(pesoNum) && peso !== '' && peso !== null ? pesoNum : null;
    }

    if (objetivoPersonal !== undefined || objetivo !== undefined) {
      const objValor = (objetivoPersonal || objetivo || '').toString().trim().substring(0, 120);
      usuario.objetivoPersonal = objValor;
      usuario.objetivo = objValor;
    }

    const usuarioActualizado = await usuario.save();

    res.json({
      mensaje: 'Perfil actualizado correctamente',
      usuario: {
        _id: usuarioActualizado._id,
        nombre: usuarioActualizado.nombre,
        correo: usuarioActualizado.correo,
        fechaNacimiento: usuarioActualizado.fechaNacimiento,
        peso: usuarioActualizado.peso,
        objetivoPersonal: usuarioActualizado.objetivoPersonal || usuarioActualizado.objetivo,
        objetivo: usuarioActualizado.objetivo || usuarioActualizado.objetivoPersonal
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar contraseña del usuario
// @route   PUT /api/auth/password
// @access  Privado (requiere JWT)
const actualizarPassword = async (req, res, next) => {
  try {
    const { passwordActual, passwordNueva } = req.body;

    const usuario = await User.findById(req.usuario._id);
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    const coincide = await usuario.compararPassword(passwordActual);
    if (!coincide) {
      return res.status(400).json({ mensaje: 'La contraseña actual no es correcta' });
    }

    usuario.password = passwordNueva;
    await usuario.save();

    res.json({ mensaje: 'Contraseña actualizada correctamente' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registro,
  login,
  getMe,
  actualizarPerfil,
  actualizarPassword
};
