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

## Regla: todo cambio por Pull Request

La rama `main` está protegida: nadie (ni personas ni asistentes de IA) puede subir cambios directo a `main`.

1. Creá una rama nueva para cada cambio, por ejemplo `diseno-portada`.
2. Hacé los cambios ahí y abrí un Pull Request hacia `main`, con una descripción corta de qué cambia.
3. Revisión y Merge. Recién al hacer Merge el cambio se publica.

Así queda registrado qué se cambió, quién y cuándo, y se puede volver atrás.

## Cómo se publica

Cada Merge a `main` se publica solo en Railway en uno o dos minutos. Si algo se rompe, en Railway se puede volver al deploy anterior (Deployments › Rollback), o revertir el PR en GitHub.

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
