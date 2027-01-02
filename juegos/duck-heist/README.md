# Duck Heist: El Banco del Pan

Se juega en `velcoregames.com/duck-heist` y, con controles táctiles, en `velcoregames.com/duck-heist-movil`. React y Canvas 2D, compilado con Vite.

Las rutas y los comandos de este documento son **desde esta carpeta** (`juegos/duck-heist/`), menos `scripts/`, `public/`, `sitio/` y `supabase/`, que están en la raíz del repositorio. Para probarlo: `npm ci` en la raíz y aquí `npx vite --port 5199`. Cómo se publica está en el [README general](../../README.md).

| Carpeta | Contenido |
|---|---|
| `src/` | El juego. `RouteApp.tsx` decide si se abre la versión de PC o la de celular |
| `movil/` | La app de Duck Heist Móvil: iconos, manifiesto y Android |
| `tools/` | Pruebas y generadores de dibujos |
| `docs/` | Diseños y planes de cada parte, qué canción va en cada lugar y qué revisa `?auditoria=1` |

## Rutas del juego

No cambies las direcciones `/duck-heist` ni `/duck-heist-movil`: las cuentas de los jugadores (Supabase) solo funcionan en `https://velcoregames.com` y el correo de verificación regresa a `https://velcoregames.com/duck-heist`.

## Menús del juego (`src/menus/`)

A un lado eliges y al otro lo ves pasar. Cada pantalla tiene una barra para ir de una sección a otra, un panel con las opciones y un escenario que enseña lo que escoges antes de escogerlo: el banco por dentro en el plan, la mejora en el horno, el aspecto dando la vuelta, o una sala de prueba donde se ven el brillo, el temblor y los números de daño. Son botones de verdad encima de los dibujos, los mismos en PC y celular, con dos acomodos: amplio (desde 1000×600) y compacto (celulares y ventanas chicas).

| Archivo | Qué hace |
|---|---|
| `Menus.tsx`, `estado.ts` | Eligen la pantalla según el estado del juego y la escalan a la ventana |
| `pantallas/` | Una por archivo: guarida, plan, mejoras, armario, colección, carrera, ajustes, pausa, mapa, ticket… |
| `Riel.tsx`, `piezas.tsx`, `iconos.tsx` | La barra de secciones, los botones, interruptores y ventanas, y los signos |
| `escenario.tsx`, `escenas/` | El escenario de la derecha: la tarima, el banco, el horno, la bocina, la sala de prueba. `azotea.ts` es el fondo del inicio |
| `Teclado.tsx` | El teclado de Ajustes que prende la tecla que presionas |
| `mando.ts`, `foco.ts` | Teclado y control: mover la selección, aceptar, volver y cambiar de pestaña |
| `acciones.ts` | Lo que hace cada botón, con las reglas del motor |
| `nombres.ts`, `textos.ts` | Convierten los nombres y descripciones del motor (en mayúsculas) a texto normal |
| `arte/` | Dibujos que genera `tools/menus_gen.py` a partir de `tools/menus_fuente/` |

Reglas al cambiar un menú: todo lo que se toca contesta en pantalla (un botón que no se puede usar se sacude y dice por qué), el dorado es solo para la acción principal, cada sección tiene su color, y nada tarda más de un cuarto de segundo. Con "Menos movimiento" todo queda quieto.

Cuánto se mueve lo decide `src/game/movimiento.ts` y nadie más pregunta por su cuenta. Manda lo que la persona escoja en Ajustes (`motionChosen`); mientras no lo toque, los adornos hacen caso a lo que pide su aparato (en Windows, "Efectos de animación" apagados) y Ajustes lo dice. Las entradas que tapan la sala (la calle, el tren, el elevador y el piso limpio) son parte del atraco: solo se quedan fijas si se pide en Ajustes.

Aire: el espacio entre cosas sale de `--aire` (32 en PC y 16 en celular) y el ancho del panel de `--lado`, los dos en `menus.css`; cada pantalla ajusta su `--lado` en `pantallas.css`. Si algo no cabe, primero haz más ancho el panel o acorta el texto en celular; juntar las cosas es lo último. Las pestañas llenan su renglón y nunca se pegan una con otra.

Las pantallas de entrada y cuenta están en `src/cloud/` y usan el mismo estilo (`acceso.css`).

### Cómo se comprueban

- `/duck-heist?auditoria=1`: comprobaciones del motor. El resultado queda en `window.duckHeistAudit`.
- `/duck-heist?auditoria=1&menus=1`: además abre cada pantalla en seis tamaños y revisa que todo quepa, que nada se encime, que los botones de celular midan 44 px o más, que se llegue a cada botón con flechas, que Volver regrese a donde debe, el contraste del texto y que no aparezcan palabras retiradas. Tarda cerca de un minuto; `&medida=0` a `&medida=5` revisa un solo tamaño.
- `node tools/menus_sirve.cjs <dirección> [pc|cel] [partes…]`: toca cada botón de cada menú con ratón y teclado en PC y con dedos en celular, y exige dos cosas de cada uno: que haga lo suyo en el juego y que se vea en la pantalla. Avisa si quedó un botón sin probar. La cuenta se prueba con una nube de mentiras (`tools/nube_falsa.cjs`), nunca con la de verdad. Las partes vienen al principio del archivo; corre pocas a la vez, porque con la máquina muy cargada algunas no alcanzan a tiempo.
- `node tools/menus_prueba.cjs <dirección> [partida_vieja.json]`: recorre los menús solo con teclado, solo con control, solo con ratón y solo con dedos, y toca Volver de prisa, en cuanto se abre cada pantalla. También entra al banco y al tren en una compu y un celular que tienen apagadas las animaciones, y revisa que la entrada se mueva y que Ajustes mande. Con el segundo dato abre también una partida guardada con otra versión.
- `node tools/menus_galeria.cjs <carpeta> [pc|cel]`: fotografía todas las pantallas para verlas de un jalón.

La entrada se revisa con Google prendido, que es como está en vivo: sin él mide casi 200 puntos menos y en la 1.8 no se notó que se salía de la ventana. La parte `google` ya la mide en siete ventanas de PC y dos de celular.

Resultado de la 0.2.4 (Puros jefes y el arma que queda en la mano), en PC y en celular: 1,553 a 1,559 comprobaciones de los menús en cada uno de los seis tamaños, cada botón de cada menú, 625 del motor, 1,583 del sonido y 4,535 de la partida en cada aparato, cuarenta y tres situaciones entre amigos y la app, sin fallas. El mismo piloto cae casi en la misma pelea solo, en pareja, entre tres y entre cuatro. `tallerpelea`, `trenjefes` y `roscatren` fallaron una vez con la máquina cargada y pasaron solas.

Resultado de la 2.2 (las entradas con las animaciones del aparato apagadas), en PC y en celular: los diez recorridos, cada botón de cada menú, los seis tamaños de menús y presentaciones, y cinco situaciones entre amigos, sin fallas.

Resultado de la 2.1 (sucursal, retos, logros y objetos que combinan, con el taller de la 2.0), en PC y en celular: 1,444 a 1,450 comprobaciones de los menús en cada uno de los seis tamaños, cada botón de cada menú, los siete recorridos, 622 del motor, 1,583 del sonido y 4,396 de la partida en cada aparato, cincuenta y dos situaciones entre amigos y la app, sin fallas. Tres atracos guardados con la 1.9, con sus 110 objetos entre los tres, abren y se juegan sin perder nada. Pensar y dibujar un cuadro cuesta lo mismo que en la 1.9. `jefes` y `trenjefes` van de una en una: con dos parejas a la vez, el jefe no alcanza a hacer en nueve segundos los ataques que la prueba pide ver.

Resultado de la 2.0 (el taller de armas), en PC y en celular: 1,213 comprobaciones de los menús en cada uno de los seis tamaños, cada botón de cada menú, los ocho recorridos, 622 del motor y 3,572 de la partida en cada aparato, treinta y tres situaciones entre amigos y la app, sin fallas. Con la máquina muy cargada, "entrar" en `menus_sirve.cjs`, "sigue la 11" en `sinfin`, pausar en `menus_prueba.cjs` (córrelo por partes con `SOLO=teclado,control`) y dos de `movil_prueba.cjs` llegaron a fallar por tiempo; solas pasan.

Resultado de la 1.5 (Google y perfil a la vista), en PC y en celular: 1,162 comprobaciones de los menús en cada tamaño de celular y 1,168 en cada uno de PC, y la entrada con Google de ida y vuelta sobre el juego compilado, sin fallas. La parte `google` de `menus_sirve.cjs` necesita `dist/` servido, porque `/entrar/` no existe en el servidor de desarrollo.

Resultado de la 1.4 (el inicio en la azotea), en PC y en celular: 1,162 comprobaciones de los menús en cada tamaño de celular y 1,168 en cada uno de PC, 446 de botones en PC y 417 en celular, 597 del Atraco y lo demás en cada aparato, 632 del motor y 3,574 de la partida, sin fallas.

Resultado de la v0.0.2.11.0: 383 comprobaciones de botones en PC y 355 en celular, 350 de acomodo en cada tamaño de celular y 363 en cada uno de PC, y 632 del motor en los dos, sin fallas. Los ocho recorridos salen completos, y una partida guardada con la v0.0.2.5.8 abre con sus monedas, aspecto y atraco a medias. La partida se juega igual que en la v0.0.2.10.0, cuadro por cuadro.

