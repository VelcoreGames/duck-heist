# Duck Heist · Velcore Games

Source deployment repository for DUCK HEIST: El Banco del Pan.

Este repositorio publica **todo velcoregames.com**: la página de Velcore Games y el juego. Hostinger lo compila (`npm run build`) y lo publica automáticamente cada vez que se sube un cambio a `main`.

## Qué hay en cada dirección

| Dirección | Qué es | Dónde se edita |
|---|---|---|
| `velcoregames.com/` | Página de Velcore Games (estudio, juegos, contacto) | `sitio/` |
| `velcoregames.com/duck-heist` | El juego Duck Heist | `src/` |
| `velcoregames.com/duck-heist-movil` | Duck Heist Móvil, el mismo juego con controles táctiles | `src/RouteApp.tsx` |
| `velcoregames.com/eca` | Página de ECA (próximamente) | `sitio/eca/index.html` |
| Direcciones que no existen | Página 404 del pollito perdido | `sitio/404.html` |
| `velcoregames.com/me-debes-una` | El juego de cartas Me Debes Una (web y APK para Android) | `juegos/me-debes-una/` |

`scripts/build-routes.mjs` arma el resultado: primero genera las rutas del juego y después copia todo `sitio/` a la raíz, de modo que la portada `/` es la página de Velcore Games.

## Página de Velcore Games (`sitio/`)

```
sitio/
  index.html      Página completa: HTML, CSS y JavaScript en un solo archivo
  eca/index.html  Página de ECA
  404.html        Página para direcciones que no existen (la activa ErrorDocument en public/.htaccess)
  media/          Logos, cartas, video de partida, favicon e imagen para redes
  media/pixel/    Arte real del juego (pollito, enemigos, jefes, armas y pisos). Lo genera tools/sitio_sprites.py
  media/fuentes/  Sora, Roboto y Lilita One (alojadas aquí, sin Google Fonts)
  robots.txt      Indicaciones para buscadores
  sitemap.xml     Mapa del sitio para Google
```

Es HTML estático: no pasa por Vite ni por Tailwind (`src/index.css` excluye `sitio/` y `dist/` con `@source not`). Cambiar la página no cambia el juego.

Secciones, en orden: portada con mini atraco jugable (`#atraco`), Duck Heist (video, edificio de seis pisos que avanza con el scroll, armas, controles y versión móvil), Me Debes Una (sacar cartas), ECA, estudio, contacto y pie.

Reglas para editarla (personas e IAs):

1. **Edita `sitio/index.html` en su lugar.** No lo conviertas a React ni lo mezcles con `src/`.
2. **Bilingüe ES/EN.** Cada texto visible va en pares: `<span lang="es">Texto</span><span lang="en">Text</span>`. Si agregas texto, agrega las dos versiones. Los nombres de armas están en `ARMAS`, dentro del script.
3. **Modo oscuro y claro.** Usa las variables de `:root` (oscuro) y `:root[data-mode="light"]` (claro).
4. **Cada juego tiene su mundo de color:** ciruela y dorado pan en Duck Heist, los colores de las cartas y Lilita One en Me Debes Una, negro en ECA, azul Velcore `#1e3dff` en el estudio. Títulos en Sora y texto en Roboto.
5. **Botones de jugar.** Los que llevan `data-game` toman la dirección de `GAME_URL` (en el script). Los de WhatsApp usan `data-wa` con los mensajes de `MSG`.
6. **Si cambia el arte del juego**, corre `npx vite --port 5199` y `python3 tools/sitio_sprites.py`, y copia `media/pixel/arte.json` a la constante `ARTE` del script. Las cartas se generan con `juegos/me-debes-una/herramientas/cartas-portada.mjs`.
7. **Animaciones:** todas pasan por `escena(...)`, que solo trabaja con lo que está en pantalla y respeta "reducir movimiento". No agregues otro `requestAnimationFrame` suelto.
8. Al reemplazar una imagen o un video, cámbiale el nombre (`-v2`, `-v3`): el CDN guarda los anteriores.
9. No inventes datos del juego (modos, enemigos, plataformas) que no existan en `src/`.
10. Velcore trabaja en línea y es global: no lo presentes como agencia de una ciudad.

## Rutas del juego

No cambies las direcciones `/duck-heist`, `/duck-heist-movil` ni `/eca`: las cuentas de los jugadores (Supabase) solo funcionan en `https://velcoregames.com` y el correo de verificación regresa a `https://velcoregames.com/duck-heist`.

## Publicación

- Hostinger despliega `main` automáticamente (Node.js 22, `npm run build`, salida `dist/`).
- El juego se publica en archivos separados con huella (`/assets/index-XXXX.js`, `.css`, fuentes `woff2`). El CDN de Hostinger y el navegador los guardan; el HTML de cada ruta pesa pocos KB. No vuelvas a meter todo en un solo HTML en la web: el CDN no guarda HTML y tardaba más de 20 s en bajar.
- La portada precarga el JS y el CSS del juego en segundo plano (`build-routes.mjs`), así "Jugar" abre casi al instante.
- `public/.htaccess` pone caché de un año a los archivos con huella y `no-cache` al HTML.
- Versión de un solo archivo (offline): `VG_SINGLEFILE=1 npm run build`.
- La acción de GitHub (`.github/workflows/build.yml`) también compila y guarda `dist/` en el repositorio.
- `dist/` es generado: no lo edites a mano.
