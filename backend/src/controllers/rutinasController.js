const Rutina = require('../models/Rutina');

// @desc    Obtener todas las rutinas del usuario (optimizado con .lean())
// @route   GET /api/rutinas
// @access  Privado
const getRutinas = async (req, res, next) => {
  try {
    const rutinas = await Rutina.find({ userId: req.usuario._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json(rutinas);
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener una rutina por ID (optimizado con .lean())
// @route   GET /api/rutinas/:id
// @access  Privado
const getRutinaById = async (req, res, next) => {
  try {
    const rutina = await Rutina.findOne({ _id: req.params.id, userId: req.usuario._id }).lean();
    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }
    res.json(rutina);
  } catch (error) {
    next(error);
  }
};

// @desc    Crear una nueva rutina
// @route   POST /api/rutinas
// @access  Privado
const createRutina = async (req, res, next) => {
  try {
    const { nombre, descripcion, ejercicios } = req.body;

    const nuevaRutina = await Rutina.create({
      userId: req.usuario._id,
      nombre: nombre.trim(),
      descripcion: descripcion ? descripcion.trim() : '',
      ejercicios: Array.isArray(ejercicios) ? ejercicios : []
    });

    res.status(201).json(nuevaRutina);
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar una rutina existente
// @route   PUT /api/rutinas/:id
// @access  Privado
const updateRutina = async (req, res, next) => {
  try {
    const rutina = await Rutina.findOne({ _id: req.params.id, userId: req.usuario._id });

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    const { nombre, descripcion, ejercicios } = req.body;
    if (nombre !== undefined) rutina.nombre = nombre.trim();
    if (descripcion !== undefined) rutina.descripcion = descripcion.trim();
    if (ejercicios !== undefined && Array.isArray(ejercicios)) rutina.ejercicios = ejercicios;

    const rutinaActualizada = await rutina.save();
    res.json(rutinaActualizada);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar una rutina
// @route   DELETE /api/rutinas/:id
// @access  Privado
const deleteRutina = async (req, res, next) => {
  try {
    const rutina = await Rutina.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    res.json({ mensaje: 'Rutina eliminada correctamente', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRutinas,
  getRutinaById,
  createRutina,
  updateRutina,
  deleteRutina
};
