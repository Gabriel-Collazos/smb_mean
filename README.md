# SMB — Monorepo

Proyecto **SMB** (Salud Mental y Bienestar) organizado como monorepo.

## Estructura

```
SMB_web/
├── frontend/                 # Cliente web (HTML, CSS, JS)
│   ├── index.html            # Login
│   ├── pages/                # Vistas de la aplicación
│   │   ├── reg.html
│   │   ├── rcompletado.html
│   │   ├── rerror.html
│   │   ├── dashboard.html
│   │   ├── perfil.html
│   │   ├── fisico/           # Módulo físico
│   │   └── mental/           # Módulo mental
│   ├── assets/
│   │   ├── css/
│   │   ├── js/
│   │   └── img/
│   └── components/           # Nav, footer (reutilizables)
│
├── backend/                  # API REST (Node.js)
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middlewares/
│   └── app.js
│
├── database/
│   └── schema.sql            # Esquema MySQL + datos de ejemplo
│
└── docs/                     # Evidencias, diagramas de navegación
```

## Cómo ejecutar el frontend

Abre `frontend/index.html` en el navegador, o usa un servidor local desde la carpeta `frontend`:

```bash
cd frontend
npx serve .
```

## Base de datos

Importa el esquema en MySQL:

```bash
mysql -u root -p < database/schema.sql
```

## Backend (próximamente)

```bash
cd backend
npm init -y
npm install express
node app.js
```
