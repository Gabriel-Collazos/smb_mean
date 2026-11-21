require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const conectarDB = require('./config/db');

// Rutas
const authRoutes = require('./routes/authRoutes');
const rutinasRoutes = require('./routes/rutinasRoutes');
const sesionesRoutes = require('./routes/sesionesRoutes');
const librosRoutes = require('./routes/librosRoutes');

const app = express();

// Confianza en el reverse proxy (para entornos cloud como Render/Railway con rate limiting)
app.set('trust proxy', 1);

// Protección de cabeceras HTTP con Helmet
app.use(helmet({ crossOriginResourcePolicy: false }));

// Rate Limiters para protección contra fuerza bruta y DoS
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 30, // 30 intentos por IP cada 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    mensaje: 'Demasiados intentos de acceso desde esta IP. Por favor intenta de nuevo en 15 minutos.'
  }
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500, // 500 peticiones por IP cada 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    mensaje: 'Demasiadas solicitudes al servidor desde esta IP. Por favor disminuye la frecuencia.'
  }
});

// Conexión a MongoDB
conectarDB();

// Configuración de CORS estricta y dinámica
const origenesConfigurados = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((url) => url.trim().replace(/\/$/, ''))
  : [];

const origenesPermitidos = [
  'http://localhost:4200', // Angular dev
  'http://127.0.0.1:4200',
  ...origenesConfigurados
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Permitir peticiones sin origen (como Postman, mobile o curl)
      if (!origin) {
        return callback(null, true);
      }

      // Permitir si el origen está explícitamente en la lista permitida
      if (origenesPermitidos.includes(origin)) {
        return callback(null, true);
      }

      // Permitir en desarrollo local de cualquier puerto localhost o 127.0.0.1
      if (process.env.NODE_ENV !== 'production' && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
        return callback(null, true);
      }

      console.warn(`[CORS Bloqueado]: Origen no autorizado -> ${origin}`);
      return callback(new Error('No permitido por la política CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Middlewares para parseo de JSON y formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ruta de estado / bienvenida
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    mensaje: 'API de Salud Mental y Bienestar (SMB) en línea',
    version: '1.0.0'
  });
});

// Montaje de rutas API con Rate Limiting
app.use('/api', generalLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/rutinas', rutinasRoutes);
app.use('/api/sesiones', sesionesRoutes);
app.use('/api/libros', librosRoutes);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ mensaje: `Ruta no encontrada: ${req.originalUrl}` });
});

// Middleware global de manejo de errores
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.error('[Error de Servidor]:', err.stack);
  } else {
    console.error('[Error de Servidor]:', err.message);
  }
  res.status(err.status || 500).json({
    mensaje: err.message || 'Error interno del servidor'
  });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`[Servidor SMB] Corriendo en http://localhost:${PORT}`);
  console.log(`[Servidor SMB] Modo: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server };
