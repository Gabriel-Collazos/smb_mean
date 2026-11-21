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

router.post('/registro', registro);
router.post('/login', login);
router.get('/me', protegerRuta, getMe);
router.put('/perfil', protegerRuta, actualizarPerfil);
router.put('/password', protegerRuta, actualizarPassword);

module.exports = router;
