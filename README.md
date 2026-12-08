# SMB — Salud Mental y Bienestar

Plataforma web para la gestión integral del bienestar personal que centraliza el registro de entrenamiento físico (rutinas, ejercicios y seguimiento de sesiones) y el desarrollo de hábitos cognitivos (control y seguimiento de lecturas formativas).

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat-square&logo=angular&logoColor=white)

### Demo en producción

- **Frontend:** https://smb-web-29ml.onrender.com
- **API (health check):** https://smb-api-gvc9.onrender.com/health

> El backend corre en el plan gratuito de Render y entra en reposo tras 15 minutos sin tráfico; la primera petición tras ese periodo puede tardar hasta un minuto en responder.

---

## Estructura del Proyecto

El proyecto está estructurado bajo una arquitectura limpia y desacoplada Stack MEAN (MongoDB, Express, Angular, Node.js):

```
SMB_web/
├── backend/                  # Servidor de API RESTful con Node.js, Express y MongoDB (Mongoose)
│   ├── src/
│   │   ├── config/           # Conexión persistente a MongoDB con Mongoose (db.js)
│   │   ├── controllers/      # Controladores de lógica de negocio (Auth, Rutinas, Sesiones, Libros)
│   │   ├── middleware/       # Autenticación JWT, validación de datos y sanitización NoSQL
│   │   ├── models/           # Esquemas de Mongoose con validación tipada y reglas de integridad
│   │   ├── routes/           # Mapeo modular de rutas API protegidas
│   │   └── server.js         # Servidor Express, seguridad Helmet, Rate Limiter y CORS dinámico
│   ├── tests/                # Pruebas de integración del backend (api.test.js)
│   ├── .env.example          # Plantilla de variables de entorno para desarrollo y producción
│   └── package.json          # Dependencias y scripts de ejecución del backend
│
├── frontend/                 # Cliente SPA desarrollado en Angular (Standalone Components)
│   ├── public/               # Recursos estáticos optimizados (logos SVG, texturas e imágenes WebP)
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/         # Guards de sesión, interceptores HTTP, modelos y servicios
│   │   │   └── features/     # Módulos de vistas cargados vía Lazy Loading (Landing, Auth, Dashboard)
│   │   ├── environments/     # Configuración de entornos de API (desarrollo y producción)
│   │   ├── index.html        # Plantilla base HTML del cliente SPA
│   │   ├── main.ts           # Inicialización standalone de la aplicación
│   │   └── styles.css        # Sistema de diseño con variables CSS para modo oscuro neutro
│   ├── angular.json          # Configuración del espacio de trabajo y presupuestos de compilación
│   ├── package.json          # Dependencias y scripts del cliente Angular
│   └── vercel.json           # Archivo heredado de reescritura para Vercel (el despliegue actual en Render no lo usa)
│
├── .gitignore                # Reglas de exclusión de control de versiones
└── README.md                 # Documentación técnica general del proyecto
```

- **`backend/`**: Expone una API RESTful con seguridad en cabeceras HTTP (`helmet`), limitación de tasa de solicitudes (`express-rate-limit`), validación de entradas y formatos (`ObjectId`, rangos y tipos), autenticación por JSON Web Tokens (`HS256`) y aislamiento multitenant en MongoDB (`userId`).
- **`frontend/`**: Cliente SPA construido sobre Angular 22 con componentes Standalone, gestión reactiva de estado mediante Signals, inyección automática de tokens vía `authInterceptor`, protección de navegación con `authGuard` (verificación de expiración JWT) y rutas con carga perezosa (_Lazy Loading_).

---

## Requisitos Previos

- **Node.js**: Versión `20.x` o superior (`"engines": { "node": ">=20" }` en `backend/package.json`).
- **npm**: Versión `10.x` u `11.x` (`packageManager: npm@11.19.0` en `frontend/package.json`).
- **MongoDB**: Instancia local del servidor de base de datos en el puerto `27017` o clúster en MongoDB Atlas.
- **Angular CLI**: Versión `22.2.x` (`@angular/cli` y `@angular/build` están en `devDependencies` de `frontend/package.json`; no es obligatorio instalarlo de forma global si usas `npm start` o `npm run build`).

---

## Instalación y Ejecución Local

### 1. Iniciar Base de Datos Local

Verifica que el servicio de MongoDB se encuentre activo:

```bash
# En Windows (servicio del sistema)
net start MongoDB

# En Linux / macOS
sudo systemctl start mongod
# o con Homebrew:
brew services start mongodb-community
```

### 2. Configurar y Arrancar el Backend

```bash
cd backend
cp .env.example .env
```

