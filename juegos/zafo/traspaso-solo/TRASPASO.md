# Traspaso: los 39 juegos para uno

Estos juegos nacieron dentro de Zafo como "Jugar solo" y ahora van en una app propia. En esta rama (`claude/juegos-para-uno`) están completos y funcionando **dentro de Zafo**; lo que falta es sacarlos a su propia carpeta en `juegos/`. Nada de esto se publicó: Zafo sigue en la 1.9, sin ellos.

## Qué hay

| Grupo | Juegos (id) |
| --- | --- |
| Tableros contra la IA | ajedrez, damas, chinas, domino, cuatro, reversi, naval, timbiriche, gato, cinco, molino, mancala, backgammon |
| Cartas contra la IA | ultimasolo, conquiansolo, pokersolo, veintiunasolo, brisca, escoba |
| Solitarios | solitario, spider, blanca, trece, picos |
| Para pensar | sudoku, minas, dosmil, nono, quince, hanoi, senku |
| Palabras | secreta, sopa, adivina |
| Vista y maña | bloques, mahjong, tubos, memoria, repite |

Casi todos con niveles, deshacer, pista, seguir donde ibas y marcas propias. Varios tableros también se juegan entre dos en el mismo celular. Los nombres son genéricos a propósito: sin marcas registradas.

## Dónde está cada cosa (en `juegos/zafo/src/`)

- `solo/textosSolo.ts`: lista de juegos, opciones, cómo se juega y todos los textos.
- `solo/Solo.tsx` (menú y portada de cada juego), `solo/Marco.tsx` (marco de la partida, final, menú).
- `solo/reglas/*.ts`: reglas puras, sin pantalla. `solo/datos/*.ts`: palabras, dibujos escondidos y repartos con solución comprobada.
- `solo/ia.ts` (quién piensa y qué tanto por nivel), `solo/busca.ts`, `solo/obrero.ts` (corre aparte), `solo/piensa.ts`.
- `solo/partida.ts` y `solo/marcas.ts`: partida a medias y marcas en el celular. `solo/nubeSolo.ts`: marcas en la cuenta.
- `solo/juegos/*.tsx`: las pantallas. `dibujos/solo.ts` y `dibujos/figuras.ts`: los dibujos.
- `estilos.css`, desde el comentario "Jugar solo" hasta el final de "Vista y maña".

Lo que usan de Zafo y hay que llevarse o adaptar: `efectos`, `sonidos` (y su archivo de audio, CC0), `baraja`, `reloj`, `dibujos/*` de las barajas y `piezas/` (Carta, Naipe, Baraja, Hoja, Icono, Renglon, Logo, Cuenta, Instalar, Actualizar, Sonidos, Version).

Las claves de lo guardado en el celular empiezan con `mdu_solo`; la app nueva debe usar las suyas.

## Sin internet

`publico/sw.js` guarda la página y todos los archivos, y `vite.config.ts` escribe la lista en `archivos.json`. Abrir el juego es "primero lo publicado, si no lo guardado". `version.json` nunca se guarda, para que la actualización se note.

## Probado

- `npx tsc -p . --noEmit` limpio.
- `pruebas/partida.e2e.mjs`, casos "jugar solo": los 39 abren, responden y caben en 360×640; menú, deshacer, seguir y marcas; la IA contesta en ajedrez, damas y damas chinas; la sopa se resuelve arrastrando; todo sin internet; marcas entre dos celulares con la misma cuenta.
- `pruebas/solonube.test.mjs`: la función de marcas en la base temporal.

## Falta

1. Carpeta, nombre, icono, colores, dirección, página en el sitio y APK propios.
2. La migración `supabase/migrations/20270106_me_debes_una_solo.sql` **no está aplicada en producción**. Conviene rehacerla con el nombre de la app nueva. Sin ella el juego funciona igual: las marcas se quedan en el celular.
3. Pruebas de reglas en el repo. Los borradores están aquí: `p1.ts` (ajedrez), `p2.ts` (tableros, nivel contra nivel), `p3.ts` (cartas, dados y dominó), `p4.ts` y `p5.ts` (para pensar), `nonos.ts`, `resuelve.ts` y `spider.ts` (buscan repartos con solución).
4. Ver con calma el cierre de ronda del dominó y las hojas de escoger color y a quién en Última carta: no dieron error, pero no se revisaron a ojo.

Para ver un juego mientras se desarrolla: servidor de Vite en el puerto 5199 y `S=<carpeta> node solo.cjs <salida> <id>`. `mono.cjs` juega al azar en todos y avisa si algo truena o no cabe; `estado.cjs` abre una partida puesta a mano.

## Para compilar la app de Android

Los pasos son los de `juegos/zafo/README.md`. El SDK sale de dl.google.com. Si Maven Central falla a través del proxy, pasa `-I espejo.gradle` (está en esta carpeta) con la variable `MDU_GRADLE`. La app nueva lleva su propia llave de firma, que nunca va en este repositorio, y su huella se **agrega** a `public/.well-known/assetlinks.json` sin quitar las de los otros juegos.
