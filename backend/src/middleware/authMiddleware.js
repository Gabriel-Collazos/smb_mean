const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protegerRuta = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.slice(7).trim();
    if (!token) {
      return res.status(401).json({ mensaje: 'Acceso denegado: no se proporcionó token' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

      // Adjuntar usuario a la request (sin password)
      req.usuario = await User.findById(decoded.id).select('-password');

      if (!req.usuario) {
        return res.status(401).json({ mensaje: 'Usuario no encontrado o no autorizado' });
      }

      return next();
    } catch (error) {
      console.error('[Auth Middleware Error]:', error.message);
      return res.status(401).json({ mensaje: 'Token no válido o expirado' });
    }
  }

  if (!token) {
    return res.status(401).json({ mensaje: 'Acceso denegado: no se proporcionó token' });
  }
};

module.exports = { protegerRuta };
