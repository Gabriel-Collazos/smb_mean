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

// @desc    Obtener un libro por ID (optimizado con .lean())
// @route   GET /api/libros/:id
// @access  Privado
const getLibroById = async (req, res, next) => {
  try {
    const libro = await Libro.findOne({ _id: req.params.id, userId: req.usuario._id }).lean();
    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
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
      titulo: titulo.trim(),
      autor: autor ? autor.trim() : '',
      categoria: categoria ? categoria.trim() : '',
      descripcion: descripcion ? descripcion.trim() : '',
      estado: estado && ['pendiente', 'leyendo', 'terminado'].includes(estado) ? estado : 'pendiente'
    });

    res.status(201).json(nuevoLibro);
  } catch (error) {
    next(error);
  }
};

// @desc    Actualizar un libro (datos o estado)
// @route   PUT /api/libros/:id
// @access  Privado
const updateLibro = async (req, res, next) => {
  try {
    const libro = await Libro.findOne({ _id: req.params.id, userId: req.usuario._id });

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

    const { titulo, autor, categoria, descripcion, estado } = req.body;

    if (titulo !== undefined) libro.titulo = titulo.trim();
    if (autor !== undefined) libro.autor = autor.trim();
    if (categoria !== undefined) libro.categoria = categoria.trim();
    if (descripcion !== undefined) libro.descripcion = descripcion.trim();
    if (estado !== undefined && ['pendiente', 'leyendo', 'terminado'].includes(estado)) {
      libro.estado = estado;
    }

    const libroActualizado = await libro.save();
    res.json(libroActualizado);
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar un libro
// @route   DELETE /api/libros/:id
// @access  Privado
const deleteLibro = async (req, res, next) => {
  try {
    const libro = await Libro.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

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
