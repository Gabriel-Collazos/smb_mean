const express = require('express');
const router = express.Router();
const {
  getSesiones,
  getSesionById,
  createSesion,
  deleteSesion
} = require('../controllers/sesionesController');
const { protegerRuta } = require('../middleware/authMiddleware');

// Todas las rutas de sesiones requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getSesiones)
  .post(createSesion);

router.route('/:id')
  .get(getSesionById)
  .delete(deleteSesion);

module.exports = router;
