/**
 * Middleware para neutralizar inyecciones NoSQL recursivas
 * Elimina cualquier clave que comience con '$' o contenga '.' en body, query o params.
 */
function limpiarNoSql(objeto) {
  if (!objeto || typeof objeto !== 'object') {
    return objeto;
  }

  if (Array.isArray(objeto)) {
    for (let i = 0; i < objeto.length; i++) {
      limpiarNoSql(objeto[i]);
    }
    return objeto;
  }

  for (const clave of Object.keys(objeto)) {
    if (clave.startsWith('$') || clave.includes('.')) {
      delete objeto[clave];
    } else if (typeof objeto[clave] === 'object' && objeto[clave] !== null) {
      limpiarNoSql(objeto[clave]);
    }
  }

  return objeto;
}

const mongoSanitize = (req, res, next) => {
  if (req.body) {
    limpiarNoSql(req.body);
  }
  if (req.query) {
    const queryLimpia = limpiarNoSql(structuredClone(req.query));
    Object.defineProperty(req, 'query', {
      value: queryLimpia,
      writable: true,
      configurable: true,
      enumerable: true
    });
  }
  if (req.params) {
    limpiarNoSql(req.params);
  }
  next();
};

module.exports = mongoSanitize;
