# SMB — Salud Mental y Bienestar

Plataforma web para la gestión integral del bienestar personal que centraliza el registro de entrenamiento físico (rutinas, ejercicios y seguimiento de sesiones) y el desarrollo de hábitos cognitivos (control y seguimiento de lecturas formativas).

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat-square&logo=angular&logoColor=white)

---

## Estructura del Proyecto

El proyecto está estructurado bajo una arquitectura limpia y desacoplada Stack MEAN (MongoDB, Express, Angular, Node.js):

```
SMB_web/
├── backend/                  # Servidor de API RESTful con Node.js, Express y MongoDB (Mongoose)
│   ├── src/
│   │   ├── config/           # Conexión persistente a MongoDB con Mongoose (db.js)
│   │   ├── controllers/      # Controladores de lógica de negocio (Auth, Rutinas, Sesiones, Libros)
│   │   ├── middleware/       # Autenticación JWT y control de acceso (authMiddleware.js)
│   │   ├── models/           # Esquemas de Mongoose con validación tipada y reglas de integridad
│   │   ├── routes/           # Mapeo modular de rutas API protegidas
│   │   └── server.js         # Servidor Express, seguridad Helmet, Rate Limiter y CORS dinámExplícame de forma clara, ordenada y práctica cómo funciona toda la estructura actual del proyecto SMB (`SMB_web`) tanto en el backend como en el frontend. Quiero contextualizarme bien para saber dónde queda cada cosa, qué responsabilidad cumple cada carpeta/archivo principal y cómo se conectan entre sí. No modifiques ningún archivo ni ejecutes comandos de Git (`git add`, `git commit`, `git push`).

Incluye en tu explicación:
1. Visión general de la arquitectura (cómo se comunican el frontend en Angular, el backend en Node/Express y la base de datos en MongoDB).
2. Estructura del Backend (`backend/src/...`):
   - Dónde queda el arranque del servidor, validación de variables de entorno y manejo centralizado de errores (`server.js`).
   - Dónde quedan las rutas, middlewares (seguridad, sanitización NoSQL, validación de datos, autenticación) y controladores (`authController.js`, rutinas, sesiones, libros).
   - Dónde quedan los modelos de datos (`User.js` / `Usuario.js`, `Rutina.js`, `Sesion.js`, `Libro.js`) y qué función cumple cada uno.
3. Estructura del Frontend (`frontend/src/...`):
   - Dónde quedan la configuración global, estilos oscuros y servicios (`theme.service.ts`, `auth.service.ts`, modelos, etc.).
   - Dónde quedan las vistas/componentes principales (`landing`, `auth`, `dashboard`) y qué hace cada uno (incluido el manejo de `objetivoPersonal`, skeletons y modales).
4. Mapa rápido de "si quiero cambiar X, ¿dónde está?":
   - Dónde cambiar validaciones o reglas de negocio en backend.
   - Dónde cambiar textos, estilos oscuros, chips de `objetivoPersonal`, formularios o tarjetas en frontend.
│   ├── .env.example          # Plantilla de variables de entorno para desarrollo y producción
│   └── package.json          # Dependencias y scripts de ejecución del backend
│
├── frontend/                 # Cliente SPA desarrollado en Angular (Standalone Components)
│   ├── public/               # Recursos estáticos optimizados (logos SVG, texturas e imágenes)
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/         # Guards de sesión, interceptores HTTP, modelos y servicios
│   │   │   └── features/     # Módulos de vistas cargados vía Lazy Loading (Landing, Auth, Dashboard)
│   │   ├── environments/     # Configuración de entornos de API (desarrollo y producción)
│   │   ├── index.html        # Plantilla base HTML del cliente SPA
│   │   ├── main.ts           # Inicialización standalone de la aplicación
│   │   └── styles.css        # Sistema de diseño con variables CSS para temas oscuro y claro
│   ├── angular.json          # Configuración del espacio de trabajo y presupuestos de compilación
│   ├── package.json          # Dependencias y scripts del cliente Angular
│   └── vercel.json           # Reglas de reescritura para enrutamiento SPA en Vercel
│
├── .gitignore                # Reglas de exclusión de control de versiones
└── README.md                 # Documentación técnica general del proyecto
```

* **`backend/`**: Expone una API RESTful con seguridad en cabeceras HTTP (`helmet`), limitación de tasa de solicitudes (`express-rate-limit`), validación de formatos de identidad (`ObjectId`, email regex), autenticación por JSON Web Tokens y aislamiento multitenant en MongoDB (`userId`).
* **`frontend/`**: Cliente SPA moderno construido sobre Angular con componentes Standalone, gestión reactiva de estado mediante Signals, inyección automática de tokens vía `authInterceptor`, protección de navegación con `authGuard` (verificación de expiración JWT), rutas con carga perezosa (*Lazy Loading*) y soporte para despliegue en Vercel.

---

## Requisitos Previos

* **Node.js**: Versión 18.x o superior (recomendado Node.js 20.x o 22.x LTS).
* **npm**: Versión 9.x o superior.
* **MongoDB**: Instancia local del servidor de base de datos en el puerto `27017` o clúster en MongoDB Atlas.
* **Angular CLI**: Versión 18.x o superior instalada de forma global (`npm install -g @angular/cli`).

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

Base URL en desarrollo: `http://localhost:3000/api`

