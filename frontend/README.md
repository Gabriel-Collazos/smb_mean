# Estructura del frontend

## Organización general
- `index.html`: pantalla de acceso inicial.
- `pages/`: vistas internas del sistema.
  - `pages/fisico/`: módulos y contenido físico.
  - `pages/mental/`: módulos y contenido mental.
- `assets/css/`: estilos compartidos y por vista.
- `assets/js/`: lógica compartida y scripts específicos.
- `assets/img/`: imágenes y recursos visuales.

## Convención recomendada
- Mantener los estilos globales en `assets/css/global.css`.
- Mantener scripts compartidos en `assets/js/global.js`.
- Cada vista debe usar solo su CSS específico y, si aplica, el CSS global.
- Añadir comentarios claros en bloques grandes para facilitar el mantenimiento.

## Nota para principiantes
Si vas a trabajar en una nueva pantalla:
1. Revisa primero el archivo HTML.
2. Luego revisa el CSS de esa vista.
3. Después revisa el JS asociado.
4. Evita duplicar estilos si ya existen en `global.css`.