## La partida (`src/partida/`)

El juego llena toda la ventana. En PC se ve la sala completa; en celular la cámara sigue al pollito de cerca y contra un jefe se aleja para que quepan los dos. El motor (`src/game/engine.ts`) no sabe de cámaras ni de letreros: `src/partida/` solo lee y dibuja, así que la misma semilla con las mismas teclas da el mismo atraco.

| Archivo | Qué hace |
|---|---|
| `camara.ts` | Qué pedazo de la sala se ve y a qué punto de la sala corresponde cada punto de la pantalla |
| `lectura.ts` | Decide qué se enseña en cada momento y lo dice en palabras. Las reglas viven aquí, no en el dibujo |
| `Hud.tsx`, `hud.css` | Corazones, arma, mapa, migajas, barra del jefe y la tarjeta de lo que tienes cerca |
| `encima.ts` | Lo que se dibuja sobre la sala: mira, daño y flechas hacia los enemigos que no se ven en celular |
| `Presentaciones.tsx`, `presenta.ts`, `corte.ts` | Empezar el atraco, llegar a un piso, dejarlo limpio y conocer al jefe, y cómo se saltan |
| `consejos.ts` | Una línea por jefe con lo primero que hace y cómo esquivarlo |

Los pisos, las paredes, las salas especiales y los muebles están en `src/game/sala/`: `paletas.ts` tiene los colores de los seis pisos y `mueblesDibujos.ts` un dibujo por mueble. Un mueble tiene que cubrir el cuadro donde detiene balas; la revisión lo mide.

### Cómo se comprueba

- `/duck-heist?auditoria=1&partida=1`: cámara, tarjeta, pantalla de juego en seis tamaños, colores y contraste de cada piso, muebles, consejos y presentaciones. Con `&parte=camara|tarjeta|pantalla|sala|muebles|consejos|presentaciones` corre una sola, y con `&medida=0` a `&medida=5` un solo tamaño. El resultado queda en `window.duckHeistPartida`.
- `node tools/partida_prueba.cjs igual <antes> <ahora>`: juega el mismo atraco en dos versiones y compara cuadro por cuadro. Córrelo siempre que un cambio "solo sea de dibujo".
- Con la misma herramienta: `tiempo` compara cuánto tarda cada cuadro, `mira` que se apunte a donde señala el ratón, `toca` teclas y dedos de verdad, y `salta` que cada presentación se salte sin disparar ni comprar.
- Si un jefe cambia de primer ataque, `consejos` falla: hay que corregir su línea.

Resultado de la v0.0.2.7.0: 632 comprobaciones del motor y 1,408 de los menús sin fallas, la revisión de la partida completa sin fallas en los seis tamaños, y los atracos guardados con la v0.0.2.6.0 (historia y sin fin) se retoman igual.

## El Atraco (`src/atraco/`)

Lo que pasa dentro de la partida: qué hace cada arma, quién te persigue y cómo termina. El motor lo usa; aquí están las reglas, los números y sus motivos.

| Archivo | Qué hace |
|---|---|
| `armas.ts`, `combos.ts` | Lo que distingue a cada una de las 24 armas y qué hace cada una de las 38 combinaciones. Soltar uno la apaga |
| `cerca.ts`, `pintaCerca.ts` | Las siete armas de cerca: a quién alcanza el golpe, su ritmo, los tiros que para y cómo se ve. Sus números están en `cerca`, en la ficha de cada arma (`src/game/data.ts`) |
| `alerta.ts`, `radio.ts` | Las cinco sirenas: qué las sube, qué las baja (`MOTIVOS`) y qué trae cada una. La paloma y la cámara avisan si no las paras |
| `guardias.ts` | Las peleas de cada piso (`PELEAS`) y los cuatro guardias nuevos: caja fuerte andante, gemelos láser, guardia real y cisne de gala |
| `tactica.ts` | Cómo se ponen de acuerdo los guardias: no tiran contra un mueble, apuntan por turnos y llegan por lados distintos |
| `fuga.ts`, `pan.ts` | Levantar el Pan Dorado y salir por cinco salas: reloj, trozos del pan, parejas que llegan al final y qué dice el ticket |
| `pinta*.ts` | El dibujo de todo lo anterior. No cambia nada de la partida |

- **Ganar es salir.** Al vencer al último jefe aparece el pan; el reloj empieza al levantarlo. Se pagan 50 monedas al levantarlo y 50 en la calle, una sola vez aunque se cierre el juego en medio.
- **El reloj no es una derrota.** Al acabarse llegan dos guardias cada cinco segundos, con tope de catorce. Correr sin parar toma de 16 a 24 segundos y cuesta entre tres y siete golpes; limpiar cada sala no cabe en los 90.
- **Al jefe siempre se llega sin llaves.** Ninguna sala con llave queda de paso. `abreElPaso` (`src/game/mapgen.ts`) abre la que estorbe en los atracos guardados antes de esa regla.
- **La ropa** de los veintidós aspectos sale de `tools/ropa_gen.py`, que escribe `src/game/ropaData.ts`. No se edita a mano. Todas las pantallas la dibujan con `drawKawaiiDuck`.

### Cómo se arma un piso (`src/game/mapgen.ts`)

- **Una sola puerta**, de entrada y de salida: objeto, tesoro, tienda, camioneta, premio, secreta, desafío, café, celda y cualquier sala que cueste llave (`esCallejon` lo saca del precio, así que una sala nueva con llave ya cumple).
- **Al jefe solo se entra desde el subjefe**, que tiene una entrada y la puerta del jefe. A ninguno de los dos se le pega nada más, ni la celda.
- **Solo la entrada puede tener cuatro puertas**, y siempre da a peleas comunes. Las demás salas llegan a tres (`MAX_PUERTAS`).
- **Nunca hay cuatro salas en cuadro**: el piso se alarga en vez de amontonarse.
- Si a un piso le falta lugar para una sala de siempre o para la celda, se arma otro con el mismo código.

Lo revisa la parte `mapa` (`src/atraco/revisaMapa.ts`) en 1,200 pisos, y `validateMap` en la revisión base. Los eventos sin llave sí pueden quedar de paso.

### El equilibrio

- **La pistola cuac es la peor arma del juego**, contra uno, contra tres y contra un jefe. Cualquier cosa que encuentres te sirve, y un jefe se puede vencer con ella, pero tarda. Por eso el primer jefe y el Gran Jefe del Banco aguantan un poco menos en el atraco (`AGUANTA`).
- **Limpiar una sala no da objetos**, solo abre las puertas. Los objetos salen en la sala de objeto, cofres, tesoros, tiendas, premios y jefes. Las mejoras que dan migajas por sala limpia siguen dándolas, y el desafío paga con migajas y un corazón.
- **Las armas de cerca pegan más porque arriesgas más.** Hay que llegar hasta el guardia; a cambio el golpe alcanza a varios y corta los tiros que le pasen enfrente.
- **Cada piso aprieta un poco más.** La curva vive en `floorScale` (`src/game/engine.ts`): empieza más suave que antes, para que la pistola alcance, y sube parejo. El tren tiene sus propios números, más suaves: son cuatro tramos y a cada uno se llega con menos objetos. Las cuatro dificultades están en `DIFFICULTIES`.
- **Un golpe 10 % más fuerte sí pega 10 % más.** El pedazo que no llega a un punto entero se le guarda al guardia (`resto`). Antes se perdía, y a cinco armas esas mejoras no les hacían nada.
- **Lo que detiene es lo que se ve.** Muebles, pedestales, mostradores y la camioneta paran el paso donde están dibujados, y nada aparece encima de otra cosa. Lo revisa la parte `choques`.

Si cambias un arma, un guardia o la curva: corre `armas` y `equilibrio` de la revisión, y compara contra la versión publicada con `tools/equilibrio/compara.cjs` (arriba del archivo dice cómo). La meta es que quien ganaba 50 de cada 100 atracos siga cerca de 50. Hacen falta 48 corridas o más por lado: con 24, la misma versión sale hasta 16 puntos arriba o abajo. `tools/equilibrio/tiros.cjs` dice cuántos tiros de los guardias se gastan en los muebles.

Resultado de la 1.7 contra la 1.6, con las armas de cerca y los guardias nuevos ya puestos: de quien ganaba 50 de cada 100 atracos en el banco ahora gana 51 en Normal en PC (48 corridas) y 58 en celular (72), 64 en Fácil, 58 en Difícil y 53 en Loco por el pan (48 cada una); en el tren, 52 en Normal en PC, 58 en celular y 46 en Difícil (48 cada una). Con tan pocas corridas cada número puede moverse unos 10 puntos. **Esos números no comparan una dificultad con otra:** cada uno es contra la misma dificultad en la 1.6. La escalera se mide con `tools/equilibrio/escalera.cjs`: quien gana 50 de cada 100 en Normal gana 91 en Fácil, 29 en Difícil y 21 en Loco por el pan (en la 1.6, 85, 22 y 21), y en el tren 27 en Difícil. En Difícil pegan más en los seis pisos, de 1.3 a 1.8 veces lo de Normal. Se encuentran unos 39 objetos por atraco, antes 51. Sin fin da los mismos golpes que antes en las primeras dieciocho rondas.

