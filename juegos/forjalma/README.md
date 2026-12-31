# Forjalma: Crónicas del Acero Vivo

RPG 2D de pixel art en el que lo que capturas, entrenas y evolucionas no son criaturas, sino **armas vivientes**. Combates por turnos 1 contra 1, dobles y triples, seis zonas para explorar y tres Maestros de Forja. Está en `velcoregames.com/forjalma`.

![Título del juego](publico/enlace-v1.jpg)

- 12 familias de armas × 10 elementos, con 3 etapas de evolución y 5 ramas que dan doble elemento.
- Cuatro formas de conseguir armas: domarlas con Sellos de Ánima, forjarlas, encontrarlas en santuarios y cofres, y comprar los materiales en la tienda.
- Rocas, maleza, agua, lava y monolitos que se abren según las armas que lleves.
- Todo el arte, la música y los efectos se generan con código. No hay imágenes ni audios de otros.

## Controles

| | PC | Celular |
|---|---|---|
| Caminar | Flechas o WASD, o clic en el suelo | Cruceta, o tocar el suelo |
| Hablar y aceptar | Z, Enter o Espacio | A |
| Volver | X o Esc | B |
| Menú | X o Esc | MENÚ |
| Correr | Shift | Mantener B |
| Silenciar | M o el botón de la bocina | Botón de la bocina |

La partida se guarda en el navegador donde se juega y no pasa de un aparato a otro. Todavía no usa las cuentas de Velcore Games.

## Cómo se publica

`npm run build` del repositorio corre `construir.js`, que une `src/` en una sola página y la deja en `dist/forjalma/` con lo de `publico/`. Al subir a `main` se publica solo, igual que Zafo. No edites `dist/` a mano.

JavaScript y Canvas 2D, sin librerías ni Vite: los archivos de `src/` se unen en orden por su número y comparten el mismo espacio de nombres.

| Archivo de `src/` | Contenido |
|---|---|
| `01-core.js` | Bucle, pantalla, entrada, escenas y tiempo |
| `02-datos.js`, `03-armas.js` | Elementos, familias, técnicas y objetos; estadísticas, niveles y evolución |
| `04-combate-motor.js` | Reglas del combate, sin gráficos |
| `05-sprites-armas.js`, `07-personajes.js`, `08-tiles.js` | Pixel art de armas, personajes y escenarios |
| `06-texto-ui.js` | Letra, ventanas y barras |
| `09-mapas.js` | Mapas, rivales y armas salvajes por zona |
| `10-audio.js` | Música y efectos |
| `11-combate-ui.js`, `12-menus.js` | Pantallas de combate, arsenal, tienda, forja y baúl |
| `13-estado.js` | Partida, guardado y menú de pausa |
| `14-mundo.js`, `15-historia.js` | Exploración, título, introducción y final |
| `99-main.js`, `pagina.html` | Arranque y página |

Lo guardado usa las claves `forjalma.save.v1` y `forjalma.opts.v1`. Si cambia el formato, las partidas anteriores tienen que seguir abriendo.

## Pruebas

Desde esta carpeta. Las que abren el juego usan Playwright.

| Comando | Qué comprueba |
|---|---|
| `NODE_PATH=$(npm root -g) npm test` | Reglas de combate, mundo alcanzable, forja, tienda, guardado y controles en PC y celular |
| `NODE_PATH=$(npm root -g) node pruebas/campana.js espada fuego` | Juega la partida entera sola, del inicio a los créditos, y dice cuántas veces perdió |
| `node pruebas/dificultad.js` | Probabilidad de ganar a cada jefe según tu nivel |

Con `ENLACE=https://velcoregames.com/forjalma/` las mismas pruebas revisan lo publicado. Si cambia el título o el arte, `npm run imagenes` rehace los iconos y la imagen para compartir; súbeles el número (`v2`, `v3`) porque WhatsApp y los celulares guardan los anteriores.
