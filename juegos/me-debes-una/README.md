# Me Debes Una

Juego de cartas para el celular: pides favores, planes y retos en la vida real, en pareja o con amigos (de 2 a 10). Se entra con el código de la sala y un nombre, sin correo.

| Modo | Cómo va |
| --- | --- |
| Clásico | Una noche, una semana o un mes. |
| Turbo | Cartas rápidas, una nueva cada 5 minutos. Se acaba cuando alguien llega a 20 puntos, o a las 4 horas. |
| Pregunta o reto | Por turnos: la carta le sale a todos. Contestar da 1 punto y cumplir un reto da 2. |
| Infinito | Sin final: una carta al día, hasta que alguien termina la partida. |
| Calientes | Solo pareja, y solo si los dos aceptan. Decir que no nunca quita puntos. |

- `src/`: las pantallas. `src/cartas.json` es el catálogo de cartas (`mazo` dice si sale en todos lados, `normal`; también en Turbo, `rapida`; o solo en Pregunta o reto, `turno`) y `src/textos.ts` tiene todos los textos.
- `../../supabase/migrations/20261226_me_debes_una.sql` (y las `*_me_debes_una_*.sql` que siguen, en orden): las reglas. El celular solo pregunta y muestra; quién tiene qué carta, los tiempos y los puntos los decide la base de datos.
- Se compila junto con el sitio (`npm run build`) y queda en `dist/me-debes-una/`.

## Cambiar una carta

1. Edita `src/cartas.json`.
2. `node juegos/me-debes-una/herramientas/cartas-a-sql.mjs` copia el catálogo a la migración.
3. Vuelve a correr en Supabase `20261228_me_debes_una_modos.sql`, que es la que trae el catálogo: se puede repetir sin borrar partidas. Solo esa: las anteriores regresarían reglas viejas.

Las cartas 1 a 150 conservan su número: son las únicas que reciben las salas creadas antes de los modos.

## Supabase

Necesita la migración aplicada y "Allow anonymous sign-ins" activado (Authentication → Sign In / Providers).

## Pruebas

Necesitan PostgreSQL instalado y usan una base temporal; nunca tocan la real.

```bash
cd juegos/me-debes-una/pruebas && npm install
npm test          # reglas
npm run partida   # partidas completas con celulares simulados (necesita Playwright)
```

## La app de Android

`android/` es una app pequeña que abre `velcoregames.com/me-debes-una` a pantalla completa (Trusted Web Activity). El juego vive en el sitio, así que casi ningún cambio necesita un APK nuevo.

**Cambios del juego:** se publican como siempre. La compilación escribe `version.json` y quien tenga el juego abierto ve "Hay una versión nueva" con el botón Actualizar.

**Cambios de la app misma** (icono, nombre, permisos):

1. En `app.json`, sube `codigo` en uno y cambia `nombre` y `archivo`.
2. Con el SDK de Android y Gradle 8.14, desde `android/`:

   ```bash
   MDU_LLAVE=/ruta/fuera/del/repo/llave.properties gradle :app:testReleaseUnitTest :app:publicar
   ```

3. Sube el APK que quedó en `publico/descargas/`. Quien tenga la app anterior verá "Actualiza la app".

La llave (`me-debes-una.jks` y `llave.properties`) **nunca va en este repositorio**, que es público. Sin ella, quienes ya instalaron la app no pueden actualizarla. Su huella está en `public/.well-known/assetlinks.json`: si no coincide con la del APK, la app se abre con la barra del navegador.

`herramientas/iconos.mjs` saca los iconos del sitio y de la app a partir de `publico/icono-v2.svg`, y `herramientas/imagen-enlace.mjs` la imagen que sale al compartir el enlace.