### El taller (`src/taller/`)

En la entrada de cada piso y de cada tramo hay una mesa. Ahí las armas suben de nivel con migajas: pegan 15, 30 y 45 % más, y al llegar al 4 se escoge uno de sus dos cambios (`CAMBIOS`), que ya no se deshace.

| Archivo | Qué hace |
|---|---|
| `taller.ts` | Las reglas: niveles, precios, los 48 cambios, la mesa y el cobro. `armaDe(id, nivel, cambio)` arma cualquiera y corrige lo que no cuadre de una partida guardada |
| `pinta.ts`, `Nivel.tsx` | La mesa en la sala y las marcas de nivel en la partida y en los menús |
| `src/menus/pantallas/Taller.tsx` | La pantalla, en PC y en celular |
| `revisaTaller.ts` | La parte `taller` de la revisión: que cada cambio se note, las reglas y 16 comportamientos dentro de la pelea |

- **El nivel va con el arma, no contigo.** Si la dejas en el suelo, ahí se queda como estaba. Las que encuentras más adelante ya vienen mejoradas (`nivelDeHallazgo`).
- **Cuesta 140, 320 y 600 migajas**, más lo que suba Se busca. Con amigos cada quien paga con lo suyo y ve su propia pantalla.
- **Hay que escoger en qué gastar.** Las tiendas y el soborno cobran cerca del doble que en la 1.9, y los guardias de los pisos de abajo aguantan más (desde la 2.1 todavía más: la curva está en `floorScale`), para que mejorar el arma no regale el atraco.
- **Sin fin no cambia:** ni mesa, ni precios, ni vida de los guardias.
- Para un arma nueva agrega sus dos cambios en `CAMBIOS`, con su traducción en `sitio/codigo/pixel.js`, y vuelve a correr `tools/sitio_sprites.cjs`: la página los enseña.

Cómo quedó la dureza: de quien ganaba 50 de cada 100 atracos en la 1.9, ahora gana 55 en el banco en Normal en PC (62 corridas) y 58 en celular (32), 53 en el tren (48), 52 en Fácil, 42 en Difícil y 52 en Loco por el pan (14 cada una, así que son aproximados). Sin usar el taller gana 45, y si primero gasta en la tienda, 59. Entre dos, cada pelea dura y pega lo mismo que antes. Se mide con `tools/tren_prueba.cjs dureza` (`TALLER=no` no lo usa, `TALLER=tienda` compra primero) contra la versión publicada.

### Los objetos (`src/objetos/`)

`objetos.ts` tiene lo que no cabe en la ficha de cada uno (`src/game/itemRules.ts` para los números, `src/game/data.ts` para los textos).

- **Lo que no dispara tu arma crece contigo** (`crece`): patitos, fuego, bombas, chispas y minas pegan más en cada piso y en cada ronda. Antes pegaban lo mismo en el piso 6 que en el 1.
- **Con un arma de cerca, los objetos de bala también sirven** (`deCerca`): lo que rebota o atraviesa abre más el golpe, y la ficha lo dice (`conDeCerca`).
- **El juego avisa qué combina** (`combinaCon`, `yaCombina`): en el suelo, en la tienda, en la recompensa y en Lo que llevo. Una combinación nueva se agrega en `SYNERGIES` y en `src/atraco/combos.ts`, y necesita su prueba en `revisaCombos.ts`.
- **En cada lugar solo sale lo que ahí sirve** (`sirve`): `NO_EN_SIN_FIN` quita de las cajas y del mercado lo que ayuda con llaves, mapas, tiendas o jefes de piso, y `NO_EN_TREN`, los mapas del banco. Al agregar un objeto pregunta si sirve sin pisos.
- **La comida del suelo es casi toda la cura de un atraco** (cerca de 9 de cada 10 corazones). Cualquier objeto que la haga salir más seguido pesa mucho más de lo que parece: mídelo antes de publicarlo.

Cómo quedó la dureza de la 2.1. Con los objetos arreglados el banco se volvió un paseo: quien ganaba 50 de cada 100 atracos en la 2.0 habría ganado 81. Por eso la vida de los guardias sube más en cada piso, los jefes de abajo aguantan más, viene un poco más de gente y sueltan menos comida. Con eso gana 62 en PC (72 corridas) y 46 en celular (48), con los mismos golpes recibidos que antes. Quien gana 50 en el banco gana 48 en el tren en PC y 72 en celular, 58 en la sucursal en los dos, y en el banco 90 en Fácil, 28 en Difícil y 24 en Loco por el pan (24 corridas Fácil y Loco). Al tren se llega a cada tramo con casi la mitad de objetos, así que tiene sus propios números en `floorScale`.

### Los retos (`src/retos/`)

Cada piso del banco, tramo del tren y piso de la sucursal trae un reto opcional. Cumplirlo paga migajas (monedas en el último piso); perderlo no quita nada. `RETOS` dice qué pide cada uno, cuándo puede salir y cómo se cumple; solo miran la partida, nunca cambian una regla. Sale del código del banco, así que el mismo código trae los mismos retos. Con amigos cada quien lleva la cuenta del suyo. En Sin fin no hay.

### Los logros (`src/logros/`)

`LOGROS` tiene los 34: qué piden, cómo se cuenta y qué dan, monedas o ropa que no se vende. Casi todos salen de la carrera, así que lo de antes ya cuenta; lo que la carrera no apunta vive en su cajón (`duckheist_logros`), que sube a la cuenta con lo demás. Un logro se cobra una sola vez aunque se cierre el juego en medio.

### La sucursal (`src/sucursal/`)

El atraco corto: tres pisos chicos (20 a 22 por dentro), sin fuga, sin preso y con su propio jefe, El Cochinito.

- **Se entra con un arma y dos objetos** (`daMochila`, en el motor): uno de ataque y uno de defensa, los mismos con el mismo código. Sin eso los tres pisos se pasaban con la pistola y casi nadie los ganaba.
- **Tiene sus propias marcas** (`marcas.ts`, cajón `duckheist_sucursal`). Ganar aquí no abre Loco ni Se busca, y no mueve los récords del banco ni del tren.
- El mapa lo arma `mapa.ts` con las mismas reglas de puertas que el banco, el jefe se dibuja en `src/jefes/` como los demás, y la parte `sucursal` de la revisión lo prueba todo.
- Se mide con `tools/tren_prueba.cjs dureza <dirección> 48 normal pc sucursal`.

### Las salas (`src/salas/`)

| Archivo | Qué hace |
|---|---|
| `planos.ts` | Las cuarenta y ocho salas de pelea, dibujadas con letras, y cómo se acomodan al ancho de cada pantalla y se reparten en un piso |
| `rodeo.ts` | El camino de un guardia alrededor de los muebles |
| `revisaSalas.ts` | Las reglas: pasillos y puertas libres, nada encerrado, de 10 a 34 muebles, sin repetir, que un guardia llegue desde cualquier esquina y que el pollito no se atore en la orilla de un mueble ni detrás de él |

Para agregar una sala basta con dibujarla en `PLANOS` y correr la parte `salas`: dice qué regla no cumple. No borres ni cambies el nombre de una sala publicada: los atracos guardados la buscan por su nombre. Los jefes chicos y los guardados anteriores a la v0.0.2.9.0 usan las distribuciones viejas de `src/game/mapgen.ts`.

### Cómo se comprueba

- `/duck-heist?auditoria=1&atraco=1`: armas, armas de cerca, combinaciones, alerta, guardias y sus estilos, jefes, fuga, ropa, camino al jefe, salas, la banda y Se busca. Con `&parte=armas|cerca|combos|objetos|retos|logros|sucursal|equilibrio|taller|alerta|guardias|estilos|pelea|fuga|ropa|mapa|salas|choques|banda|sebusca|puros` corre una sola. El resultado queda en `window.duckHeistAtraco`.
- `node tools/atraco_prueba.cjs revisa <dirección> [parte]`: lo mismo en PC y en celular.
- `node tools/atraco_prueba.cjs armas <antes> <ahora>`: daño por segundo de cada arma contra uno, tres y un jefe, mitad con ratón y mitad con palanca.
- `node tools/atraco_prueba.cjs atracos <antes> <ahora>`: atracos completos en tres estilos y cuántos guardias, tiempo, migajas y sirenas deja cada uno. Córrelo siempre que cambies la alerta o las peleas.
- Si la revisión `mapa` falla, alguien puede quedarse sin camino al jefe: no se publica así.

Resultado de la v0.0.2.9.0, en PC y en celular: 206 comprobaciones del Atraco, 632 del motor y 1,822 de la partida sin fallas; los atracos guardados con la v0.0.2.7.0 se retoman igual, y un atraco completo jugado por un piloto sobre la pantalla de verdad, de la primera sala a la calle.


## Los guardias (`src/guardias/`)

Los cuarenta guardias se dibujan por partes que se mueven (cabeza, cuerpo, piernas, arma), en cinco **estilos**. Cada piso del banco y cada tramo del tren trae uno; el estilo cambia cómo se ven y cómo caminan, no cómo pelean.

