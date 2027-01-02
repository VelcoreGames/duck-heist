# Velcore Games

La página de [velcoregames.com](https://velcoregames.com) y sus juegos, cada uno en su carpeta. Lo que se sube a `main` se compila (`npm run build`) y se publica solo.

## Los juegos

| Juego | Qué es | Se juega en | Carpeta |
|---|---|---|---|
| **Duck Heist** | Atraco al Banco del Pan, solo o con amigos. En PC, y en celular como Duck Heist Móvil | [/duck-heist](https://velcoregames.com/duck-heist) y [/duck-heist-movil](https://velcoregames.com/duck-heist-movil) | [`juegos/duck-heist/`](juegos/duck-heist) |
| **Zafo** | Juegos de cartas para tu pareja o tus amigos, cada quien en su celular. Es solo para celular: en una computadora sale un QR. Antes se llamaba Me Debes Una, y `/me-debes-una` lo sigue abriendo | [/zafo](https://velcoregames.com/zafo/) | [`juegos/zafo/`](juegos/zafo) |
| **Forjalma** | Aventura de rol en la que las armas están vivas, en PC y celular | [/forjalma](https://velcoregames.com/forjalma/) | [`juegos/forjalma/`](juegos/forjalma) |
| **Chiripa** | 39 juegos para uno: tableros y cartas contra la IA, solitarios, acertijos y palabras, en tres niveles. En PC y celular | [/chiripa](https://velcoregames.com/chiripa/) | [`juegos/chiripa/`](juegos/chiripa) |
| **Migajas** | Supervivencia y construcción vista desde arriba, con un panadero traicionado. Para una a cuatro personas, en PC y celular | [/migajas](https://velcoregames.com/migajas/) | [`juegos/migajas/`](juegos/migajas) |
| **Trono Vacío** | Fantasía oscura en primera persona: caminas hacia el castillo, bloqueas a tiempo y armas tu equipo carta por carta. En PC y celular | [/trono-vacio](https://velcoregames.com/trono-vacio/) | [`juegos/trono-vacio/`](juegos/trono-vacio) |
| **RETUMBO** | Supervivencia en primera persona | [retumbo.velcoregames.com](https://retumbo.velcoregames.com). `/retumbo` lleva ahí | Repositorio `VelcoreGames/retumbo` |

## Versiones

Valen para **todos los juegos, los de hoy y los que vengan**, también los que viven en otro repositorio.

- **Tres números**, por ejemplo `0.4.3`. Un juego nuevo empieza en `0.1.0`. El último sube con arreglos y mejoras, el de en medio con un cambio grande, y el primero pasa a 1 cuando el juego se dé por terminado.
- **Cada cambio que se publica es una versión nueva.** No se espera a juntar varios.
- El mismo número en la PC, el celular, la app y la página, y todo se publica junto.
- El código interno de la app (`codigo` en `app.json`) siempre sube de uno en uno: de él depende el aviso de actualizar.

## Cómo está acomodado

```
juegos/       Un juego por carpeta, con su código, sus pruebas y su README
sitio/        La página de Velcore Games: inicio, catálogo, la página de cada juego y la 404
public/       Lo que comparten todos: caché y redirecciones (.htaccess), conexión a la nube y permiso de las apps
supabase/     Cuentas y base de datos de los juegos
scripts/      Arma la página y las direcciones después de compilar
tools/        Pruebas, dibujos e imágenes para compartir de la página
docs/         Planes de la página. Los de cada juego están en su carpeta
```

`scripts/build-routes.mjs` genera las direcciones de Duck Heist y llama a `scripts/sitio.mjs`, que arma la página de Velcore Games: el inicio `/`, el catálogo `/juegos/` y `/juegos/<juego>/`. Zafo, Forjalma, Chiripa, Migajas y Trono Vacío se compilan aparte y quedan en `dist/zafo/`, `dist/forjalma/`, `dist/chiripa/`, `dist/migajas/` y `dist/trono-vacio/`.

**Para agregar un juego:**

1. Crea `juegos/<nombre>/`, haz que su compilación salga en `dist/<nombre>/` y agrégala a `build` en `package.json` (si vive en otro repositorio, como RETUMBO, este paso no hace falta).
2. Agrega su ficha en `sitio/juegos.mjs` y sus imágenes en `sitio/media/`. Con eso ya sale en el inicio, en el catálogo con sus filtros, en las novedades, en el mapa del sitio y en los datos para Google, y tiene su propia página.
3. Pon su fila en esta tabla y su dirección en `TODAS`, en `tools/sitio_prueba.cjs`.

**No cambies las direcciones publicadas.** Las partidas guardadas, las cuentas, las apps de Android y los enlaces ya compartidos dependen de ellas.

## Página de Velcore Games (`sitio/`)

```
sitio/
  juegos.mjs      La ficha de cada juego: nombre, lema, colores, cartel, fotos, controles, novedades y preguntas
  modos-zafo.mjs  Los 44 juegos de Zafo, con su texto y su color
  piezas.mjs      Las piezas que se repiten: encabezado, cartel, fotos, controles, novedades, preguntas y pie
  paginas/        El cuerpo de cada página. juego.html es la que usa un juego que no tiene la suya
  estilo/         Los estilos, uno por tema: base, carteles, inicio, catálogo, juego y uno por juego
  codigo/         El JavaScript, igual de separado
  404.html        Página para direcciones que no existen (la activa ErrorDocument en public/.htaccess)
  media/          Logos, cartas, fotos, videos, favicon e imágenes para compartir
  media/pixel/    Arte real de Duck Heist (pollito, guardias, jefes, armas, ropa y pisos). Lo genera tools/sitio_sprites.cjs
  media/fuentes/  Sora, Roboto, Jersey 15 y Lilita One (alojadas aquí, sin Google Fonts)
  robots.txt      Indicaciones para buscadores
```

`scripts/sitio.mjs` junta esas partes en páginas de HTML estático: cada una lleva solo los estilos y el código que usa, comprimidos y con huella en el nombre. También escribe el mapa del sitio. No pasa por Vite ni por Tailwind, y cambiar la página no cambia los juegos. Para verla sin compilar todo: `node scripts/sitio.mjs <carpeta>`; con un número al final (`node scripts/sitio.mjs <carpeta> 40`) agrega juegos de mentira para ver cómo se acomoda cuando haya muchos.

**El inicio** enseña hasta ocho juegos en carteles grandes. Con más, deja arriba los que tienen `destacado` y pone una repisa por tipo con el enlace al catálogo. **El catálogo** tiene buscador (sin acentos y con las `palabras` de la ficha) y filtros con su cuenta; lo que escoges queda en la dirección. **La página de un juego** lleva video, fotos, cómo se maneja, el código para abrirlo en el celular, novedades, preguntas y otros juegos; las de hoy suman algo para probar ahí mismo: el mini atraco de Duck Heist, sacar cartas y escoger entre los 26 juegos en Zafo, escuchar, la canción, el día y la semilla en RETUMBO, la fragua, los elementos y las zonas en Forjalma, y probar suerte y escoger entre los 39 mosaicos en Chiripa (los pone `juegos/chiripa/herramientas/pagina.mjs`), y bloquear a tiempo en Trono Vacío.

Reglas para editarla (personas e IAs):

1. **Edita las partes en `sitio/`, nunca lo que sale en `dist/`.** No lo conviertas a React ni lo mezcles con `juegos/duck-heist/src/`. Los datos de un juego van en su ficha, no escritos en una página.
2. **Bilingüe ES/EN.** Cada texto visible va en pares: `[[Texto||Text]]` en las páginas y las piezas, `['Texto', 'Text']` en las fichas. Lo que no se ve usa `data-alt="es|en"` y `data-di="es|en"`. Los textos que salen del juego (el tren, la banda, armas, sirenas, aspectos) vienen de `ARTE`; su inglés se escribe a mano en `EN`, en `sitio/codigo/`, y la comprobación avisa si falta alguno.
3. **Modo oscuro y claro.** Usa las variables de `:root` (oscuro) y `:root[data-mode="light"]` (claro).
4. **Cada juego tiene su mundo de color:** el del juego en Duck Heist (tinta, papel, oro y rojo, con Jersey 15 y sin esquinas redondas), la noche, las cuatro cartas de su logo y Lilita One en Zafo, noche, obsidiana y ámbar en RETUMBO, cielo en brasas y ventanas de noche con filo de oro en Forjalma, mosaicos lisos de seis colores con Bricolage en Chiripa, madera oscura, pergamino y brasa en Migajas, noche, piedra y brasa en Trono Vacío, azul Velcore `#1e3dff` en el estudio. Títulos en Sora y texto en Roboto.
5. **Botones de jugar.** Salen de `jugar`, `jugarCel` e `instalar` de la ficha; en un celular abren `jugarCel`. Los de WhatsApp usan los mensajes de su pieza.
6. **Si cambia el juego** (dibujos, el tren, la banda, armas, salas, sirenas o aspectos), corre `npm run dev -- --port 5199` y, en otra terminal, `NODE_PATH=$(npm root -g) node tools/sitio_sprites.cjs`: escribe `media/pixel/` y la constante `ARTE` de `sitio/codigo/pixel.js`. No edites a mano lo que genera. Las cartas se generan con `juegos/zafo/herramientas/cartas-portada.mjs`. Las armas de Forjalma y la constante `FORJA`, con `juegos/forjalma/herramientas/portada.js`; su video, con `partida-portada.js` de la misma carpeta. Las fotos, los fondos y los videos de Migajas, con `juegos/migajas/herramientas/pagina.mjs`; su nombre y la hoja de cosas, con `iconos.mjs` de la misma carpeta. Los dibujos de Trono Vacío, con `juegos/trono-vacio/herramientas/imagenes.mjs`; sus videos y fotos, con `pagina.mjs` de la misma carpeta.
7. **Animaciones:** todas pasan por `escena(...)`, que solo trabaja con lo que está en pantalla y respeta "reducir movimiento". No agregues otro `requestAnimationFrame` suelto. Lo que no cambia en cada cuadro (fondos, luces, jefes) se pinta una vez y se guarda: así corre bien en un celular modesto.
8. Al reemplazar una imagen o un video, cámbiale el nombre (`-v2`, `-v3`): el CDN guarda los anteriores.
9. No inventes datos de los juegos (modos, enemigos, plataformas): los de Duck Heist están en `juegos/duck-heist/src/`, los de Forjalma en `juegos/forjalma/src/`, los de Migajas en `juegos/migajas/src/` y los de RETUMBO en su repositorio, de donde también salen sus fotos y su video (partidas reales).
10. Velcore trabaja en línea y es global: no lo presentes como agencia de una ciudad.
11. **Imágenes para compartir** (las que salen al mandar un enlace): `NODE_PATH=$(npm root -g) node tools/sitio_og.cjs` las hace con las escenas de la página. Si cambian, súbeles el número en ese archivo y en donde se piden (`sitio/juegos.mjs`, `scripts/sitio.mjs` y `scripts/build-routes.mjs`), y conserva las anteriores: hay enlaces ya compartidos que las usan.
12. **Una sola versión por juego, de tres números** (ver [Versiones](#versiones)). El juego en la PC, en el celular y su app de Android llevan el mismo número y se publican juntos, y la app pide actualizarse. Zafo es solo para celular: su ficha lleva `soloCel` y en la PC la página enseña un QR. La página toma el número de `app.json`; no lo escribas a mano. Lo hacen y lo revisan `juegos/zafo/herramientas/version.mjs` y `juegos/duck-heist/movil/herramientas/version.mjs`.

Comprobaciones (con `NODE_PATH=$(npm root -g)`), después de cualquier cambio en `sitio/`:

- `node tools/sitio_prueba.cjs datos`: que la página diga y dibuje lo mismo que el juego. Necesita `npm run dev -- --port 5199`.
- `node tools/sitio_prueba.cjs recorre [parte]`: la usa con ratón, dedos y teclado, en ocho tamaños, dos idiomas y los dos modos, también con "reducir movimiento" y sin conexión. Las partes, que pueden correr a la vez, vienen al principio del archivo.
- La parte `cuenta` de `recorre` prueba `/entrar/`, la invitación y `/cuenta.js`.
- `node tools/sitio_prueba.cjs mide`: cuadros por segundo de cada escena con el procesador cuatro veces más lento. Córrelo solo, sin nada más trabajando; ninguna debe bajar de 50.
- `npm run build && node tools/sitio_prueba.cjs rutas`: direcciones, enlaces, botones, imágenes para compartir, mapa del sitio y datos para buscadores.

## La cuenta: una para la página y todos los juegos

Se entra con Google en **`/entrar/`** (`sitio/paginas/entrar.html` y `sitio/codigo/entrar.js`) y la sesión queda en el navegador para la página, Duck Heist, Forjalma, Zafo **y cualquier juego nuevo que viva en velcoregames.com**. Nunca es obligatoria: siempre hay un "Ahora no", y a los tres días se vuelve a ofrecer. Mientras Google esté apagado en Supabase (Authentication → Sign In / Providers) no se ofrece en ningún lado; al prenderlo aparece solo, sin publicar nada.

**Todo juego nuevo debe traerla.** Con esto basta:

```html
<script src="/cuenta.js"></script>
```
```js
VelcoreCuenta.invita('mi-juego');                 // al abrir: "Entrar con Google / Ahora no". No sale si ya entró o si hace poco dijo que no
VelcoreCuenta.entrar();                           // para un botón propio. Guarda la partida antes: sale de la página y regresa a la misma
VelcoreCuenta.sesion()?.username                  // quién está dentro, o null
const p = await VelcoreCuenta.cargar('mi-juego'); // { datos, revision, cuando }, o null si no hay
const r = await VelcoreCuenta.guardar('mi-juego', datos, p?.revision ?? 0); // { revision }, o { choque } si otro aparato guardó antes: pregunta con cuál seguir
await VelcoreCuenta.salir();
```

- Guarda primero en el aparato y luego en la nube: el juego nunca espera al internet.
- El nombre del juego (`mi-juego`) va en minúsculas, con números o guiones, de 2 a 40 letras. No hay que tocar la base de datos.
- Un juego en otro dominio (RETUMBO, en retumbo.velcoregames.com) no ve esta sesión: el navegador guarda cada dirección aparte.
- Los nombres de las llaves (`vg_account_session_v2`, `vg_ahora_no_*`) no se cambian: quien ya entró perdería su sesión.
- Se prueba con `node tools/sitio_prueba.cjs recorre cuenta`, sin tocar cuentas reales.

## Publicación

- Hostinger despliega `main` automáticamente (Node.js 22, `npm run build`, salida `dist/`).
- Duck Heist se publica en archivos separados con huella (`/assets/index-XXXX.js`, `.css`, fuentes `woff2`). El CDN de Hostinger y el navegador los guardan; el HTML de cada ruta pesa pocos KB. No vuelvas a meter todo en un solo HTML en la web: el CDN no guarda HTML y tardaba más de 20 s en bajar.
- La portada precarga el JS y el CSS de Duck Heist en segundo plano (`build-routes.mjs`), así "Jugar" abre casi al instante.
- `public/.htaccess` pone caché de un año a los archivos con huella y `no-cache` al HTML.
- Duck Heist en un solo archivo (offline): `VG_SINGLEFILE=1 npm run build`.
- `dist/` es lo compilado y no se guarda en el repositorio: aparece en tu copia al correr `npm run build`.
- La acción de GitHub (`.github/workflows/build.yml`) compila cada subida para avisar si algo se rompió.
