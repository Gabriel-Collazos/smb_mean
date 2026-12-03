require('dotenv').config();

// Validación preventiva de variables de entorno críticas al arranque
const variablesRequeridas = ['MONGO_URI', 'JWT_SECRET'];
const variablesFaltantes = variablesRequeridas.filter(
  (v) => !process.env[v] || !process.env[v].trim()
);

if (variablesFaltantes.length > 0) {
  console.error('\n============================================================');
  console.error('[Error Crítico de Inicialización] Faltan variables de entorno obligatorias:');
  variablesFaltantes.forEach((v) => console.error(`  - ${v}`));
  console.error('Por favor configúralas en tu archivo .env o en las variables de tu proveedor.');
  console.error('============================================================\n');
  process.exit(1);
}

if (process.env.JWT_SECRET.trim().length < 32) {
  console.warn('[Aviso de Configuración]: JWT_SECRET tiene menos de 32 caracteres. Se recomienda usar una clave más larga en producción.');
}

if (process.env.NODE_ENV === 'production' && (!process.env.CLIENT_URL || !process.env.CLIENT_URL.trim())) {
  console.warn('[Aviso de Configuración]: NODE_ENV=production sin CLIENT_URL definido. El navegador bloqueará orígenes no configurados.');
}

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const conectarDB = require('./config/db');
const mongoSanitize = require('./middleware/mongoSanitize');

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
const authLimitMessage = {
  mensaje: 'Demasiados intentos de acceso desde esta IP. Por favor intenta de nuevo en 15 minutos.'
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 15, // 15 intentos fallidos por IP cada 15 min
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: authLimitMessage
});

const registroLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 15, // 15 intentos por IP cada 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: authLimitMessage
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

// La conexión a MongoDB se inicia en el arranque principal (ver require.main === module)

// Configuración de CORS estricta y dinámica
const origenesConfigurados = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((url) => url.trim().replace(/\/$/, ''))
  : [];

const origenesPermitidos = [
  ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:4200', 'http://127.0.0.1:4200'] : []),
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

// Middlewares para parseo de JSON y formularios con límite de carga
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Protección frente a inyecciones NoSQL ($gt, $ne, etc.)
app.use(mongoSanitize);

// Endpoint de salud (fuera de los limitadores)
app.get('/health', (req, res) => {
  const conectado = mongoose.connection.readyState === 1;
  res.status(conectado ? 200 : 503).json({ status: conectado ? 'ok' : 'error' });
});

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
app.post('/api/auth/login', loginLimiter);
app.post('/api/auth/registro', registroLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/rutinas', rutinasRoutes);
app.use('/api/sesiones', sesionesRoutes);
app.use('/api/libros', librosRoutes);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ mensaje: `Ruta no encontrada: ${req.originalUrl}` });
});

// Middleware global de manejo centralizado de errores
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;

  if (process.env.NODE_ENV !== 'production') {
    console.error(`[Error de Servidor ${statusCode}] [${req.method} ${req.originalUrl}]:`, err.stack || err);
  } else {
    console.error(`[Error de Servidor ${statusCode}] [${req.method} ${req.originalUrl}]:`, err.message);
  }

  // Manejo de errores específicos de JSON / Mongoose / CORS
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'Formato JSON inválido' });
  }

  if (err.code === 11000) {
    const mensajeDuplicado = err.keyPattern && err.keyPattern.correo
      ? 'Ya existe una cuenta con ese correo electrónico'
      : 'Ya existe un registro con esos datos';
    return res.status(400).json({ mensaje: mensajeDuplicado });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ mensaje: 'Formato de identificador no válido' });
  }

  if (err.name === 'ValidationError') {
    const mensajes = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ mensaje: 'Error de validación', errores: mensajes });
  }

  if (err.message === 'No permitido por la política CORS') {
    return res.status(403).json({ mensaje: 'Acceso denegado por política CORS' });
  }

  const esErrorControlado = Boolean(err.expose || err.isOperational);
  const mensajeRespuesta =
    process.env.NODE_ENV === 'production' && !esErrorControlado
      ? 'Error interno del servidor'
      : err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    mensaje: mensajeRespuesta
  });
});

// Iniciar servidor
let server = null;
const iniciarServidor = (port = process.env.PORT || 3000) => {
  server = app.listen(port, () => {
    const puertoReal = server.address()?.port ?? port;
    console.log(`[Servidor SMB] Corriendo en http://localhost:${puertoReal}`);
    console.log(`[Servidor SMB] Modo: ${process.env.NODE_ENV || 'development'}`);
  });
  return server;
};

let cerrandoServidor = false;
const cerrarOrdenadamente = (codigoSalida, motivo) => {
  if (cerrandoServidor) return;
  cerrandoServidor = true;
  console.log(`[Servidor SMB] Cerrando proceso (${motivo})...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[Servidor SMB] Tiempo límite de cierre alcanzado. Forzando salida.');
    process.exit(codigoSalida);
  }, 10000);
  forceExitTimer.unref();

  const cerrarMongoYSalir = () => {
    mongoose.connection.close(false)
      .then(() => process.exit(codigoSalida))
      .catch(() => process.exit(codigoSalida));
  };

  if (server) {
    server.close(cerrarMongoYSalir);
  } else {
    cerrarMongoYSalir();
  }
};

process.on('SIGTERM', () => cerrarOrdenadamente(0, 'SIGTERM'));

process.on('unhandledRejection', (reason) => {
  const detalle = reason instanceof Error ? reason.message : String(reason);
  console.error('[Unhandled Rejection]:', detalle);
  cerrarOrdenadamente(1, 'unhandledRejection');
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err?.message || String(err));
  cerrarOrdenadamente(1, 'uncaughtException');
});

if (require.main === module) {
  conectarDB();
  iniciarServidor();
}

module.exports = { app, iniciarServidor, conectarDB };