| Estilo | Dónde cuida | Quiénes son |
| --- | --- | --- |
| La nueva guardia | Entrada y cámara del Pan Dorado | Los de siempre con piernas, hombros y uniforme completo; abajo, de gala |
| Grupo de asalto | Oficinas y máquina del tren | Equipo negro y visor encendido: su color dice qué hace cada quien |
| La jauría | Almacén y vagón de pasajeros | Un animal distinto por guardia: bulldog, liebre, gorila, rinoceronte |
| Pan dulce armado | Panadería y vagón comedor | Un pan distinto por guardia: bolillo, concha, churro, dona |
| Juguetes de cuerda | Bóveda y vagón de equipaje | Hojalata con llave en la espalda, a tirones |

| Archivo | Qué hace |
| --- | --- |
| `quien.ts` | Qué estilo trae cada lugar, el nombre de cada facha y qué guardias conservan siempre el suyo |
| `filo.ts` | La orilla de luz que llevan en los suelos oscuros, para que se les vea todo el cuerpo |
| `taller.ts`, `figura.ts` | Las piezas que comparten los cinco y cómo se pinta a uno con su pose |
| `paso.ts` | Cómo caminan: piernas, brazos, cabeza y peso del cuerpo |
| `nueva.ts`, `asalto.ts`, `jauria.ts`, `pan.ts`, `cuerda.ts` | Los dibujos de cada estilo |
| `partida.ts`, `chico.ts` | El guardia dentro de la sala, y fuera de ella (menús, Colección y escenas) |
| `medida.ts`, `medidas.ts` | Dónde tiene el cuerpo cada uno. El tiro y los avisos usan lo mismo |
| `revisa.ts` | La parte `estilos` de la revisión: que nadie se quede sin dibujo y que el tiro pegue donde se ven |

- **Los pasos salen de lo que avanzan, no del reloj** (`zancada` en `paso.ts`, la cuenta en `partida.ts`): el pie no patina, quien corre da más pasos, de reversa caminan para atrás y parados no patalean. Para arriba y para abajo levantan más las rodillas.
- **Nadie se desliza.** Quien no tiene patas rueda, brinca o se ladea. Un guardia nuevo de dos patas ya camina con `guardiaDe`; si se dibuja aparte, usa `paso`, `cuerpo` y `brazoLibre`. La revisión `estilos` falla si no abre los pies.
- Con «Menos movimiento» siguen dando pasos, pero sin brincar ni menearse.
- Para cambiar de lugar un estilo basta su renglón en `LUGAR` (`quien.ts`).
- Si cambias un dibujo, corre `estilos`: dice qué números poner en `medidas.ts`.

## Los jefes (`src/jefes/`)

Mini jefes, subjefes, jefes, el Gran Jefe del Banco y los cuatro del tren están hechos de partes que se mueven (cabeza, torso, brazos, piernas, arma, capa), no de cuadros fijos. Cada uno es de un **estilo**, y el estilo manda en cómo se ve, cómo se mueve y qué ataques se sabe.

| Estilo | Quiénes son | Ataques (`ataques/`) |
| --- | --- | --- |
| Pesos pesados | Grandotes de saco y uniforme | Pisotón, mazazo, brinco, embestida de hombro, aventón, grito que llama ayuda |
| Guardia de Acero | Con armadura, capa y escudo | Tajo, estocada, muro de lanzas, lluvia, guardia, molinete |
| Máquinas de guerra | Con cañón, garra y motor que se rompen | Ráfaga, misiles, láser, garra, arrolla, drones |
| Maldición del Pan | Monstruos de costra y masa | Zarpazo, grietas de lava, escupe, manos del piso, aparece, absorbe |
| Rudos del ring | Con máscara, capa y cinturón | Reto, plancha, rebote, silla, relevo |

| Archivo | Qué hace |
| --- | --- |
| `estilos.ts` | La ficha de cada jefe (estilo, cabeza, ropa, arma), su tamaño y su cuerpo para los tiros |
| `mente.ts` | Qué ataque sigue, cuánto descansa y qué pasa al cambiar de fase |
| `golpes.ts` | Cada golpe: su aviso en el piso, cuándo pega y a quién. Cada aparato revisa a su propio pollito |
| `manos.ts`, `ataques/*.ts` | Lo que un jefe puede hacer, y los ataques de cada estilo |
| `gesto.ts` | La pose de cada momento: cómo respira, cómo camina y cada movimiento de sus ataques |
| `rig.ts`, `pinta/` | El cuerpo, el piso, lo que vuela, las balas y el retrato de los menús y de la página |
| `caidas.ts` | Lo que se le cae al romperse una pieza o cambiar de fase |

- **Todo lo que lastima se ve antes.** Ningún golpe pega sin su marca en el piso.
- **Se cansan.** Después de un ataque grande se quedan mareados unos segundos y ahí duele más.
- **El Gran Jefe del Banco cambia dos veces:** primero su máquina, luego él a pie y al final lo que traía adentro.
- **Caminan como los guardias:** sus pasos salen de lo que avanzan (`pinta/cuerpo.ts` lleva la cuenta). Entre más grandes, más largo y pesado el paso. Las orugas ruedan (`cinta` y `gira` en `rig.ts`), la masa se estira y se junta, y los que flotan se ladean.
- **Nadie mete la cabeza en la pared:** `techoDe` dice qué tan arriba puede pararse cada uno para que se vea completo debajo de su barra.
- Para cambiar a un jefe de estilo basta su renglón en `estilos.ts`. Para un ataque nuevo: escríbelo en `ataques/`, ponlo en el `plan` de su estilo y dale su consejo en `src/partida/consejos.ts`.

Para verlos y probarlos, con el juego en el puerto 5199:

- `?auditoria=1&atraco=1&parte=pelea` (los del banco) y `&parte=jefes` (los del tren): que cada uno haga todo lo suyo sin trabarse, sin golpes sin aviso y en un tiempo razonable.
- `node tools/jefes/ve.cjs <salida.png> <jefe> <ataque|pelea|entra|muere|fase>`: la pelea cuadro por cuadro. `node tools/jefes/foto.cjs <carpeta> <jefe> <ataque> <cuadros>`: fotos de 1600×900 con la pantalla completa, para la galería de la página.
- `node tools/jefes_prueba.cjs dureza <dirección> [veces] [dificultad] [pc|cel]`: cuántos golpes recibe el mismo piloto contra cada uno y cuánto dura. Córrelo si cambias un ataque: no debe subir.
- `node tools/juntos/prueba.cjs jefes` con `PARTE=pesados|acero|maquinas|maldicion|lucha|final`: la misma pelea entre amigos, PC con celular.

## La banda (`src/banda/`)

Cuatro compañeros presos, uno en cada piso del 2 al 5. Al abrir su jaula quedan libres para siempre y desde el siguiente atraco se puede entrar con ellos.

| Quién | Dónde está | Empieza con | Lo suyo |
|---|---|---|---|
| Pollito | Contigo desde el principio | 5 corazones y la pistola cuac | Los disfraces del Armario son suyos |
| Radio | Piso 2 | 5 corazones y las migas mensajeras | Interferencia: apaga cinco segundos lo que tiene enchufe |
| Bolillo | Piso 3 | 6 corazones y la escopeta de migajas | Embestida: su esquive pega, pero las balas sí le dan |
| Doña Tupper | Piso 4 | 7 corazones y el búmeran de pan | Para llevar: guarda hasta tres comidas |
| Ganzúa | Piso 5 | 4 corazones y la tostadora táctica | Mano fina: la primera puerta cerrada de cada piso es gratis |

| Archivo | Qué hace |
|---|---|
| `banda.ts` | Quién es cada uno con sus números (`BANDA`), a quién liberaste, a quién escogiste y a quién presta el Desafío diario |
| `habilidades.ts` | Las reglas de las cuatro habilidades |
| `celda.ts` | Dónde va la celda en el piso, la jaula y lo que deja cada quien al salir |
| `pintaBanda.ts`, `muestra.ts` | Los efectos, la jaula y las demostraciones que se ven en "La banda" y en la página |

- **Lo liberado no se pierde.** Se guarda en el momento, en `duckheist_banda`, y viaja en la nube con lo demás de la cuenta. Haber liberado a alguien cuenta como avance cuando el juego compara el celular con la nube.
- **El atraco es de quien lo empezó.** Escoger a otro con un atraco a medias solo cuenta para el siguiente. Los guardados de antes de la v0.0.2.10.0 siguen con el pollito.
- **La celda usa su propio azar.** El mismo código da el mismo banco a quien ya liberó a alguien y a quien no. Solo sale en el atraco principal.
- **El diario presta** a quien toque ese día, igual para todos, desde `BANDA_DESDE`. No cambies esa fecha después de publicar: cambiaría a quién le tocó en días que ya se jugaron.
- **Sus figuras** salen de `tools/banda_gen.py`, que escribe `src/game/bandaData.ts`. No se edita a mano.

### Cómo se comprueba

- La parte `banda` de `/duck-heist?auditoria=1&atraco=1` (o `node tools/atraco_prueba.cjs revisa <dirección> banda`): guardado, habilidades, celda, rescate y demostraciones.
- `node tools/banda_prueba.cjs vara <dirección> [atracos] [quienes] [cel]`: el mismo piloto juega los seis pisos con cada quien. Nadie debe pasarse de ±20 % del pollito en golpes ni en tiempo. Córrelo si cambias un arma de inicio o un número de `BANDA`.
- `node tools/banda_prueba.cjs juega <dirección> [carpeta]`: con teclas y dedos de verdad, libera a cada quien, lo escoge, entra con él, usa lo suyo, guarda, recarga la página y sigue.

