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
const registro = async (req, res) => {
  try {
    const { nombre, correo, password, fechaNacimiento, peso, objetivo } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({ mensaje: 'Por favor completa todos los campos requeridos' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo.trim())) {
      return res.status(400).json({ mensaje: 'Por favor ingresa un correo electrónico válido' });
    }

    if (password.length < 6) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 6 caracteres' });
    }

    // Verificar si el usuario ya existe
    const usuarioExiste = await User.findOne({ correo: correo.toLowerCase() });
    if (usuarioExiste) {
      return res.status(400).json({ mensaje: 'Ya existe una cuenta con ese correo electrónico' });
    }

    const nuevoUserData = {
      nombre: nombre.trim(),
      correo: correo.toLowerCase().trim(),
      password
    };

    if (fechaNacimiento) {
      nuevoUserData.fechaNacimiento = new Date(fechaNacimiento);
    }

    if (peso !== undefined && peso !== null && peso !== '' && !isNaN(Number(peso))) {
      nuevoUserData.peso = Number(peso);
    }

    if (objetivo !== undefined && objetivo !== null) {
      nuevoUserData.objetivo = typeof objetivo === 'string' ? objetivo.trim().substring(0, 120) : '';
    }

    // Crear usuario
    const usuario = await User.create(nuevoUserData);

    if (usuario) {
      res.status(201).json({
        mensaje: 'Usuario creado correctamente',
        usuario: {
          _id: usuario._id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          fechaNacimiento: usuario.fechaNacimiento,
          peso: usuario.peso,
          objetivo: usuario.objetivo
        }
      });
    } else {
      res.status(400).json({ mensaje: 'Datos de usuario inválidos' });
    }
  } catch (error) {
    console.error('[Error en registro]:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al registrar usuario' });
  }
};

// @desc    Iniciar sesión (Login)
// @route   POST /api/auth/login
// @access  Público
const login = async (req, res) => {
  try {
    const { correo, password } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ mensaje: 'Por favor ingresa correo y contraseña' });
    }

    // Buscar usuario por correo
    const usuario = await User.findOne({ correo: correo.toLowerCase() });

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
          objetivo: usuario.objetivo
        }
      });
    } else {
      res.status(401).json({ mensaje: 'Credenciales inválidas: correo o contraseña incorrectos' });
    }
  } catch (error) {
    console.error('[Error en login]:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al iniciar sesión' });
  }
};

// @desc    Obtener datos del usuario autenticado
// @route   GET /api/auth/me
// @access  Privado (requiere JWT)
const getMe = async (req, res) => {
  try {
    const usuario = await User.findById(req.usuario._id).select('-password');
    res.json(usuario);
  } catch (error) {
    console.error('[Error en getMe]:', error.message);
    res.status(500).json({ mensaje: 'Error al obtener información del usuario' });
  }
};

// @desc    Actualizar perfil del usuario
// @route   PUT /api/auth/perfil
// @access  Privado (requiere JWT)
const actualizarPerfil = async (req, res) => {
  try {
    const usuario = await User.findById(req.usuario._id);
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    const { nombre, correo, email, fechaNacimiento, peso, objetivo } = req.body;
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

    if (objetivo !== undefined) {
      usuario.objetivo = typeof objetivo === 'string' ? objetivo.trim().substring(0, 120) : '';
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
        objetivo: usuarioActualizado.objetivo
      }
    });
  } catch (error) {
    console.error('[Error en actualizarPerfil]:', error.message);
    res.status(500).json({ mensaje: 'Error al actualizar perfil de usuario' });
  }
};

// @desc    Actualizar contraseña del usuario
// @route   PUT /api/auth/password
// @access  Privado (requiere JWT)
const actualizarPassword = async (req, res) => {
  try {
    const { passwordActual, passwordNueva } = req.body;

    if (!passwordActual || !passwordNueva) {
      return res.status(400).json({ mensaje: 'Debes proporcionar la contraseña actual y la nueva contraseña' });
    }

    if (passwordNueva.length < 6) {
      return res.status(400).json({ mensaje: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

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
    console.error('[Error en actualizarPassword]:', error.message);
    res.status(500).json({ mensaje: 'Error al actualizar contraseña' });
  }
};

module.exports = {
  registro,
  login,
  getMe,
  actualizarPerfil,
  actualizarPassword
};
