# Forjalma: Crónicas del Acero Vivo

RPG 2D de pixel art en el que lo que capturas, entrenas y evolucionas no son criaturas, sino **armas vivientes**. Combates por turnos de guerrero contra guerrero, con una arma o con una en cada mano, seis zonas para explorar y tres Maestros de Forja. Está en `velcoregames.com/forjalma`.

![Título del juego](publico/enlace-v2.jpg)

- 12 familias de armas × 10 elementos, con 3 etapas de evolución y 5 ramas que dan doble elemento.
- **Combate:** cada guerrero tiene una vida y un turno; las armas que empuña dan sus técnicas y sus debilidades. A ti se te ve de espaldas, atacando al frente.
  - *Una arma:* golpes +20%, defensa +12%, mejor guardia y las debilidades de un solo elemento. A cambio, solo cuatro técnicas.
  - *Dos armas:* ocho técnicas y estilo según las familias, pero se suman las debilidades y los barridos pegan +25%. Del mismo elemento hacen **resonancia** (+20% en ese elemento); distintas hacen **sinergia** (+25% al alternar manos).
  - *Arma de Dos Almas:* la cuarta forma. Dos armas del mismo tipo, en su forma final y de distinto elemento, se funden en una con **Zaahita** (la regala Brasa con dos emblemas; también en mercados y como botín desde el nivel 20). Tiene los dos elementos, mejores números y su combinado usa ambos, pero siempre se empuña sola. Reglas en `03-armas.js` (`fusiona`, `empunadas`), números en `ALMAS` y pantallas en `22-fusion.js`.
  - *Ímpetu:* se junta al golpear o cubrirse. Con tres se desata el ataque combinado: 55 nombres, uno por cada pareja de elementos, y un golpe maestro por familia para quien pelea con una.
  - Los números están en `04-combate-motor.js` (`UNA`, `DOS`, `FUSION`, `HUELLA`); `pruebas/motor.js` falla si una manera de pelear gana mucho más que las otras.
- Cuatro formas de conseguir armas: domarlas con Sellos de Ánima, forjarlas, encontrarlas en santuarios y cofres, y comprar los materiales en la tienda.
- Rocas, maleza, agua, lava y monolitos que se abren según las armas que lleves.
- **Historia:** Aldebaran recorre Zaah para vencer a los tres Maestros. Kael, su rival, lo reta en cada zona con un equipo que crece y cambia con lo que pasa entre ellos.
- **Encargos:** ocho personas con un «!» sobre la cabeza piden ayuda y pagan con premios. Se siguen en Menú → Misiones.
- **Nombres:** cualquier arma puede tener nombre propio, desde el Arsenal, el Baúl o su ficha, y al domarla o forjarla.
- Zaah vive en penumbra: cada zona tiene su sombra (`NOCHE`, en `src/14-mundo.js`) y la abren faroles, ventanas, yunques y lava.
- Todo el arte, la música y los efectos se generan con código. No hay imágenes ni audios de otros.

## Controles

| | PC | Celular | Control |
|---|---|---|---|
| Caminar | Flechas o WASD, o clic en el suelo | Cruceta, o tocar el suelo | Palanca o cruceta |
| Hablar y aceptar | Z, Enter o Espacio | A | A |
| Volver | X o Esc | B, o Atrás en Android | B |
| Menú | X o Esc | MENÚ, o Atrás en Android | Start, X o Y |
| Correr | Shift | Mantener B | Mantener B o un gatillo |
| Silenciar | M o el botón de la bocina | Botón de la bocina | Opciones |
| Pantalla completa | F, u Opciones | Opciones, si el navegador deja | Opciones |

## La partida

- Se guarda en el navegador al avanzar y al cerrar o cambiar de app, menos a media pelea o plática.
- **Copias:** hasta tres por partida y seis en total, en Opciones → Partida y copias. Ahí mismo se saca a un archivo o se trae de uno.
- **Cuenta de Velcore Games:** es opcional y es la misma de Duck Heist; se crea allá. Usa las funciones `vg_auth_*` que ya existen, con el nombre de juego `forjalma`. Si la partida cambió en dos aparatos, el título pregunta con cuál seguir y la otra queda en copias.
- **Sin internet:** después de abrirlo una vez, `sw.js` deja el juego guardado en el aparato. Cuando se publica otra versión, el título y el menú de pausa avisan; nunca se actualiza solo.
- **Duelo del día:** Nara, en Aldea Yunque, trae armas distintas cada fecha, iguales para todos y al nivel de tus tres mejores. Da un premio al día y una Drusa cada siete días seguidos.

## Cómo se publica

`npm run build` del repositorio corre `construir.js`, que une `src/` en una sola página y la deja en `dist/forjalma/` con lo de `publico/`. También saca la versión del contenido y la escribe en la página, en `version.json` y en `sw.js`. Al subir a `main` se publica solo, igual que Zafo.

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
| `22-fusion.js` | Elegir dos armas, ver el resultado y la escena de la fusión |
| `20-guerrero.js`, `21-poses.js` | Dibujo del guerrero y, aparte, sus poses y los cuadros de cada ataque: `GOLPES` trae los ataques de cada familia (cortes, giros, saltos y grietas) y `GESTO` lo demás |
| `11-combate-ui.js`, `12-menus.js` | Pantallas de combate, arsenal, tienda, forja y baúl |
| `13-estado.js` | Partida, guardado y menú de pausa |
| `14-mundo.js`, `15-historia.js` | Exploración, título, introducción y final |
| `16-aparato.js` | Sin internet, instalar, versión nueva, pantalla completa, vibración, Atrás de Android y pantalla de copias |
| `17-cuenta.js` | Cuenta de Velcore Games y partida en la nube |
| `18-duelo.js` | Duelo del día |
| `99-main.js`, `pagina.html` | Arranque y página |

Lo guardado usa las claves `forjalma.save.v1`, `forjalma.opts.v1` y `forjalma.copias.v1`. Si cambia el formato, las partidas anteriores tienen que seguir abriendo.

## Pruebas

Desde esta carpeta. Las que abren el juego usan Playwright.

| Comando | Qué comprueba |
|---|---|
| `NODE_PATH=$(npm root -g) npm test` | Reglas de combate, mundo alcanzable, forja, tienda, guardado y controles en PC y celular |
| `NODE_PATH=$(npm root -g) node pruebas/misiones.js` | Los ocho encargos, las apariciones de Kael, los nombres de armas y las partidas viejas. También corre con `npm test` |
| `NODE_PATH=$(npm root -g) node pruebas/campana.js espada fuego` | Juega la partida entera sola, del inicio a los créditos, y dice cuántas veces perdió |
| `NODE_PATH=$(npm root -g) node pruebas/aparato.js` | Sin internet, versión nueva, copias, archivo, cuenta, control, Atrás y duelo del día. La nube es de mentira: no toca la verdadera. También corre con `npm test`; acepta una parte: `copias`, `internet`, `control` o `cuenta` |
| `node pruebas/dificultad.js` | Probabilidad de ganar a cada jefe según tu nivel |

Con `ENLACE=https://velcoregames.com/forjalma/` las mismas pruebas revisan lo publicado, menos `aparato.js`, que siempre usa lo compilado. Si cambia el título o el arte, `npm run imagenes` rehace los iconos y la imagen para compartir; súbeles el número (`v2`, `v3`) porque WhatsApp y los celulares guardan los anteriores.