Resultado de la v0.0.2.10.0, en PC y en celular: 292 comprobaciones del Atraco y la banda, 632 del motor, 350 de los menús en cada tamaño de celular y 363 en cada uno de PC, sin fallas. Sin liberar a nadie, el primer piso y el atraco sin fin se juegan igual que en la v0.0.2.9.0 cuadro por cuadro, y un atraco a medias de esa versión se retoma igual en los dos aparatos.

## Se busca (`src/sebusca/`)

Diez niveles para quien ya se llevó el Pan Dorado. Se escogen en el plan, antes de entrar. Cada uno conserva las reglas de los anteriores y agrega una, siempre sobre la dificultad Normal. Escapar en el más alto lo gana: cuelga tu cartel, abre el que sigue y te da una estela para el esquive.

| Nivel | Lo que cambia | Estela |
|---|---|---|
| 1 · Ya te conocen | Entras con una sirena prendida | De sirena |
| 2 · Precios de susto | Las tiendas y el soborno cobran 25% más | De recibos |
| 3 · Más vigilancia | Un guardia más en cada pelea | De migajas |
| 4 · Gente pesada | Más guardias de élite | De insignias |
| 5 · Sin descanso | Bajar de piso ya no cura | De vapor |
| 6 · Gatillo fácil | Los guardias disparan más seguido | De chispas |
| 7 · Un corazón menos | Entras con un corazón menos | De corazones |
| 8 · Radio abierta | Los refuerzos llegan desde la primera sirena | De plumas |
| 9 · Salida corta | 70 segundos para salir con el pan | De relámpagos |
| 10 · Nadie se escapa | Cada jefe llega con dos guardias de élite | Dorada |

| Archivo | Qué hace |
|---|---|
| `sebusca.ts` | La tabla (`CARTELES`), cuánto pesa cada regla (`AJUSTE`), lo que se guarda y qué pasa al ganar |
| `cartel.ts` | El cartel grande, el chico y el que aparece pegado en la pared del banco |
| `estelas.ts` | Lo que deja el esquive con cada estela |
| `revisaSeBusca.ts` | Las comprobaciones |

- **Cada regla la aplica quien ya manda en eso:** el motor (tiendas, guardias, cura, disparo, corazones), la alerta (sirena y refuerzos) o la fuga (reloj). Aquí solo está cuánto cambia.
- **Se guarda aparte**, en `duckheist_sebusca`, y viaja en la nube. Al comparar el celular con la nube, ganar un nivel cuenta como avance.
- **El atraco conserva el nivel con el que empezó**, también si se guarda y se retoma. Los guardados de antes de la v0.0.2.12.0 siguen sin nivel.
- **Solo existe en el atraco principal.** El Desafío diario y el atraco sin fin no lo usan, y no cambia monedas ni precios del Armario: la recompensa del cartel es un número para presumir.
- **No cambies el orden de los niveles ni el nombre interno de una estela** después de publicar: lo ganado se guarda por posición.

### Cómo se comprueba

- La parte `sebusca` de `/duck-heist?auditoria=1&atraco=1` (o `node tools/atraco_prueba.cjs revisa <dirección> sebusca`): cada regla sola y junta, guardado, nube, carteles y estelas.
- La parte `sebusca` de `tools/menus_sirve.cjs`: escoger, cambiar de estela, entrar, ganar, repetir y volver a abrir el juego.
- `node tools/banda_prueba.cjs niveles <dirección> [atracos] [cuáles] [cel]`: el mismo piloto juega los seis pisos en cada nivel. Ninguno debe salir más fácil que el anterior, el 5 anda cerca de Difícil y el 10 cerca de Loco por el pan. Córrelo si cambias `AJUSTE`; con 12 atracos por fila hay ±7% de ruido, así que confirma con 30 o más.
Resultado de la v0.0.2.12.0, en PC y en celular: 341 comprobaciones del Atraco, la banda y Se busca, 632 del motor, 2,036 de la partida, 477 de los menús en cada tamaño de celular y 490 en cada uno de PC, sin fallas; 412 botones probados con ratón y teclado y 383 con dedos. Con 32 atracos por fila, en celular, la dureza contra Normal queda en ×1.09 en el nivel 1, ×1.22 en el 2, ×2.84 en el 7, ×2.80 en el 8 y ×2.98 en el 10; con 12, el 5 sale en ×1.99 (Difícil, ×1.78) y Loco por el pan en ×2.98. Sin nivel, el atraco se juega igual que en la v0.0.2.11.0 cuadro por cuadro.

## El tren del pan (`src/tren/`)

El segundo golpe del Atraco. Se escoge en el Plan, junto a las dificultades, y está abierto para todos desde el primer día. Cuatro tramos de nueve vagones en fila y cuatro compartimentos: 52 salas contra las 102 a 126 del banco. Al final se toma la Masa Madre, se regresa por cuatro techos y se suelta el último vagón antes de que el tren llegue a la estación.

| Archivo | Qué hace |
|---|---|
| `tren.ts` | Los cuatro tramos (pisos 10 a 13 por dentro) y a qué piso del banco iguala cada uno en dureza: 2, 3, 5 y 6 (`equivale`) |
| `mapa.ts`, `planos.ts` | La fila de vagones con sus compartimentos, y los 32 vagones de pelea dibujados con letras, como en `src/salas/planos.ts` |
| `techo.ts` | La escalera y el paso por arriba: menos guardias, casi nada de botín, viento y puentes bajos |
| `sucesos.ts` | Túnel, curva y frenón, cada uno con su aviso |
| `gente.ts`, `jefes.ts`, `fichasJefes.ts` | Los ocho guardias y los cuatro jefes: El Maletero, La Inspectora, Chef Campana y El Maquinista |
| `salida.ts` | La Masa Madre, los techos de regreso, el enganche y lo que se paga |
| `marcas.ts` | Las marcas del tren, en su propio cajón (`duckheist_tren`), que suben a la cuenta con lo demás |
| `pinta/` | Todo el dibujo. No cambia nada de la partida |

- **El mapa cumple las reglas del banco:** lo especial y lo que lleva llave tiene una sola puerta, al jefe se entra por el subjefe, ningún vagón pasa de tres salidas y nunca hay cuatro salas en cuadro.
- **Por dentro o por el techo** lleva al mismo vagón siguiente. Entre amigos decide quien cruza primero, y lo que se escogió se queda.
- **El botín compensa lo corto:** el compartimento de objeto da a escoger uno de dos y las peleas sueltan el doble de migajas (`MIGAJAS` en `src/atraco/alerta.ts`).
- **Paga 30 monedas** al tomar la Masa Madre y 30 al soltar el vagón (`MITAD_TREN`). En el banco son 50 y 50.
- **El enganche** se suelta en tres segundos de mantener Usar (`JALA`). Lo avanzado no se pierde, y entre varios se suma.
- **No toca** el Diario, Sin fin ni los códigos del banco: el mismo código sigue dando el mismo banco. Un atraco guardado sin lugar es del banco.
- **Con «Menos movimiento»** no tiembla la cámara ni corre el paisaje; los empujones y sus avisos siguen, porque son parte del juego.
- **Sus figuras** salen de `src/guardias/` y los jefes de `src/jefes/`, igual que en el banco. Solo la Masa Madre sale de `tools/tren_gen.py`, que escribe `pinta/masaDatos.ts`: no se edita a mano.

### Cómo se comprueba

- Las partes `tren`, `vagones`, `techo`, `sucesos`, `gente`, `jefes` y `salida` de `/duck-heist?auditoria=1&atraco=1` (o `node tools/atraco_prueba.cjs revisa <dirección> <parte>`): mil trenes contra las reglas del mapa, cada guardia y cada jefe con su truco, el guardado y la salida.
- `node tools/tren_prueba.cjs dureza <dirección> [corridas] [dificultades] [cel] [lugares]`: el mismo piloto juega completos el banco y el tren, y dice cuántas veces gana el tren quien gana el banco la mitad de las veces. **La vara son cinco puntos** en cada dificultad. Con 200 corridas hay unos cuatro puntos de ruido. Córrelo si cambias los guardias, los jefes o `REFUERZO` en `engine.ts`.
- `node tools/juntos/prueba.cjs <situación>` con `trenes`, `trentecho`, `trenpasa`, `trengente`, `trenjefes`, `trenmasa`, `trenvuelve` o `trentarde`: el tren entre amigos, PC con celular.
- `TREN=1 node tools/juntos/dureza.cjs <cuántos> <tramo> <segundos> <velocidad>`: golpes por persona según cuántos juegan.

- La parte `tren` de `tools/menus_sirve.cjs`: escogerlo, subir, ver su mapa, guardar, recargar la página, seguir y empezar otro, con ratón y con dedos.