Asegúrate de que el archivo `backend/.env` contenga la configuración requerida:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/smb_db
JWT_SECRET=tu_clave_secreta_jwt
CLIENT_URL=http://localhost:4200
```

Instala dependencias y arranca el servidor en modo desarrollo:

```bash
npm install
npm run dev
```

El servidor confirmará su inicio en terminal:

```text
[Servidor SMB] Corriendo en http://localhost:3000
[Servidor SMB] Modo: development
[MongoDB] Conectado exitosamente: localhost/smb_db
```

Para ejecutar las pruebas de integración del backend:

```bash
npm test
```

Las pruebas usan `node --test` contra una base de datos separada cuyo nombre termina en `_test` (derivada de `MONGO_URI` o `MONGO_URI_TEST`). El archivo `backend/tests/api.test.js` incluye una guardia que aborta la ejecución si la base de datos conectada no termina en `_test`, evitando tocar los datos reales, y limpia únicamente los registros creados durante la suite.

### 3. Configurar y Arrancar el Cliente Angular

En una terminal independiente:

```bash
cd frontend
npm install
npm start
```

La aplicación compilará mediante Vite/Esbuild y quedará disponible en **`http://localhost:4200`**, conectada a la API local `http://localhost:3000/api`.

Para compilar el proyecto para producción:

```bash
npm run build
```

---

## Endpoints de la API REST

Base URL en desarrollo: `http://localhost:3000/api` (y rutas raíz `/` y `/health`).

### Estado y Salud

| Método | Endpoint  | Acceso  | Descripción                                                                 |
| ------ | --------- | ------- | --------------------------------------------------------------------------- |
| `GET`  | `/`       | Público | Respuesta informativa de estado de la API (`status`, `mensaje`, `version`). |
| `GET`  | `/health` | Público | Health check fuera de limitadores; responde `200` (`ok`) o `503` (`error`). |

### Autenticación (`/api/auth`)

| Método | Endpoint             | Acceso        | Descripción                                                                  |
| ------ | -------------------- | ------------- | ---------------------------------------------------------------------------- |
| `POST` | `/api/auth/registro` | Público       | Registra un nuevo usuario con hashing de contraseña (bcryptjs, 10 rondas).   |
| `POST` | `/api/auth/login`    | Público       | Valida credenciales y emite token Bearer JWT con vigencia de 7 días.         |
| `GET`  | `/api/auth/me`       | Privado (JWT) | Retorna los datos del usuario autenticado sin incluir el hash de contraseña. |
| `PUT`  | `/api/auth/perfil`   | Privado (JWT) | Actualiza datos de perfil (nombre, correo, fecha de nacimiento, peso, meta). |
| `PUT`  | `/api/auth/password` | Privado (JWT) | Actualiza la contraseña tras validar la contraseña actual.                   |

### Rutinas (`/api/rutinas`)

| Método   | Endpoint           | Acceso        | Descripción                                                       |
| -------- | ------------------ | ------------- | ----------------------------------------------------------------- |
| `GET`    | `/api/rutinas`     | Privado (JWT) | Lista todas las rutinas creadas por el usuario autenticado.       |
| `POST`   | `/api/rutinas`     | Privado (JWT) | Crea una nueva rutina vinculada al usuario (`userId`).            |
| `GET`    | `/api/rutinas/:id` | Privado (JWT) | Obtiene el detalle de una rutina previa validación de `ObjectId`. |
| `PUT`    | `/api/rutinas/:id` | Privado (JWT) | Actualiza el nombre, descripción o listado de ejercicios.         |
| `DELETE` | `/api/rutinas/:id` | Privado (JWT) | Elimina permanentemente una rutina del usuario.                   |

### Sesiones y Progreso (`/api/sesiones`)

| Método   | Endpoint            | Acceso        | Descripción                                                             |
| -------- | ------------------- | ------------- | ----------------------------------------------------------------------- |
| `GET`    | `/api/sesiones`     | Privado (JWT) | Obtiene el historial de entrenamientos ordenados por fecha descendente. |
| `POST`   | `/api/sesiones`     | Privado (JWT) | Registra una nueva sesión completada (rutina, peso corporal y notas).   |
| `GET`    | `/api/sesiones/:id` | Privado (JWT) | Consulta una sesión individual por su identificador.                    |
| `DELETE` | `/api/sesiones/:id` | Privado (JWT) | Elimina un registro de sesión del historial del usuario.                |

### Lecturas y Libros (`/api/libros`)

| Método   | Endpoint          | Acceso        | Descripción                                                                     |
| -------- | ----------------- | ------------- | ------------------------------------------------------------------------------- |
| `GET`    | `/api/libros`     | Privado (JWT) | Retorna los libros y lecturas en seguimiento del usuario.                       |
| `POST`   | `/api/libros`     | Privado (JWT) | Registra un nuevo libro en el catálogo personal.                                |
| `GET`    | `/api/libros/:id` | Privado (JWT) | Retorna el detalle de una lectura específica.                                   |
| `PUT`    | `/api/libros/:id` | Privado (JWT) | Modifica metadatos o actualiza el estado (`pendiente`, `leyendo`, `terminado`). |
| `DELETE` | `/api/libros/:id` | Privado (JWT) | Elimina un libro de la lista de lecturas del usuario.                           |

---

## Directrices para Despliegue en Producción

### a. Base de Datos en MongoDB Atlas

