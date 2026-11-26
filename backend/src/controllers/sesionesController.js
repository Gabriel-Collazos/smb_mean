const Sesion = require('../models/Sesion');

// @desc    Obtener todo el historial de sesiones/progreso del usuario (optimizado con .lean())
// @route   GET /api/sesiones
// @access  Privado
const getSesiones = async (req, res, next) => {
  try {
    const sesiones = await Sesion.find({ userId: req.usuario._id })
      .sort({ fecha: -1 })
      .lean();
    res.json(sesiones);
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener una sesión por ID (optimizado con .lean() y prevención IDOR)
// @route   GET /api/sesiones/:id
// @access  Privado
const getSesionById = async (req, res, next) => {
  try {
    const sesion = await Sesion.findById(req.params.id).lean();
    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
    }
    if (sesion.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }
    res.json(sesion);
  } catch (error) {
    next(error);
  }
};

// @desc    Crear/Registrar nueva sesión de progreso
// @route   POST /api/sesiones
// @access  Privado
const createSesion = async (req, res, next) => {
  try {
    const { fecha, rutina, peso, notas } = req.body;

    let pesoValido = null;
    if (peso !== undefined && peso !== '' && peso !== null) {
      const p = Number(peso);
      if (!isNaN(p) && p >= 20 && p <= 400) {
        pesoValido = Math.round(p * 10) / 10;
      }
    }

    const nuevaSesion = await Sesion.create({
      userId: req.usuario._id,
      fecha: fecha ? new Date(fecha) : new Date(),
      rutina: rutina ? String(rutina).trim().substring(0, 120) : '',
      peso: pesoValido,
      notas: notas ? String(notas).trim().substring(0, 1000) : ''
    });

    res.status(201).json(nuevaSesion);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar una sesión (prevención IDOR)
// @route   DELETE /api/sesiones/:id
// @access  Privado
const deleteSesion = async (req, res, next) => {
  try {
    const sesion = await Sesion.findById(req.params.id);

    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
    }

    if (sesion.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }

    await Sesion.findByIdAndDelete(req.params.id);
    res.json({ mensaje: 'Sesión eliminada correctamente', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSesiones,
  getSesionById,
  createSesion,
  deleteSesion
};