Resultado de la v0.0.2.16.0, en PC y en celular: 543 comprobaciones del Atraco, la banda, Se busca y el tren en cada aparato, 632 del motor, 760 de los menús en cada tamaño de celular y 773 en cada uno de PC, sin fallas; 444 botones probados con ratón y teclado y 415 con dedos, y 231 comprobaciones entre amigos. Quien gana el banco la mitad de las veces gana el tren 49, 47, 53 y 49 de cada cien en PC (de Fácil a Loco por el pan) y 50, 53, 51 y 50 en celular. Entre dos, tres o cuatro solo se midieron los golpes por persona: 8.6, 8.7 y 7.6 por tramo. El banco y Sin fin se juegan igual que en la v0.0.2.15.0 cuadro por cuadro. El paisaje cuesta 0.35 ms por cuadro con el procesador cuatro veces más lento.

## La Rosca de Reyes (`src/rosca/`)

Del **2 al 10 de enero**, con la fecha del aparato, cada atraco del banco y del tren esconde ocho rebanadas en los muebles de las salas de pelea. Se quita sola: fuera de esos días no cambia ni un cuadro del juego. El atraco que empezó con rosca la conserva aunque se siga después del 10, y con amigos cuenta la fecha de quien abre la sala. El Diario y Sin fin no la traen.

| Archivo | Qué hace |
|---|---|
| `fecha.ts` | Qué días hay rosca y cuántos quedan |
| `rosca.ts` | Las reglas: dónde se esconde cada rebanada, el muñequito, la corona, la olla, los tres tamales y lo que viaja entre amigos |
| `charola.ts`, `Charola.tsx` | La charola de la guarida: su cajón (`duckheist_rosca`), que sube a la cuenta con lo demás, y su botón |
| `corona.ts` | La corona de papel y el muñequito. La pinta el pollito mismo, sobre las catorce ropas (`lugarCorona` en `src/game/kawaiiDuck.ts`) |
| `pinta.ts`, `Piezas.tsx` | El dibujo: rebanadas, azúcar, olla, tamales, y lo mismo para los menús. No cambia nada de la partida |

- **El sorteo tira su propio dado** con el código del atraco: el mismo código da las mismas salas, guardias y premios, haya rosca o no.
- **Una rebanada da un corazón**, o diez migajas si estás completo. Con amigos es de quien la agarra primero.
- **El muñequito** sale una vez por atraco, en una de las primeras cuatro. Quien lo trae lleva la corona, tiene un corazón más y pone los tamales.
- **Hay una olla por piso o por tramo.** Hierve a la cuarta pelea ganada y cada quien escoge uno de tres tamales. Si no la abres, se va contigo y cuenta para el piso donde la abras. Abrirla sube la alerta media sirena (`tamales` en `MOTIVOS`).
- **La corona se paga:** mientras alguien la trae, guardias y jefes esperan menos entre tiro y tiro (`TIRAN`, según la dificultad, y `POR_AMIGO` de rebaja por cada amigo), y con amigos la prefieren a ella (`MAS_CERCA` en `src/juntos/partida.ts`).
- **La charola** guarda lo de todos tus atracos, ganados o perdidos. Con doce rebanadas da la ropa **Pato rosca**, que no se vende. La cuenta empieza de cero cada enero; la ropa se queda.
- **Para otra temporada** basta con la fecha. Un aspecto con `temporada: true` en `src/game/data.ts` solo se ve en el Armario esos días, o si ya es tuyo.

### Cómo se comprueba

- Las partes `rosca` y `roscamil` de `/duck-heist?auditoria=1&atraco=1` (o `node tools/atraco_prueba.cjs revisa <dirección> <parte>`): las reglas, y mil bancos y mil trenes con sus ocho rebanadas al alcance.
- `node tools/tren_prueba.cjs rosca <dirección> [corridas] [dificultades] [cel] [lugares]`: cuántas veces gana con rosca quien gana sin ella la mitad de las veces. `GENTE=4` lo mide entre cuatro. **La vara son cinco puntos.** Córrelo si cambias lo que da una rebanada, un tamal o la corona. Con 400 corridas hay unos dos puntos de ruido.
- `node tools/juntos/prueba.cjs <situación>` con `rosca`, `roscaolla`, `roscaseva`, `roscatren` o `roscafin`: entre amigos, PC con celular.
- Las demás revisiones tienen que pasar igual con el reloj del navegador puesto en enero.

Resultado de la 1.2, en PC y en celular: 587 comprobaciones del Atraco, la banda, Se busca, el tren y la rosca en cada aparato, 632 del motor, 3,448 de la partida, 875 de los menús en cada tamaño de celular y 888 en cada uno de PC, hoy y con el reloj en enero, sin fallas (996 y 1,002 desde que también se revisa que cada quien hable de lo suyo); 444 botones probados con ratón y teclado y 415 con dedos, y 39 comprobaciones de la rosca entre amigos. Quien gana sin rosca la mitad de las veces gana con ella 46, 52, 52 y 55 de cada cien en el banco (de Fácil a Loco por el pan) y 52, 49, 51 y 52 en el tren. Entre cuatro, 48, 53, 48 y 50 en el banco y 52, 49, 47 y 49 en el tren, medido con `POR_AMIGO` en .04. En celular, el banco a solas contra el mismo banco en celular: 42, 46, 59 y 56 con 100 corridas, unos cinco puntos de ruido. Difícil queda ahí algo más fácil que la vara, y así se publicó. Fuera de esos días, el banco y el tren se juegan golpe por golpe igual que en la v0.0.2.16.0.

## Puros jefes (`src/puros/`)

Otro modo sin fin, pero cada ronda es una pelea contra un jefe. Está en el inicio, abajo de Sin fin, en PC y en celular, solo o con amigos. Corre sobre el motor de Sin fin: `engine.endless.jefes` dice si la partida es de este modo y `engine.soloJefes`, si es el que se escogió en los menús. Lo que cambia vive en `puros.ts`; los textos que se comparten, en `dichos.ts`.

- **Quién sale** (`peleaDe`): mini jefe, subjefes y jefes de los pisos que tocan, sin repetir hasta que se acaben. En la 5 vienen dos a la vez y en la 10, el Gran Jefe. De la 11 en adelante casi todos son jefes, y seguido vienen dos. No llegan guardias y ningún jefe pide refuerzos.
- **Cada 5 peleas** (`VUELTA`) hay mercado y se baja de piso. Después del sexto se vuelve al primero.
- **Con qué entras:** un arma además de la tuya, dos objetos y dos corazones de más. Aquí nadie suelta pan.
- **Al ganar** recuperas un corazón y escoges una caja: un objeto que va con lo tuyo, un arma u otro objeto, o pan. El pan cura dos corazones, tres después del Gran Jefe.
- **La furia** (`FURIA`): si te tardas, el jefe ataca más seguido y camina más aprisa, hasta tres veces. La barra junto al número de pelea dice cuánto falta.
- **Dureza** (`dureza`): cada jefe aguanta 22 % más que el anterior y, de la 11 en adelante, cada vez más. Medido con `tools/puros_prueba.cjs`, el mismo jugador automático llega de costumbre a la pelea 9 en Fácil, entre la 7 y la 8 en Normal, a la 7 en Difícil y entre la 4 y la 5 en Loco. Con amigos sale parejo: el piloto de `tools/juntos/dureza.cjs`, que es más torpe, cae entre la 4 y la 7 solo, entre la 4 y la 7 en pareja, entre la 4 y la 6 entre tres, y de la 6 en adelante entre cuatro.
- **Lo suyo va aparte:** los récords en `duckheist_jefes_records`, lo que quedó a medias en `duckheist_jefes_checkpoint` y la marca con amigos en `dh_juntos_peleas`. Las tablas de Sin fin con tus amigos no lo cuentan.

Para comprobarlo: `puros` en `src/atraco/revision.ts` revisa las reglas, `src/menus/revisaPuros.ts` las pantallas, y `tools/puros_prueba.cjs <dirección> [partidas] [dificultad] [pc|cel]` juega partidas completas y dice hasta qué pelea llega y quién lo tumba.

## Jugar con amigos (`src/juntos/`)

El Atraco completo, Sin fin o Puros jefes para dos, tres o cuatro, cada quien en su aparato y PC con celular en la misma partida. Se entra por "Con amigos" en la guarida, por una invitación o por el enlace (`/duck-heist?juntos=CÓDIGO`, también en `/duck-heist-movil`). Sin `?juntos` el juego no carga nada de esta carpeta, y quien juega solo juega igual cuadro por cuadro. Quien abre la sala escoge qué juegan y la dificultad. El Desafío diario es solo para uno.

### Las reglas

- **Todos van a las mismas salas.** Cruza uno, cruzan todos; los guardias esperan a que estén adentro. Si alguien tiene algo pendiente (un premio, la tienda, un cambio de objeto) hay tres segundos de aviso.
- **Si te tumban, un amigo te levanta** quedándose a tu lado. También te levantas al limpiar la sala. Pierden solo si caen todos.
- **Es del equipo:** las llaves, la alerta, las puertas abiertas y las salas limpias. **Es de cada quien:** su vida, sus migajas, su premio, su tienda y su ropa.
- **El Pan Dorado** lo carga quien lo toma. Si cae, queda en el piso y lo recoge otro.
- **No hay pausa:** el menú, el mapa y el cambio de objeto se abren con el atraco corriendo atrás.
- **Se quedan contigo** las monedas doradas, lo descubierto y los compañeros liberados. La carrera, los encargos, los niveles de Se busca y el atraco guardado son de quien juega solo, y no se tocan.
- **Dureza** (`POR_JUGADOR` en `engine.ts`): por cada jugador de más, un guardia más por pelea, 50 % más vida en los guardias y 140 % más en los jefes (165 % en los del tren). Medido en la 1.8 con `seguido.cjs`, un jefe contra el mismo jefe: entre dos dura de 10 a 30 % más que uno solo y entre cuatro de 34 a 45 % más. En las peleas normales a cada quien le pegan lo mismo o menos entre dos que a uno solo, y entre cuatro cerca de 40 % más (0.22 golpes contra 0.15 con las armas del piso, 0.36 contra 0.28 con las de cerca). Con 60 % de vida, en la única corrida que se hizo, con las armas del piso ya era el doble entre cuatro: por eso quedó en 50.

