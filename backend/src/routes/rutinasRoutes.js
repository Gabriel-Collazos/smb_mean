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

// Todas las rutas de rutinas requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getRutinas)
  .post(createRutina);

router.route('/:id')
  .get(getRutinaById)
  .put(updateRutina)
  .delete(deleteRutina);

module.exports = router;