1. Crea un clúster gratuito (M0) en MongoDB Atlas en la región más cercana a tu servicio de Render.
2. Crea un usuario de base de datos con permisos de lectura y escritura sobre la base `smb_db` (sin rol de administrador global).
3. Configura el acceso de red (_Network Access_) restringido a las IPs de salida (_Outbound_) de tu servicio en Render (disponibles en Render > servicio > _Connect_ > _Outbound_). Como alternativa más simple y menos estricta, puede usarse `0.0.0.0/0`.

### b. Backend en Render (Web Service gratuito)

1. Crea un **Web Service** conectado al repositorio:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
   - **Región:** cercana al clúster de MongoDB Atlas.
2. Configura las variables de entorno en Render (no definas `PORT`, ya que Render lo asigna automáticamente):
   - `NODE_ENV`: `production`
   - `MONGO_URI`: `mongodb+srv://<usuario>:<password>@<cluster>/smb_db?retryWrites=true&w=majority`
   - `JWT_SECRET`: clave aleatoria larga (distinta a la de desarrollo, recomendada ≥ 32 caracteres). Puedes generarla con:
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
   - `CLIENT_URL`: URL pública del frontend sin barra final ni ruta (ej. `https://tu-frontend.onrender.com`; admite varias separadas por coma).

### c. Frontend en Render (Static Site)

1. Antes de compilar para producción, actualiza `apiUrl` en `frontend/src/environments/environment.ts` con la URL pública del backend terminada en `/api`:
   ```typescript
   export const environment = {
     production: true,
     apiUrl: "https://tu-backend-api.onrender.com/api",
   };
   ```
2. Crea un **Static Site** en Render conectado al repositorio:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist/frontend/browser`
   - Sin variables de entorno requeridas.

### d. Regla de reescritura SPA en Render

En la pestaña **Redirects/Rewrites** del Static Site en Render, agrega una regla para que recargar rutas como `/app` o `/auth` no devuelva `404`:

- **Source:** `/*`
- **Destination:** `/index.html`
- **Action:** `Rewrite`

### e. Orden recomendado de despliegue

1. Despliega primero el backend para obtener su URL pública.
2. Actualiza `apiUrl` en `frontend/src/environments/environment.ts` y despliega el frontend.
3. Actualiza la variable `CLIENT_URL` del backend en Render con la URL pública del frontend.

### f. Limitaciones del plan gratuito

- El Web Service gratuito de Render se duerme tras 15 minutos sin tráfico; las horas gratuitas de Render se comparten entre servicios.
- El nivel gratuito de MongoDB Atlas cuenta con 512 MB de almacenamiento y no incluye copias de seguridad automáticas.

---

## Seguridad y Resiliencia Implementada

1. **Cifrado de Credenciales:** Hashing unidireccional de contraseñas con `bcryptjs` (10 rondas) en el hook `pre('save')` de `User`.
2. **Autenticación JWT estricta:** Firma con vigencia de 7 días (`HS256`), verificación con algoritmo fijado (`algorithms: ['HS256']`) y cabecera `Authorization: Bearer <token>` con espacio obligatorio.
3. **Mitigación de Ataques con Helmet:** Cabeceras HTTP defensivas mediante `helmet({ crossOriginResourcePolicy: false })`.
4. **Limitador de Tasa (Rate Limiting) y Proxy:** `app.set('trust proxy', 1)` para operar detrás de reverse proxy; `loginLimiter` (15 intentos fallidos por IP cada 15 minutos, `skipSuccessfulRequests: true`), `registroLimiter` (15 solicitudes por IP cada 15 minutos) y `generalLimiter` (500 solicitudes por IP cada 15 minutos en `/api`).
5. **Validación de Entradas y Sanitización NoSQL:** `mongoSanitize` elimina claves con `$` o `.` en `body`, `params` y `query` (compatible con `req.query` de Express 5). `validator.js` valida cuerpo objeto, `ObjectId`, longitudes máximas, tipos estrictos, `peso` (`0–700`), `series` (`1–100`), `repeticiones` (`1–1000`), máx. 50 ejercicios por rutina, contraseñas de hasta 72 bytes UTF-8 en registro/cambio (256 en login) y `fechaNacimiento` válida (≥ 1900 y no futura).
6. **CORS por Entorno y Manejo de Errores:** Orígenes `localhost` y `127.0.0.1` permitidos solo fuera de `production`; en producción solo se permiten los orígenes definidos en `CLIENT_URL` (normalizando barras finales). Ocultamiento de errores internos en producción, mapeo de JSON inválido/duplicados (`400`) y apagado ordenado ante `SIGTERM`, `unhandledRejection` y `uncaughtException`.
7. **Aislamiento Multitenant:** Todas las consultas privadas filtran o validan pertenencia por `userId` contra `req.usuario._id`.

---

## Notas de Uso

- **Registro abierto:** cualquier persona puede crear una cuenta desde `/auth`.
- **Colección inicial de lecturas:** al iniciar sesión por primera vez en el panel (`cargarDatos` en el dashboard), si la cuenta no tiene libros en la base de datos ni la marca local `smb_seed_libros_<userId>`, el frontend siembra automáticamente una colección inicial de 5 libros recomendados (`sembrarLibrosIniciales`).
