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

// @desc    Obtener una sesión por ID (optimizado con .lean())
// @route   GET /api/sesiones/:id
// @access  Privado
const getSesionById = async (req, res, next) => {
  try {
    const sesion = await Sesion.findOne({ _id: req.params.id, userId: req.usuario._id }).lean();
    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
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

    const pesoValido = peso !== undefined && peso !== '' && peso !== null && !isNaN(Number(peso))
      ? Number(peso)
      : null;

    const nuevaSesion = await Sesion.create({
      userId: req.usuario._id,
      fecha: fecha ? new Date(fecha) : new Date(),
      rutina: rutina ? rutina.trim() : '',
      peso: pesoValido,
      notas: notas ? notas.trim() : ''
    });

    res.status(201).json(nuevaSesion);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar una sesión
// @route   DELETE /api/sesiones/:id
// @access  Privado
const deleteSesion = async (req, res, next) => {
  try {
    const sesion = await Sesion.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
    }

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