### Sin fin entre varios

- **Las mismas rondas que solo:** mini jefe en la 5, subjefe en la 8, jefe en la 10, y así. La ronda empieza cuando ya están todos.
- **Cada quien escoge su caja y compra en su mercado.** Cuando termina el primero, a los demás les quedan 25 segundos (`PARA_ESCOGER` en `partida.ts`). Lo que no se escogió se cambia por migajas y la ronda empieza.
- **Quien cae** se levanta con un amigo al lado o al terminar la ronda. Se acaba cuando caen todos.
- **Quien llega tarde** entra a la ronda en la que van, con objetos por las cajas que ya pasaron.
- **La mejor marca juntos** se guarda en cada aparato, por dificultad, aparte del récord de quien juega solo (`dh_juntos_rondas`).
- **Dureza:** lo mismo que en el Atraco, más `RONDA_POR_JUGADOR` en `endless.ts`: por cada jugador de más, la ronda trae la mitad más de guardias, caben dos más a la vez y entran 20 % más seguido. Con jugadores automáticos, su vida normal y empezando en la ronda 5, uno solo cae de costumbre en la ronda 10 (siete partidas), dos en la 9 (seis), tres entre la 11 y la 12 (cuatro) y cuatro en la 10 (cuatro). Son pocas partidas y varían: si cambias los números, junta al menos otras tantas.

Para la conexión, cada ronda es como una sala: `n` sube en cada una y lleva sus datos en `r` (`FotoRonda` en `fotos.ts`). Quien abrió empieza la siguiente cuando todos avisaron que cerraron la anterior. Si alguien recarga, vuelve a media ronda con sus cajas abiertas.

### Cómo está hecho

- `cable.ts`: la conexión. Se encuentran con el código en un canal de Supabase Realtime y luego cada invitado habla directo con quien abrió (WebRTC). Si no se puede, sigue por el canal, que es gratis y no guarda nada. Sube `VERSION` si cambia lo que se mandan: a quien traiga otra versión le pide recargar.
- `red.ts` y `fotos.ts`: qué se manda y cómo se reproduce sin brincos aunque llegue tarde, en desorden o se pierda.
- `partida.ts`: el atraco entre varios. Quien abrió manda en los guardias; cada quien, en su pollito, en los golpes que da y en los que recibe. El motor avisa por `engine.juntos` donde algo es de todos.
- `guardado.ts`: lo que se queda cada quien, y lo que hace falta para volver a la misma partida al recargar la página.
- `Juntos.tsx`, `Sala.tsx`, `Encima.tsx`: la entrada, la sala de espera, la partida y la cuenta final.

### Cómo se comprueba

Con el juego en `http://127.0.0.1:5199` (`U=` para otra dirección). Abre de dos a cuatro navegadores de verdad, unos de PC y otros de celular.

- `node tools/juntos/prueba.cjs <situación>`: caídas, recargar, llegar tarde, irse, el pan, menús, ventana escondida, quinto jugador, otra versión, tienda, llaves, celda, bóveda, el taller (`taller` y `tallerpelea`), final, y las de Sin fin: rondas, cajas, caídas, recargar y llegar tarde. Las de Puros jefes: `puros` (acepta `N=2..4`), `purosfuria`, `purosvuelve`, `purostarde` y `purosfin`. La lista está al principio del archivo. Córrelas de una en una o de dos en dos: con la máquina cargada, las del tren, las cajas y los jefes fallan por tiempo.
- `node tools/juntos/robots.cjs <cuántos> <segundos> '{"modo":"todo","derecho":true,"dura":true}' ['&via=servidor'] [velocidad] [piso]`: robots que juegan el atraco y avisan si dos pantallas dejan de coincidir más de dos segundos y medio. Con `{"sinfin":true}` juegan Sin fin, y con `RONDA=30` empiezan en esa ronda.
- `node tools/juntos/dureza.cjs <cuántos> <piso> <segundos> <velocidad>`: golpes por persona y duración de cada pelea. Con `SINFIN=1`, el piso es la ronda en la que empiezan; con `SINFIN=jefes`, la pelea de Puros jefes; con `ALCANCE=1` además, dice hasta qué ronda llegan con su vida normal. Dice cuántos dibujos por segundo alcanzó cada quien: el juego da hasta cinco pasos por dibujo, así que con cuatro ventanas y V en 6 unos relojes corren más que otros y los golpes no valen.
- `node tools/juntos/seguido.cjs <cuántos> <segundos> [velocidad] [pelea,mini,sub,boss]`: lo mismo sin recorrer el banco, una pelea o un jefe tras otro en la misma sala. Es la medida buena para comparar a uno contra dos o cuatro: no pinta nada, avisa si un reloj se atrasa y en 42 segundos salen decenas de peleas. Usa velocidad 4 con uno, 3.5 con dos y 2.5 con cuatro. Córrelo si cambias `POR_JUGADOR`, un guardia, un jefe o un arma.
- Mala red: `?juntos&retraso=45&varia=30&pierde=3` (milisegundos de ida, variación y porcentaje perdido) o `&via=servidor`.

### Tus amigos (`src/amigos/`)

Con cuenta, "Con amigos" tiene una lista para invitar sin dictar nada. Sin cuenta se juega igual que siempre, con el código o el enlace, y no se hace ninguna llamada.

- **Agregar:** por su usuario, con tu enlace (`/duck-heist?amigo=TuUsuario`) o al jugar juntos, en la sala y en la cuenta final. La otra persona tiene que aceptar. Quitar a alguien lo quita de las dos listas y no se le avisa.
- **Qué se ve de ti:** solo tus amigos ven tu usuario, tu ropa y si andas en la guarida, en un atraco, en Sin fin, en el diario o en una sala. A los 45 segundos de irte sales sin conexión. Tu correo no se enseña nunca.
- **Invitar:** desde la lista (abre la sala e invita) o desde la sala, donde tus amigos conectados se paran en los lugares libres. Dura 10 minutos y deja de servir si se cierra la sala.
- **Topes:** 100 amigos, 30 solicitudes sin contestar, y un límite de solicitudes e invitaciones seguidas.

Las reglas viven en `supabase/migrations/20261231_amigos.sql`: tres tablas cerradas a acceso directo y siete funciones `vg_amigos_*` que solo usan la sesión de quien llama. **El juego funciona aunque la base todavía no las tenga**: la lista dice que no contesta y lo demás sigue. Una sola llamada, `vg_amigos_ver`, dice que estás aquí y trae todo; se repite cada 8 segundos en los menús, cada 5 en la sala y cada 20 jugando, y se detiene si la ventana está escondida.

- `amigos.ts`: la lista que comparten todas las pantallas y lo que se puede hacer con ella. `acompana.ts`: dónde andas y dónde sale cada aviso. `Piezas.tsx`: renglones, tarjeta, lugares de la sala y letrero.
- `node --test tools/amigos/base.test.mjs`: las reglas, en un Postgres temporal.
- `node tools/amigos/prueba.cjs [situación…]`: PC y celular con cuentas de prueba sobre esa misma base: agregar, invitar, decir que no, sala cerrada, enlace, sesión vencida, sin conexión, sin cuenta y sin las funciones. No toca ninguna cuenta real.

### Marcas entre amigos (`src/marcas/`)

Con cuenta y amigos, el Diario abre en una tabla: quién lleva más puntos hoy en el mismo banco. Las reglas del Diario, su banco, sus puntos y sus premios no cambian.

- **La tabla:** en el Diario, junto a "Reglas y medallas". Al terminar, el ticket dice en qué lugar quedaste y cuánto te faltó; en la guarida, la tarjeta del Diario avisa si te pasaron. Quien ganó ayer trae el Pan de ayer. A la medianoche empieza otra; una partida que ya iba cuenta para el día en que empezó.
- **Mientras juegas:** en el Diario se ve a quién sigues y cuánto lleva, sin preguntarle nada a la base. En Sin fin sale un letrero al pasar el récord de alguien.
- **Cara a cara:** al tocar un nombre en la tabla o en "Con amigos". Compara el Diario de hoy y los récords de Sin fin, banco, tren y Se busca. "Ir por su marca" deja el plan puesto en ese lugar y esa dificultad.
- **Quién lo ve:** solo tus amigos. Los puntos de cada día se borran a las dos semanas y todo se borra con la cuenta. Las marcas las manda el aparato de cada quien: son para jugar entre conocidos, no para repartir premios.

