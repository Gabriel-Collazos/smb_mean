const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

function derivarUriTest(uriOriginal) {
  if (!uriOriginal || typeof uriOriginal !== 'string') {
    throw new Error('ABORTADO: no se encontró MONGO_URI para derivar la base de pruebas.');
  }
  const url = new URL(uriOriginal);
  const dbActual = url.pathname.replace(/^\//, '');
  if (!dbActual) {
    throw new Error('ABORTADO: MONGO_URI no especifica nombre de base de datos.');
  }
  const dbTest = dbActual.endsWith('_test') ? dbActual : `${dbActual}_test`;
  url.pathname = `/${dbTest}`;
  return { testUri: url.toString(), dbTest };
}

const fuenteUri = process.env.MONGO_URI_TEST || process.env.MONGO_URI;
const { testUri, dbTest } = derivarUriTest(fuenteUri);

// Guardia estricto ANTES de importar server.js o conectar
if (!dbTest.endsWith('_test')) {
  console.error(`ABORTADO: la base de datos de pruebas "${dbTest}" debe terminar en "_test".`);
  process.exit(1);
}
process.env.MONGO_URI = testUri;
process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const { app, iniciarServidor, conectarDB } = require('../src/server');
const User = require('../src/models/User');
const Rutina = require('../src/models/Rutina');
const Sesion = require('../src/models/Sesion');
const Libro = require('../src/models/Libro');

let server;
let baseUrl;

// Registros creados exclusivamente por esta suite para limpiar solo lo propio
const creados = {
  userIds: [],
  rutinaIds: [],
  sesionIds: [],
  libroIds: []
};

async function api(route, { method = 'GET', body, token, rawBody, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
  } else if (body !== undefined) {
    payload = JSON.stringify(body);
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: reqHeaders,
    body: payload
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, json, text };
}

describe('Backend SMB — Pruebas de integración', () => {
  const sufijo = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const correoA = `test_a_${sufijo}@smb.test`;
  const correoB = `test_b_${sufijo}@smb.test`;
  const passValida = 'ClaveSegura123';
  let tokenA = '';
  let tokenB = '';
  let rutinaBId = '';
  let sesionBId = '';
  let libroBId = '';

  before(async () => {
    await conectarDB();
    if (!mongoose.connection.name.endsWith('_test')) {
      await mongoose.connection.close(false);
      throw new Error(`ABORTADO: conectado a "${mongoose.connection.name}", que no termina en "_test".`);
    }
    server = iniciarServidor(0);
    await new Promise((resolve) => {
      if (server.listening) return resolve();
      server.once('listening', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name.endsWith('_test')) {
        if (creados.rutinaIds.length) await Rutina.deleteMany({ _id: { $in: creados.rutinaIds } });
        if (creados.sesionIds.length) await Sesion.deleteMany({ _id: { $in: creados.sesionIds } });
        if (creados.libroIds.length) await Libro.deleteMany({ _id: { $in: creados.libroIds } });
        if (creados.userIds.length) {
          await Rutina.deleteMany({ userId: { $in: creados.userIds } });
          await Sesion.deleteMany({ userId: { $in: creados.userIds } });
          await Libro.deleteMany({ userId: { $in: creados.userIds } });
          await User.deleteMany({ _id: { $in: creados.userIds } });
        }
      }
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close(false);
      }
    }
  });

  it('GET /health responde 200 solo con { status: "ok" }', async () => {
    const r = await api('/health');
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { status: 'ok' });
  });

  it('Registro válido (A y B) e inválido (correo, password > 72 bytes, fecha futura)', async () => {
    const rBadEmail = await api('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Ana', correo: 'invalido', password: passValida }
    });
    assert.equal(rBadEmail.status, 400);

    const rPwd73 = await api('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Ana', correo: `p73_${sufijo}@smb.test`, password: 'á'.repeat(37) }
    });
    assert.equal(rPwd73.status, 400);

    const rFut = await api('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Ana', correo: `fut_${sufijo}@smb.test`, password: passValida, fechaNacimiento: '2099-01-01' }
    });
    assert.equal(rFut.status, 400);

    const regA = await api('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Usuario A', correo: correoA, password: passValida, fechaNacimiento: null }
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.json?.usuario?._id);
    creados.userIds.push(regA.json.usuario._id);

    const regB = await api('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Usuario B', correo: correoB, password: passValida }
    });
    assert.equal(regB.status, 201);
    assert.ok(regB.json?.usuario?._id);
    creados.userIds.push(regB.json.usuario._id);
  });

  it('Login válido e inválido: usuario inexistente y contraseña incorrecta dan el mismo mensaje', async () => {
    const rNoUser = await api('/api/auth/login', {
      method: 'POST',
      body: { correo: `noexiste_${sufijo}@smb.test`, password: passValida }
    });
    const rBadPass = await api('/api/auth/login', {
      method: 'POST',
      body: { correo: correoA, password: 'PasswordIncorrecta1' }
    });
    assert.equal(rNoUser.status, 401);
    assert.equal(rBadPass.status, 401);
    assert.equal(rNoUser.json?.mensaje, rBadPass.json?.mensaje);

    const loginA = await api('/api/auth/login', {
      method: 'POST',
      body: { correo: correoA, password: passValida }
    });
    assert.equal(loginA.status, 200);
    assert.ok(loginA.json?.token);
    tokenA = loginA.json.token;

    const loginB = await api('/api/auth/login', {
      method: 'POST',
      body: { correo: correoB, password: passValida }
    });
    assert.equal(loginB.status, 200);
    assert.ok(loginB.json?.token);
    tokenB = loginB.json.token;
  });

  it('Ruta protegida sin token, con token mal formado y con token válido', async () => {
    const sinToken = await api('/api/auth/me');
    assert.equal(sinToken.status, 401);

    const sinEspacio = await api('/api/auth/me', { headers: { Authorization: `Bearer${tokenA}` } });
    assert.equal(sinEspacio.status, 401);

    const malFormado = await api('/api/auth/me', { token: 'token.mal.formado' });
    assert.equal(malFormado.status, 401);

    const valido = await api('/api/auth/me', { token: tokenA });
    assert.equal(valido.status, 200);
    assert.equal(valido.json?.correo, correoA);
  });

  it('Aislamiento entre dos usuarios (IDOR): A no puede leer, modificar ni borrar recursos de B', async () => {
    const rRutB = await api('/api/rutinas', {
      method: 'POST',
      token: tokenB,
      body: { nombre: 'Rutina de B', descripcion: 'Privada', ejercicios: [] }
    });
    assert.equal(rRutB.status, 201);
    rutinaBId = rRutB.json._id;
    creados.rutinaIds.push(rutinaBId);

    const rSesB = await api('/api/sesiones', {
      method: 'POST',
      token: tokenB,
      body: { fecha: '2026-12-03', rutina: 'Rutina de B', peso: null, notas: '' }
    });
    assert.equal(rSesB.status, 201);
    sesionBId = rSesB.json._id;
    creados.sesionIds.push(sesionBId);

    const rLibB = await api('/api/libros', {
      method: 'POST',
      token: tokenB,
      body: { titulo: 'Libro de B', autor: 'Autor', categoria: 'General', descripcion: '', estado: 'pendiente' }
    });
    assert.equal(rLibB.status, 201);
    libroBId = rLibB.json._id;
    creados.libroIds.push(libroBId);

    // Usuario A intenta leer, modificar y borrar recursos de B -> 403
    assert.equal((await api(`/api/rutinas/${rutinaBId}`, { token: tokenA })).status, 403);
    assert.equal((await api(`/api/rutinas/${rutinaBId}`, { method: 'PUT', token: tokenA, body: { nombre: 'Hack' } })).status, 403);
    assert.equal((await api(`/api/rutinas/${rutinaBId}`, { method: 'DELETE', token: tokenA })).status, 403);

    assert.equal((await api(`/api/sesiones/${sesionBId}`, { token: tokenA })).status, 403);
    assert.equal((await api(`/api/sesiones/${sesionBId}`, { method: 'DELETE', token: tokenA })).status, 403);

    assert.equal((await api(`/api/libros/${libroBId}`, { token: tokenA })).status, 403);
    assert.equal((await api(`/api/libros/${libroBId}`, { method: 'PUT', token: tokenA, body: { estado: 'terminado' } })).status, 403);
    assert.equal((await api(`/api/libros/${libroBId}`, { method: 'DELETE', token: tokenA })).status, 403);

    // Usuario B conserva intactos sus recursos
    assert.equal((await api(`/api/rutinas/${rutinaBId}`, { token: tokenB })).status, 200);
    assert.equal((await api(`/api/sesiones/${sesionBId}`, { token: tokenB })).status, 200);
    assert.equal((await api(`/api/libros/${libroBId}`, { token: tokenB })).status, 200);
  });

  it('Body ausente y JSON malformado devuelven 400', async () => {
    const rSinBody = await api('/api/auth/login', { method: 'POST' });
    assert.equal(rSinBody.status, 400);

    const rJsonMalo = await api('/api/auth/login', { method: 'POST', rawBody: '{json:malformado' });
    assert.equal(rJsonMalo.status, 400);
    assert.equal(rJsonMalo.json?.mensaje, 'Formato JSON inválido');
  });

  it('Peso fuera de rango (< 0 o > 700) y tipos no numéricos devuelven 400; peso 0 y 700 son válidos', async () => {
    // Inválidos: fuera de rango y tipos no numéricos (string, array, boolean)
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: -1 } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: 701 } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: '70' } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: [70] } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: true } })).status, 400);

    assert.equal((await api('/api/sesiones', { method: 'POST', token: tokenA, body: { fecha: '2026-12-03', peso: -1 } })).status, 400);
    assert.equal((await api('/api/sesiones', { method: 'POST', token: tokenA, body: { fecha: '2026-12-03', peso: 701 } })).status, 400);
    assert.equal((await api('/api/sesiones', { method: 'POST', token: tokenA, body: { fecha: '2026-12-03', peso: '70' } })).status, 400);

    // Válidos: peso 0 y peso 700, fechaNacimiento ISO completa, y fechaNacimiento inválida (2026-02-30 / 1899-12-31)
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { peso: 0, fechaNacimiento: '1995-06-15T00:00:00.000Z' } })).status, 200);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { fechaNacimiento: '2026-02-30' } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { fechaNacimiento: '1899-12-31' } })).status, 400);
    assert.equal((await api('/api/auth/perfil', { method: 'PUT', token: tokenA, body: { correo: 'a'.repeat(246) + '@test.com' } })).status, 400);

    const rSes0 = await api('/api/sesiones', { method: 'POST', token: tokenA, body: { fecha: '2026-12-03', peso: 0, notas: '' } });
    assert.equal(rSes0.status, 201);
    assert.equal(rSes0.json?.peso, 0);
    creados.sesionIds.push(rSes0.json._id);

    // Rutina con repeticiones 1000 válida y 1001 o string rechazadas
    const rRutVal = await api('/api/rutinas', {
      method: 'POST',
      token: tokenA,
      body: { nombre: 'Resistencia', descripcion: '', ejercicios: [{ nombre: 'Saltos', series: 2, repeticiones: 1000, notas: '' }] }
    });
    assert.equal(rRutVal.status, 201);
    creados.rutinaIds.push(rRutVal.json._id);

    assert.equal((await api('/api/rutinas', {
      method: 'POST',
      token: tokenA,
      body: { nombre: 'BadReps', ejercicios: [{ nombre: 'Saltos', series: 2, repeticiones: 1001 }] }
    })).status, 400);
    assert.equal((await api('/api/rutinas', {
      method: 'POST',
      token: tokenA,
      body: { nombre: 'BadType', ejercicios: [{ nombre: 'Saltos', series: '2', repeticiones: 10 }] }
    })).status, 400);
  });

  it('Inyección { "$gt": "" } en login y en req.query (Express 5) queda sanitizada', async () => {
    const rNoSqlLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { correo: { $gt: '' }, password: { $gt: '' } }
    });
    assert.equal(rNoSqlLogin.status, 400);

    // Verificar directamente si mongoSanitize limpia req.query en Express 5
    const express = require('express');
    const mongoSanitize = require('../src/middleware/mongoSanitize');
    const qApp = express();
    qApp.use(mongoSanitize);
    qApp.get('/q', (req, res) => {
      res.json({ query: req.query });
    });
    const qSrv = qApp.listen(0);
    await new Promise((resolve) => qSrv.once('listening', resolve));
    try {
      const qPort = qSrv.address().port;
      const qRes = await fetch(`http://127.0.0.1:${qPort}/q?$gt=1&ok=si&a.b=2`);
      const qJson = await qRes.json();
      assert.equal(qRes.status, 200);
      assert.equal(qJson?.query?.$gt, undefined, 'mongoSanitize debe eliminar $gt en req.query en Express 5');
      assert.equal(qJson?.query?.['a.b'], undefined, 'mongoSanitize debe eliminar claves con punto en req.query en Express 5');
      assert.equal(qJson?.query?.ok, 'si');
    } finally {
      await new Promise((resolve) => qSrv.close(resolve));
    }

    const rRutQuery = await api('/api/rutinas?nombre[$gt]=', { token: tokenA });
    assert.equal(rRutQuery.status, 200);
  });

  it('Límites de login: 15 fallos devuelven 401, el 16.º devuelve 429 sin afectar /api/auth/me', async () => {
    // Ya hubo algunos fallos en tests previos; hacemos hasta completar el 429 (máx 16 intentos)
    let hit429 = false;
    for (let i = 0; i < 16; i++) {
      const r = await api('/api/auth/login', {
        method: 'POST',
        body: { correo: correoA, password: 'PasswordErronea1' }
      });
      if (r.status === 429) {
        hit429 = true;
        assert.equal(
          r.json?.mensaje,
          'Demasiados intentos de acceso desde esta IP. Por favor intenta de nuevo en 15 minutos.'
        );
        break;
      }
      assert.equal(r.status, 401);
    }
    assert.equal(hit429, true, 'Se esperaba alcanzar HTTP 429 tras exceder los intentos fallidos');

    const meRes = await api('/api/auth/me', { token: tokenA });
    assert.equal(meRes.status, 200);
  });
});
