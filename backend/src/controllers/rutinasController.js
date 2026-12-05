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

// @desc    Obtener una rutina por ID (optimizado con .lean() y prevención IDOR)
// @route   GET /api/rutinas/:id
// @access  Privado
const getRutinaById = async (req, res, next) => {
  try {
    const rutina = await Rutina.findById(req.params.id).lean();
    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }
    if (rutina.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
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

    const ejerciciosSaneados = Array.isArray(ejercicios)
      ? ejercicios.map((ej) => ({
          nombre: String(ej.nombre || '').trim(),
          series: Math.max(1, Math.min(100, Math.floor(Number(ej.series) || 4))),
          repeticiones: Math.max(1, Math.min(1000, Math.floor(Number(ej.repeticiones) || 12))),
          notas: ej.notas ? String(ej.notas).trim().substring(0, 500) : ''
        }))
      : [];

    const nuevaRutina = await Rutina.create({
      userId: req.usuario._id,
      nombre: nombre.trim(),
      descripcion: descripcion ? descripcion.trim().substring(0, 500) : '',
      ejercicios: ejerciciosSaneados
    });

    res.status(201).json(nuevaRutina);
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar una rutina existente (prevención IDOR)
// @route   PUT /api/rutinas/:id
// @access  Privado
const updateRutina = async (req, res, next) => {
  try {
    const rutina = await Rutina.findById(req.params.id);

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    if (rutina.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }

    const { nombre, descripcion, ejercicios } = req.body;
    if (nombre !== undefined && typeof nombre === 'string') rutina.nombre = nombre.trim();
    if (descripcion !== undefined && typeof descripcion === 'string') rutina.descripcion = descripcion.trim().substring(0, 500);
    if (ejercicios !== undefined && Array.isArray(ejercicios)) {
      rutina.ejercicios = ejercicios.map((ej) => ({
        nombre: String(ej.nombre || '').trim(),
        series: Math.max(1, Math.min(100, Math.floor(Number(ej.series) || 4))),
        repeticiones: Math.max(1, Math.min(1000, Math.floor(Number(ej.repeticiones) || 12))),
        notas: ej.notas ? String(ej.notas).trim().substring(0, 500) : ''
      }));
    }

    const rutinaActualizada = await rutina.save();
    res.json(rutinaActualizada);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar una rutina (prevención IDOR)
// @route   DELETE /api/rutinas/:id
// @access  Privado
const deleteRutina = async (req, res, next) => {
  try {
    const rutina = await Rutina.findById(req.params.id);

    if (!rutina) {
      return res.status(404).json({ mensaje: 'Rutina no encontrada' });
    }

    if (rutina.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }

    await Rutina.findByIdAndDelete(req.params.id);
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