Las reglas viven en `supabase/migrations/20270105_marcas.sql`: dos tablas cerradas a acceso directo y dos funciones, `vg_marcas_ver` y `vg_marcas_poner`. **El juego funciona aunque la base todavía no las tenga**: la tabla enseña solo lo tuyo. Sin señal guarda lo que falta por mandar y lo manda al volver, aunque se haya cerrado el juego.

- `tabla.ts`: las cuentas (lugares, empates, qué decir). `marcas.ts`: lo que se sabe de todos, cuándo se pregunta y qué falta por mandar. `Piezas.tsx` y `CaraACara.tsx`: lo que se ve.
- `node --test tools/marcas/base.test.mjs`: las reglas, en un Postgres temporal.
- `node tools/marcas/prueba.cjs [situación…]`, con el servidor de desarrollo prendido: `tabla`, `partida`, `cara`, `sinSenal`, `sinBase`, `sinCuenta`, `medianoche` y `otraPersona`, con PC y celular a la vez. No toca ninguna cuenta real.
- `/duck-heist?auditoria=1&atraco=1&parte=marcas`: las cuentas dentro del juego.

Resultado de la 1.3, en PC y en celular: 597 comprobaciones del Atraco y lo demás en cada aparato, 632 del motor, 3,574 de la partida, 1,154 de los menús en cada tamaño de celular y 1,160 en cada uno de PC, sin fallas; 12 de la base y ocho situaciones con dos cuentas a la vez.

## El sonido (`src/sonido/`)

El juego pide sonidos por `src/game/audio.ts` (`playShoot`, `setMusic`…) y no sabe nada más. Qué canción va en cada lugar está en [`docs/musica.md`](docs/musica.md); de dónde sale cada grabación, sus permisos y cómo volver a hacerlas, en [`tools/sonidos/SONIDOS.md`](tools/sonidos/SONIDOS.md).

| Archivo | Qué hace |
|---|---|
| `mezcla.ts` | La consola: volúmenes, eco, cuánto se agacha la música y el freno para que nada truene |
| `cinta.ts`, `cinta/` | Las dos grabaciones con todo adentro (256 efectos y las notas de la banda) y el mapa de dónde empieza cada sonido |
| `efectos.ts` | Toca un efecto: versión distinta cada vez, en su lado de la sala y sin amontonarse |
| `canciones.ts` | Las 27 canciones, escritas en texto: acordes, golpes y melodías |
| `partitura.ts`, `musica.ts` | Leen la canción y la tocan en vivo con el reloj del audio, según la tensión de la sala |
| `revision.ts` | La revisión. Solo se carga con `?auditoria=1&sonido=1` |

- **Nada se baja antes de abrir el juego.** Las dos grabaciones (1.7 MB) llegan un segundo después y el celular las guarda para jugar sin internet. Mientras llegan, el juego va mudo; nunca se espera.
- **El sonido no toca la partida:** no tira los dados del atraco ni cambia un cuadro.
- **La banda va medio segundo adelantada** y hasta uno si el juego se traba. Por eso no se atrasa en un celular lento.
- **Todo sale más fuerte que antes de la 1.6:** la música subió unos 25 decibeles y los efectos unos 23 con los mismos volúmenes guardados. El freno entra a los -6 dB y nada truena.
- **Para cambiar una canción** edita su texto en `canciones.ts`. Para un efecto, `tools/sonidos/efectos.py` y vuelve a hacer la grabación.

### Cómo se comprueba

- `node tools/sonido_prueba.cjs revisa pc|cel`: que cada sonido y cada canción suenen de verdad, que la banda no desafine ni se atrase, y que volúmenes, silencio y pausa cumplan. Si cambiaste algo de `src/sonido/`, vuelve a prender el servidor antes.
- `node tools/sonido_prueba.cjs costo pc|cel`: cuánto procesador gasta en una pelea, con el procesador frenado cuatro veces.
- El oído decide: la revisión mide volumen, tono y tiempo, no si gusta.

Resultado de la 1.7 (jefes, guardias y armas nuevas, y equilibrio), en PC y en celular: 673 comprobaciones del Atraco, 622 del motor, 3,572 de la partida y 1,583 del sonido en cada aparato; 1,171 de los menús en cada tamaño de celular y 1,177 en cada uno de PC; cada botón de cada menú, y las situaciones entre amigos, sin fallas.

Resultado de la 1.6: 1,439 comprobaciones del sonido en PC y 1,439 en celular, sin fallas. En una pelea llena gasta 1.6 % del procesador frenado cuatro veces y la banda no se corta ni una vez. También suena sin internet en el juego compilado. Las demás revisiones pasan igual en cada aparato: 632 del motor, 3,574 de la partida, 597 del Atraco, 1,162 de los menús en cada tamaño de celular y 1,168 en cada uno de PC.

## La app de Duck Heist Móvil (`movil/`, `src/movil/`)

Se instala desde `velcoregames.com/duck-heist-movil/?instalar` (en la página del juego, `/juegos/duck-heist/`) o desde Ajustes → Pantalla. Hay dos formas: la del navegador y un APK para Android. Las dos abren **el juego publicado**, comparten partida y cuenta con el navegador (en iPhone la partida va aparte, salvo con cuenta). El juego se actualiza solo al publicar; la app de Android además pide actualizarse, para que las dos lleven siempre el mismo número.

- `movil/publico/`: manifiesto, iconos, `sw.js` y `descargas/` con el APK. `scripts/build-routes.mjs` lo copia a `/duck-heist-movil/`, escribe `version.json` (el número, los archivos con los que abre el juego y el APK) y llena `sw.js` con los archivos de esa compilación.
- `sw.js` guarda el juego en el celular para jugar sin internet. Con internet siempre se abre lo publicado; la copia se cambia sola.
- `src/movil/`: la pantalla de instalar, los avisos de versión nueva (`novedades.ts`, también en PC) y el botón Atrás de Android, que solo cambia dentro de la app.
- Iconos: `NODE_PATH=$(npm root -g) node movil/herramientas/iconos.mjs`. Si cambia el dibujo, sube el número en los nombres.

### Una sola versión para todo

El juego en la PC, en el celular y la app de Android llevan **el mismo número** y se publican juntos, igual que en Zafo. El número vive en `movil/app.json` y de ahí lo toman todos: el juego lo enseña al entrar y en Ajustes → Cuenta, el APK lo trae por dentro y la página de Velcore Games lo pone en la ficha.

Cada vez que cambie el juego:

1. Termina los cambios y sube la versión, con el SDK de Android y Gradle 8.14 instalados. Esto cambia `movil/app.json`, compila la app, la prueba y deja solo el APK nuevo en `movil/publico/descargas/`:

   ```bash
   DH_LLAVE=/ruta/fuera/del/repo/llave.properties node juegos/duck-heist/movil/herramientas/version.mjs 0.2.4
   ```

2. Si cambió la app misma (`movil/android/`), instala ese APK en un Android, de verdad o simulado, encima del anterior, y ábrelo. Las pruebas no bastan: la 1.0 las pasaba y se cerraba al abrir.
3. Agrega la línea de la versión en `src/game/version.ts` y la novedad en `sitio/juegos.mjs`, y publica todo junto.

Si le falta algo a una versión que todavía no se publica, el mismo comando con ese mismo número vuelve a compilar la app. Con una ya publicada no deja: toca subir a la siguiente.

### Cada quien habla de lo suyo

La PC solo dice cosas de PC (teclas, clic, tecla F), el celular solo cosas de celular (toca, desliza) y la app, además, nada de navegador ni de instalar. Lo que no se dice en cada lado está en `src/menus/ajenas.json`, y lo leen dos pruebas: la revisión de los menús (`?auditoria=1&menus=1`; con `&app=3`, como la app) y `tools/movil_prueba.cjs`, que recorre la entrada, la guarida, Ajustes, Cómo jugar, Con amigos, la sala y la partida en los tres.

Quien tenga la app anterior ve "Actualiza la app" cada vez que la abre, con el botón para descargarla; si dice "Más tarde", también la encuentra en Ajustes → Cuenta. Quien tenga el juego abierto en el navegador, en PC o en celular, ve "Hay una versión nueva". Los dos avisos dicen el número y salen en la guarida, nunca a media partida.

El número lleva tres partes, como dice el [README de la raíz](../../README.md#versiones). Las versiones de antes de la 0.2.3 tenían dos: la 1.7 es la 0.1.7 y la 2.2 es la 0.2.2.

`node juegos/duck-heist/movil/herramientas/version.mjs`, sin número, revisa que todo cuadre, y `movil_prueba.cjs` también: falla si el APK trae otra versión o si el juego cambió después de la última. Si una publicación salió incompleta, se corrige subiendo otra versión, no reusando el número.

La llave (`duck-heist.jks` y `llave.properties`) **nunca va en este repositorio**, que es público. Es distinta a la de Zafo. Sin ella, quienes ya instalaron la app no pueden actualizarla. Su huella está en `public/.well-known/assetlinks.json`; si no coincide con la del APK, la app se abre con la barra del navegador.

Se comprueba con `npm run build && NODE_PATH=$(npm root -g) node tools/movil_prueba.cjs`: qué se publica, la pantalla de instalar en Android, iPhone y computadora, jugar sin internet, que todo lleve el mismo número, los avisos de versión nueva y el botón Atrás. Con `ANDROID_HOME` también revisa la firma y los permisos del APK.
