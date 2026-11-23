const express = require('express');
const router = express.Router();
const {
  getRutinas,
  getRutinaById,
  createRutina,
  updateRutina,
  deleteRutina
} = require('../controllers/rutinasController');
const { protegerRuta } = require('../middleware/authMiddleware');
const { validarRutina, validarObjectId } = require('../middleware/validator');

// Todas las rutas de rutinas requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getRutinas)
  .post(validarRutina, createRutina);

router.route('/:id')
  .all(validarObjectId)
  .get(getRutinaById)
  .put(validarRutina, updateRutina)
  .delete(deleteRutina);

module.exports = router;
