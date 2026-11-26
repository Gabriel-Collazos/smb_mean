const Libro = require('../models/Libro');

// @desc    Obtener todos los libros del usuario (optimizado con .lean())
// @route   GET /api/libros
// @access  Privado
const getLibros = async (req, res, next) => {
  try {
    const libros = await Libro.find({ userId: req.usuario._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json(libros);
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener un libro por ID (optimizado con .lean() y prevención IDOR)
// @route   GET /api/libros/:id
// @access  Privado
const getLibroById = async (req, res, next) => {
  try {
    const libro = await Libro.findById(req.params.id).lean();
    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }
    if (libro.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }
    res.json(libro);
  } catch (error) {
    next(error);
  }
};

// @desc    Crear un nuevo libro
// @route   POST /api/libros
// @access  Privado
const createLibro = async (req, res, next) => {
  try {
    const { titulo, autor, categoria, descripcion, estado } = req.body;

    const nuevoLibro = await Libro.create({
      userId: req.usuario._id,
      titulo: String(titulo || '').trim().substring(0, 200),
      autor: autor ? String(autor).trim().substring(0, 150) : '',
      categoria: categoria ? String(categoria).trim().substring(0, 100) : '',
      descripcion: descripcion ? String(descripcion).trim().substring(0, 2000) : '',
      estado: estado && ['pendiente', 'leyendo', 'terminado'].includes(estado) ? estado : 'pendiente'
    });

    res.status(201).json(nuevoLibro);
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar un libro (prevención IDOR)
// @route   PUT /api/libros/:id
// @access  Privado
const updateLibro = async (req, res, next) => {
  try {
    const libro = await Libro.findById(req.params.id);

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

    if (libro.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }

    const { titulo, autor, categoria, descripcion, estado } = req.body;

    if (titulo !== undefined && typeof titulo === 'string') libro.titulo = titulo.trim().substring(0, 200);
    if (autor !== undefined && typeof autor === 'string') libro.autor = autor.trim().substring(0, 150);
    if (categoria !== undefined && typeof categoria === 'string') libro.categoria = categoria.trim().substring(0, 100);
    if (descripcion !== undefined && typeof descripcion === 'string') libro.descripcion = descripcion.trim().substring(0, 2000);
    if (estado !== undefined && ['pendiente', 'leyendo', 'terminado'].includes(estado)) {
      libro.estado = estado;
    }

    const libroActualizado = await libro.save();
    res.json(libroActualizado);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar un libro (prevención IDOR)
// @route   DELETE /api/libros/:id
// @access  Privado
const deleteLibro = async (req, res, next) => {
  try {
    const libro = await Libro.findById(req.params.id);

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

    if (libro.userId.toString() !== req.usuario._id.toString()) {
      return res.status(403).json({ mensaje: 'Acceso denegado: este recurso pertenece a otro usuario' });
    }

    await Libro.findByIdAndDelete(req.params.id);
    res.json({ mensaje: 'Libro eliminado correctamente', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLibros,
  getLibroById,
  createLibro,
  updateLibro,
  deleteLibro
};
