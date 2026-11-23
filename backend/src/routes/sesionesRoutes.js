const express = require('express');
const router = express.Router();
const {
  getSesiones,
  getSesionById,
  createSesion,
  deleteSesion
} = require('../controllers/sesionesController');
const { protegerRuta } = require('../middleware/authMiddleware');
const { validarSesion, validarObjectId } = require('../middleware/validator');

// Todas las rutas de sesiones requieren autenticación JWT
router.use(protegerRuta);

router.route('/')
  .get(getSesiones)
  .post(validarSesion, createSesion);

router.route('/:id')
  .all(validarObjectId)
  .get(getSesionById)
  .delete(deleteSesion);

module.exports = router;