### Autenticación (`/api/auth`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/registro` | Público | Registra un nuevo usuario con hashing de contraseña (bcryptjs, 10 rondas). |
| `POST` | `/api/auth/login` | Público | Valida credenciales y emite token Bearer JWT con vigencia de 7 días. |
| `GET` | `/api/auth/me` | Privado (JWT) | Retorna los datos del usuario autenticado sin incluir el hash de contraseña. |

### Rutinas (`/api/rutinas`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/rutinas` | Privado (JWT) | Lista todas las rutinas creadas por el usuario autenticado. |
| `POST` | `/api/rutinas` | Privado (JWT) | Crea una nueva rutina vinculada al usuario (`userId`). |
| `GET` | `/api/rutinas/:id` | Privado (JWT) | Obtiene el detalle de una rutina previa validación de `ObjectId`. |
| `PUT` | `/api/rutinas/:id` | Privado (JWT) | Actualiza el nombre, descripción o listado de ejercicios. |
| `DELETE` | `/api/rutinas/:id` | Privado (JWT) | Elimina permanentemente una rutina del usuario. |

### Sesiones y Progreso (`/api/sesiones`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/sesiones` | Privado (JWT) | Obtiene el historial de entrenamientos ordenados por fecha descendente. |
| `POST` | `/api/sesiones` | Privado (JWT) | Registra una nueva sesión completada (rutina, peso corporal y notas). |
| `GET` | `/api/sesiones/:id` | Privado (JWT) | Consulta una sesión individual por su identificador. |
| `DELETE` | `/api/sesiones/:id` | Privado (JWT) | Elimina un registro de sesión del historial del usuario. |

### Lecturas y Libros (`/api/libros`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/libros` | Privado (JWT) | Retorna los libros y lecturas en seguimiento del usuario. |
| `POST` | `/api/libros` | Privado (JWT) | Registra un nuevo libro en el catálogo personal. |
| `GET` | `/api/libros/:id` | Privado (JWT) | Retorna el detalle de una lectura específica. |
| `PUT` | `/api/libros/:id` | Privado (JWT) | Modifica metadatos o actualiza el estado (`pendiente`, `leyendo`, `terminado`). |
| `DELETE` | `/api/libros/:id` | Privado (JWT) | Elimina un libro de la lista de lecturas del usuario. |

---

## Directrices para Despliegue en Producción

### Despliegue del Backend (Render / Railway)

1. **Creación del Servicio Web:** Conectar el repositorio de GitHub y seleccionar la carpeta raíz como `backend` (o configurar `Root Directory: backend`).
2. **Comando de Compilación (*Build Command*):**
   ```bash
   npm install
   ```
3. **Comando de Arranque (*Start Command*):**
   ```bash
   npm start
   ```
4. **Variables de Entorno en el Proveedor Cloud:**
   * `NODE_ENV`: `production`
   * `PORT`: `10000` (o el puerto asignado automáticamente por Render/Railway).
   * `MONGO_URI`: Cadena de conexión provista por MongoDB Atlas (ej. `mongodb+srv://<usuario>:<password>@cluster0.mongodb.net/smb_db?retryWrites=true&w=majority`).
   * `JWT_SECRET`: Cadena alfanumérica segura para la firma criptográfica de tokens.
   * `CLIENT_URL`: URL del frontend en producción (ej. `https://tu-proyecto.vercel.app`), o varias separadas por coma.

### Despliegue del Frontend (Vercel)

1. **Importación del Proyecto:** Vincular el repositorio en Vercel.
2. **Configuración del Proyecto (*Project Settings*):**
   * **Root Directory:** Seleccionar `frontend`.
   * **Framework Preset:** `Angular`.
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist/frontend/browser`
3. **Configuración de la URL de API de Producción:**
   * En el archivo `frontend/src/environments/environment.ts`, actualiza `apiUrl` con la URL pública generada por tu backend:
     ```typescript
     export const environment = {
       production: true,
       apiUrl: 'https://tu-backend-api.onrender.com/api'
     };
     ```
4. **Enrutamiento SPA:** El repositorio incluye `frontend/vercel.json` con la directiva de reescritura hacia `/index.html`, evitando errores 404 al recargar rutas profundas (`/app`, `/auth`).

---

## Seguridad y Resiliencia Implementada

1. **Cifrado de Credenciales:** Hashing unidireccional de contraseñas con `bcryptjs` en el hook `pre('save')` del esquema de usuario.
2. **Mitigación de Ataques con Helmet:** Configuración de cabeceras de respuesta HTTP defensivas (`nosniff`, `X-Frame-Options`, supresión de `X-Powered-By`).
3. **Limitador de Tasa (Rate Limiting):** Límite estricto de 30 solicitudes por IP cada 15 minutos en `/api/auth`, protegiendo el sistema de ataques de fuerza bruta.
4. **Aislamiento Multitenant:** Todas las consultas en colecciones privadas incluyen el filtro obligatorio `{ userId: req.usuario._id }` obtenido tras la verificación del token JWT.
5. **Validación Preventiva de Parámetros:** Chequeo de integridad en identificadores MongoDB mediante `mongoose.Types.ObjectId.isValid()`, previniendo errores 500 no controlados.
6. **Optimización de Recursos Estáticos:** Imágenes de portada optimizadas mediante remuestreo bicúbico, reduciendo la transferencia de red en un 97.4% (de 5.65 MB a 149 KB) con tiempos de compilación menores a 5 segundos.
