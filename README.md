# Velcore Games

La página de [velcoregames.com](https://velcoregames.com) y sus juegos, cada uno en su carpeta. Lo que se sube a `main` se compila (`npm run build`) y se publica solo.

## Los juegos

| Juego | Qué es | Se juega en | Carpeta |
|---|---|---|---|
| **Duck Heist** | Atraco al Banco del Pan, solo o con amigos. En PC, y en celular como Duck Heist Móvil | [/duck-heist](https://velcoregames.com/duck-heist) y [/duck-heist-movil](https://velcoregames.com/duck-heist-movil) | [`juegos/duck-heist/`](juegos/duck-heist) |
| **Zafo** | Juegos de cartas para tu pareja o tus amigos, cada quien en su celular. Antes se llamaba Me Debes Una, y `/me-debes-una` lo sigue abriendo | [/zafo](https://velcoregames.com/zafo/) | [`juegos/zafo/`](juegos/zafo) |
| **Forjalma** | Aventura de rol en la que las armas están vivas, en PC y celular | [/forjalma](https://velcoregames.com/forjalma/) | [`juegos/forjalma/`](juegos/forjalma) |
| **RETUMBO** | Supervivencia en primera persona | [retumbo.velcoregames.com](https://retumbo.velcoregames.com). `/retumbo` lleva ahí | Repositorio `VelcoreGames/retumbo` |

## Cómo está acomodado

```
juegos/       Un juego por carpeta, con su código, sus pruebas y su README
sitio/        La página de Velcore Games: portada, estudio, contacto y la 404
public/       Lo que comparten todos: caché y redirecciones (.htaccess), conexión a la nube y permiso de las apps
supabase/     Cuentas y base de datos de los juegos
scripts/      Arma las direcciones después de compilar
tools/        Pruebas, dibujos e imágenes para compartir de la página
docs/         Planes de la página. Los de cada juego están en su carpeta
dist/         Lo compilado. Se genera solo: no lo edites a mano
```

`scripts/build-routes.mjs` genera las direcciones de Duck Heist y después copia todo `sitio/` encima, de modo que la portada `/` es la página de Velcore Games. Zafo y Forjalma se compilan aparte y quedan en `dist/zafo/` y `dist/forjalma/`.

**Para agregar un juego:** crea `juegos/<nombre>/`, haz que su compilación salga en `dist/<nombre>/`, agrégala a `build` en `package.json` y pon su fila en esta tabla y su dirección en `sitio/sitemap.xml`.

**No cambies las direcciones publicadas.** Las partidas guardadas, las cuentas, las apps de Android y los enlaces ya compartidos dependen de ellas.

## Página de Velcore Games (`sitio/`)

```
sitio/
  index.html      Página completa: HTML, CSS y JavaScript en un solo archivo
  404.html        Página para direcciones que no existen (la activa ErrorDocument en public/.htaccess)
  media/          Logos, cartas, video de partida, favicon e imágenes para compartir
  media/pixel/    Arte real del juego (pollito, guardias, jefes, armas, ropa y pisos). Lo genera tools/sitio_sprites.cjs
  media/fuentes/  Sora, Roboto, Jersey 15 y Lilita One (alojadas aquí, sin Google Fonts)
  robots.txt      Indicaciones para buscadores
  sitemap.xml     Mapa del sitio para Google
```

Es HTML estático: no pasa por Vite ni por Tailwind. Cambiar la página no cambia el juego.

Secciones, en orden: portada con mini atraco jugable (`#atraco`), Duck Heist contado como un atraco (el plan con video, seis pisos que el pollito baja con el scroll, la fuga, los carteles de `#se-busca`, el tren en `#tren`, la banda en `#banda`, las trece armas en `#armas`, las sirenas, los planos de las salas, los aspectos y `#controles`), Zafo (sacar cartas), RETUMBO (`#retumbo`: la noche que se escucha y el video), Forjalma (`#forjalma`: la fragua donde se prueban las 120 armas y el video), estudio, contacto y pie.

Reglas para editarla (personas e IAs):

1. **Edita `sitio/index.html` en su lugar.** No lo conviertas a React ni lo mezcles con `juegos/duck-heist/src/`.
2. **Bilingüe ES/EN.** Cada texto visible va en pares: `<span lang="es">Texto</span><span lang="en">Text</span>`. Si agregas texto, agrega las dos versiones. Los textos que salen del juego (el tren, la banda, armas, sirenas, aspectos) vienen de `ARTE`; su inglés se escribe a mano en `EN`, dentro del script, y la comprobación avisa si falta alguno.
3. **Modo oscuro y claro.** Usa las variables de `:root` (oscuro) y `:root[data-mode="light"]` (claro).
4. **Cada juego tiene su mundo de color:** el del juego en Duck Heist (tinta, papel, oro y rojo, con Jersey 15 y sin esquinas redondas), los colores de las cartas y Lilita One en Zafo, noche, obsidiana y ámbar en RETUMBO, cielo en brasas y ventanas de noche con filo de oro en Forjalma, azul Velcore `#1e3dff` en el estudio. Títulos en Sora y texto en Roboto.
5. **Botones de jugar.** Los que llevan `data-game` toman la dirección de `GAME_URL` (en el script). Los de WhatsApp usan `data-wa` con los mensajes de `MSG`.
6. **Si cambia el juego** (dibujos, el tren, la banda, armas, salas, sirenas o aspectos), corre `npm run dev -- --port 5199` y, en otra terminal, `NODE_PATH=$(npm root -g) node tools/sitio_sprites.cjs`: escribe `media/pixel/` y la constante `ARTE` de la página. No edites a mano lo que genera. Las cartas se generan con `juegos/zafo/herramientas/cartas-portada.mjs`. Las armas de Forjalma y la constante `FORJA`, con `juegos/forjalma/herramientas/portada.js`; su video, con `partida-portada.js` de la misma carpeta.
7. **Animaciones:** todas pasan por `escena(...)`, que solo trabaja con lo que está en pantalla y respeta "reducir movimiento". No agregues otro `requestAnimationFrame` suelto. Lo que no cambia en cada cuadro (fondos, luces, jefes) se pinta una vez y se guarda: así corre bien en un celular modesto.
8. Al reemplazar una imagen o un video, cámbiale el nombre (`-v2`, `-v3`): el CDN guarda los anteriores.
9. No inventes datos de los juegos (modos, enemigos, plataformas): los de Duck Heist están en `juegos/duck-heist/src/`, los de Forjalma en `juegos/forjalma/src/` y los de RETUMBO en su repositorio, de donde también salen sus fotos y su video (partidas reales).
10. Velcore trabaja en línea y es global: no lo presentes como agencia de una ciudad.
11. **Imágenes para compartir** (las que salen al mandar un enlace): `NODE_PATH=$(npm root -g) node tools/sitio_og.cjs` las hace con las escenas de la página. Si cambian, súbeles el número en ese archivo, en `sitio/index.html` y en `scripts/build-routes.mjs`, y conserva las anteriores: hay enlaces ya compartidos que las usan.

Comprobaciones (con `NODE_PATH=$(npm root -g)`), después de cualquier cambio en `sitio/`:

- `node tools/sitio_prueba.cjs datos`: que la página diga y dibuje lo mismo que el juego. Necesita `npm run dev -- --port 5199`.
- `node tools/sitio_prueba.cjs recorre [parte]`: la usa con ratón, dedos y teclado, en siete tamaños, dos idiomas y los dos modos, también con "reducir movimiento" y sin conexión. Las partes, que pueden correr a la vez, vienen al principio del archivo.
- `node tools/sitio_prueba.cjs mide`: cuadros por segundo de cada escena con el procesador cuatro veces más lento. Córrelo solo, sin nada más trabajando; ninguna debe bajar de 50.
- `npm run build && node tools/sitio_prueba.cjs rutas`: direcciones, botones, imágenes para compartir y que las secciones de Zafo, estudio y contacto sigan igual que en `main`.

## Publicación

- Hostinger despliega `main` automáticamente (Node.js 22, `npm run build`, salida `dist/`).
- Duck Heist se publica en archivos separados con huella (`/assets/index-XXXX.js`, `.css`, fuentes `woff2`). El CDN de Hostinger y el navegador los guardan; el HTML de cada ruta pesa pocos KB. No vuelvas a meter todo en un solo HTML en la web: el CDN no guarda HTML y tardaba más de 20 s en bajar.
- La portada precarga el JS y el CSS de Duck Heist en segundo plano (`build-routes.mjs`), así "Jugar" abre casi al instante.
- `public/.htaccess` pone caché de un año a los archivos con huella y `no-cache` al HTML.
- Duck Heist en un solo archivo (offline): `VG_SINGLEFILE=1 npm run build`.
- La acción de GitHub (`.github/workflows/build.yml`) también compila y guarda `dist/` en el repositorio.
- `dist/` es generado: no lo edites a mano.
