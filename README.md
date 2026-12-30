# Guía de restaurantes argentinos en Madrid

Sitio público con buscador, ficha de cada restaurante y panel de administración.

- Guía: https://guia-production-b36e263e.up.railway.app/
- Panel: https://guia-production-b36e263e.up.railway.app/admin

## Qué archivo tocar

| Para cambiar…                                   | Editá                 |
|-------------------------------------------------|-----------------------|
| Colores, tipografías, fondo, tamaños, espaciado | `public/styles.css`   |
| Estructura de las páginas (buscador, ficha, panel) | `public/app.js`    |
| `<head>`, fuentes de Google, título de la pestaña | `public/index.html` |
| Servidor, contraseña, base de datos             | `server.ts` (no hace falta para el diseño) |

Los colores principales están al principio de `public/styles.css`, en `:root` (`--p` es el bordó, `--bg` el fondo, `--card` las tarjetas).

Los restaurantes, las fotos y los textos (frase de portada, línea del evento, pie) **no están en el código**: se cargan desde el panel y viven en la base de datos de Railway. Cambiar el diseño no los borra.

## Cómo se publica

Cada cambio que llega a la rama `main` se publica solo en Railway en uno o dos minutos. Si algo se rompe, en Railway se puede volver al deploy anterior (Deployments › Rollback).

Recomendación: hacé los cambios en una rama, probalos y después pasalos a `main`.

## Probarlo en tu compu

Necesitás [Bun](https://bun.sh).

```bash
DATA_DIR=./data ADMIN_PASSWORD=prueba bun server.ts
```

Abrí http://localhost:3000. Arranca con 12 restaurantes de ejemplo (de `seed.json`) en una base local en `./data`, que no se sube al repo. Para entrar al panel local usá la contraseña `prueba`.

## Variables en Railway

- `ADMIN_PASSWORD`: contraseña del panel. Se cambia en Railway › servicio guia › Variables.
- `SESSION_SECRET`: clave interna de las sesiones. No hace falta tocarla.
- `DATA_DIR`: carpeta del volumen con la base de datos (`/data`). No la cambies o la guía arranca vacía.
