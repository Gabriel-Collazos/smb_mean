const mongoose = require('mongoose');
const Libro = require('../models/Libro');

// @desc    Obtener todos los libros del usuario
// @route   GET /api/libros
// @access  Privado
const getLibros = async (req, res) => {
  try {
    const libros = await Libro.find({ userId: req.usuario._id }).sort({ createdAt: -1 });
    res.json(libros);
  } catch (error) {
    console.error('[Error getLibros]:', error.message);
    res.status(500).json({ mensaje: 'Error al obtener libros' });
  }
};

// @desc    Obtener un libro por ID
// @route   GET /api/libros/:id
// @access  Privado
const getLibroById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de libro no válido' });
    }

    const libro = await Libro.findOne({ _id: req.params.id, userId: req.usuario._id });
    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }
    res.json(libro);
  } catch (error) {
    console.error('[Error getLibroById]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al buscar libro' });
  }
};

// @desc    Crear un nuevo libro
// @route   POST /api/libros
// @access  Privado
const createLibro = async (req, res) => {
  try {
    const { titulo, autor, categoria, descripcion, estado } = req.body;

    if (!titulo || !titulo.trim()) {
      return res.status(400).json({ mensaje: 'El título del libro es obligatorio' });
    }

    const nuevoLibro = await Libro.create({
      userId: req.usuario._id,
      titulo,
      autor: autor || '',
      categoria: categoria || '',
      descripcion: descripcion || '',
      estado: estado && ['pendiente', 'leyendo', 'terminado'].includes(estado) ? estado : 'pendiente'
    });

    res.status(201).json(nuevoLibro);
  } catch (error) {
    console.error('[Error createLibro]:', error.message);
    res.status(500).json({ mensaje: 'Error al registrar libro' });
  }
};

// @desc    Actualizar un libro (datos o estado)
// @route   PUT /api/libros/:id
// @access  Privado
const updateLibro = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de libro no válido' });
    }

    const libro = await Libro.findOne({ _id: req.params.id, userId: req.usuario._id });

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

    const { titulo, autor, categoria, descripcion, estado } = req.body;

    if (titulo !== undefined) libro.titulo = titulo;
    if (autor !== undefined) libro.autor = autor;
    if (categoria !== undefined) libro.categoria = categoria;
    if (descripcion !== undefined) libro.descripcion = descripcion;
    if (estado !== undefined && ['pendiente', 'leyendo', 'terminado'].includes(estado)) {
      libro.estado = estado;
    }

    const libroActualizado = await libro.save();
    res.json(libroActualizado);
  } catch (error) {
    console.error('[Error updateLibro]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al actualizar libro' });
  }
};

// @desc    Eliminar un libro
// @route   DELETE /api/libros/:id
// @access  Privado
const deleteLibro = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'Formato de ID de libro no válido' });
    }

    const libro = await Libro.findOneAndDelete({ _id: req.params.id, userId: req.usuario._id });

    if (!libro) {
      return res.status(404).json({ mensaje: 'Libro no encontrado' });
    }

    res.json({ mensaje: 'Libro eliminado correctamente', id: req.params.id });
  } catch (error) {
    console.error('[Error deleteLibro]:', error.message);
    if (error.name === 'CastError') {
      return res.status(400).json({ mensaje: 'Formato de ID no válido' });
    }
    res.status(500).json({ mensaje: 'Error al eliminar libro' });
  }
};

module.exports = {
  getLibros,
  getLibroById,
  createLibro,
  updateLibro,
  deleteLibro
};
