const mongoose = require('mongoose');
const Rutina = require('../models/Rutina');

// @desc    Obtener todas las rutinas del usuario
// @route   GET /api/rutinas
// @access  Privado
const getRutinas = async (req, res) => {
  try {
    const rutinas = await Rutina.find({ userId: req.usuario._id }).sort({ createdAt: -1 });
    res.json(rutinas);
  } catch (error) {
    console.error('[Error getRutinas]:', error.message);
    res.status(500).json({ mensaje: 'Error al obtener rutinas' });
  }
};

// @desc    Obtener una rutina por ID
// @route   GET /api/rutinas/:id
// @access  Privado
const getRutinaById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de rutina no válido' });
    }

    const rutina = await Rutina.findOne({ _id: req.params.id, userId: req.usuario._id });
    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }
    res.json(rutina);
  } catch (error) {
    console.error('[Error getRutinaById]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al buscar la rutina' });
  }
};

// @desc    Crear una nueva rutina
// @route   POST /api/rutinas
// @access  Privado
const createRutina = async (req, res) => {
  try {
    const { nombre, descripcion, ejercicios } = req.body;

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ mensaje: 'El nombre de la rutina es requerido' });
    }

    const nuevaRutina = await Rutina.create({
      userId: req.usuario._id,
      nombre,
      descripcion: descripcion || '',
      ejercicios: Array.isArray(ejercicios) ? ejercicios : []
    });

    res.status(201).json(nuevaRutina);
  } catch (error) {
    console.error('[Error createRutina]:', error.message);
    res.status(500).json({ mensaje: 'Error al crear la rutina' });
  }
};

// @desc    Actualizar una rutina existente
// @route   PUT /api/rutinas/:id
// @access  Privado
const updateRutina = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de rutina no válido' });
    }

    const rutina = await Rutina.findOne({ _id: req.params.id, userId: req.usuario._id });

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    const { nombre, descripcion, ejercicios } = req.body;
    if (nombre !== undefined) rutina.nombre = nombre;
    if (descripcion !== undefined) rutina.descripcion = descripcion;
    if (ejercicios !== undefined && Array.isArray(ejercicios)) rutina.ejercicios = ejercicios;

    const rutinaActualizada = await rutina.save();
    res.json(rutinaActualizada);
  } catch (error) {
    console.error('[Error updateRutina]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al actualizar la rutina' });
  }
};

// @desc    Eliminar una rutina
// @route   DELETE /api/rutinas/:id
// @access  Privado
const deleteRutina = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de rutina no válido' });
    }

    const rutina = await Rutina.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    res.json({ mensaje: 'Rutina eliminada correctamente', id: req.params.id });
  } catch (error) {
    console.error('[Error deleteRutina]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al eliminar la rutina' });
  }
};

module.exports = {
  getRutinas,
  getRutinaById,
  createRutina,
  updateRutina,
  deleteRutina
};
