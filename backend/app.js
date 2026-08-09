/**
 * SMB - Punto de entrada del backend (Node.js / Express)
 * Pendiente de implementación: conectar rutas, modelos y middlewares.
 */

const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'SMB API' });
});

app.listen(PORT, () => {
  console.log(`SMB API escuchando en http://localhost:${PORT}`);
});

module.exports = app;
