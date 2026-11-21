const mongoose = require('mongoose');
const Sesion = require('../models/Sesion');

// @desc    Obtener todo el historial de sesiones/progreso del usuario
// @route   GET /api/sesiones
// @access  Privado
const getSesiones = async (req, res) => {
  try {
    const sesiones = await Sesion.find({ userId: req.usuario._id }).sort({ fecha: -1 });
    res.json(sesiones);
  } catch (error) {
    console.error('[Error getSesiones]:', error.message);
    res.status(500).json({ mensaje: 'Error al obtener historial de sesiones' });
  }
};

// @desc    Obtener una sesión por ID
// @route   GET /api/sesiones/:id
// @access  Privado
const getSesionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de sesión no válido' });
    }

    const sesion = await Sesion.findOne({ _id: req.params.id, userId: req.usuario._id });
    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
    }
    res.json(sesion);
  } catch (error) {
    console.error('[Error getSesionById]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al buscar sesión' });
  }
};

// @desc    Crear/Registrar nueva sesión de progreso
// @route   POST /api/sesiones
// @access  Privado
const createSesion = async (req, res) => {
  try {
    const { fecha, rutina, peso, notas } = req.body;

    const pesoValido = peso !== undefined && peso !== '' && !isNaN(Number(peso)) ? Number(peso) : null;

    const nuevaSesion = await Sesion.create({
      userId: req.usuario._id,
      fecha: fecha ? new Date(fecha) : new Date(),
      rutina: rutina || '',
      peso: pesoValido,
      notas: notas || ''
    });

    res.status(201).json(nuevaSesion);
  } catch (error) {
    console.error('[Error createSesion]:', error.message);
    res.status(500).json({ mensaje: 'Error al registrar sesión' });
  }
};

// @desc    Eliminar una sesión
// @route   DELETE /api/sesiones/:id
// @access  Privado
const deleteSesion = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de sesión no válido' });
    }

    const sesion = await Sesion.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!sesion) {
      return res.status(404).json({ mensaje: 'Sesión no encontrada' });
    }

    res.json({ mensaje: 'Sesión eliminada correctamente', id: req.params.id });
  } catch (error) {
    console.error('[Error deleteSesion]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al eliminar sesión' });
  }
};

module.exports = {
  getSesiones,
  getSesionById,
  createSesion,
  deleteSesion
};
