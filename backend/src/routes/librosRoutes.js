const express = require('express');
const router = express.Router();
const {
  getLibros,
  getLibroById,
  createLibro,
  updateLibro,
  deleteLibro
} = require('../controllers/librosController');
const { protegerRuta } = require('../middleware/authMiddleware');
const { validarLibro, validarObjectId } = require('../middleware/validator');

// Todas las rutas de libros requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getLibros)
  .post(validarLibro, createLibro);

router.route('/:id')
  .all(validarObjectId)
  .get(getLibroById)
  .put(validarLibro, updateLibro)
  .delete(deleteLibro);

module.exports = router;
