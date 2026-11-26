const express = require('express');
const router = express.Router();
const {
  registro,
  login,
  getMe,
  actualizarPerfil,
  actualizarPassword
} = require('../controllers/authController');
const { protegerRuta } = require('../middleware/authMiddleware');
const {
  validarRegistro,
  validarLogin,
  validarActualizarPassword,
  validarPerfil
} = require('../middleware/validator');

router.post('/registro', validarRegistro, registro);
router.post('/login', validarLogin, login);
router.get('/me', protegerRuta, getMe);
router.put('/perfil', protegerRuta, validarPerfil, actualizarPerfil);
router.put('/password', protegerRuta, validarActualizarPassword, actualizarPassword);

module.exports = router;
