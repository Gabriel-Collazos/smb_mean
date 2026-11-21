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

// Todas las rutas de libros requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getLibros)
  .post(createLibro);

router.route('/:id')
  .get(getLibroById)
  .put(updateLibro)
  .delete(deleteLibro);

module.exports = router;
