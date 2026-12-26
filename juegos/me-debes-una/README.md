# Me Debes Una

Juego de cartas para el celular: pides favores, planes y retos en la vida real, en pareja o con amigos (de 2 a 10). Se entra con el código de la sala y un nombre, sin correo.

- `src/`: las pantallas. `src/cartas.json` es el catálogo de 150 cartas y `src/textos.ts` tiene todos los textos.
- `../../supabase/migrations/20261226_me_debes_una.sql`: las reglas. El celular solo pregunta y muestra; quién tiene qué carta, los tiempos y los puntos los decide la base de datos.
- Se compila junto con el sitio (`npm run build`) y queda en `dist/me-debes-una/`.

## Cambiar una carta

1. Edita `src/cartas.json`.
2. `node juegos/me-debes-una/herramientas/cartas-a-sql.mjs` copia el catálogo a la migración.
3. Vuelve a correr la migración completa en Supabase: se puede repetir sin borrar partidas.

## Supabase

Necesita la migración aplicada y "Allow anonymous sign-ins" activado (Authentication → Sign In / Providers).

## Pruebas

Necesitan PostgreSQL instalado y usan una base temporal; nunca tocan la real.

```bash
cd juegos/me-debes-una/pruebas && npm install
npm test          # reglas
npm run partida   # partidas completas con celulares simulados (necesita Playwright)
```
