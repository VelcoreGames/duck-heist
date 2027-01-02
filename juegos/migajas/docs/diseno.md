# Migajas: cómo está pensado

Supervivencia y construcción vista desde arriba. Eres maestro o maestra de panadería; tu socio Don Rancio te durmió con una copa, se llevó la masa madre de tu familia y te dejó en una isla. El tono es adulto: gente con pasado, humor seco, amor de verdad. Nada explícito.

## De dónde parte
- **Duck Heist** pone la forma de trabajar: motor sin pantalla (misma semilla y mismas órdenes, mismo juego), dibujo que solo lee, menús de verdad en la página, cada aparato habla solo de sus controles, pruebas que juegan.
- **Minecraft visto desde arriba**: todo lo que ves se tala, se pica o se recoge, y tu base se arma casilla por casilla. Lo que pones se puede quitar y regresa entero.
- **The Survivalists**: los changos te siguen, te defienden y trabajan. Aquí, solo cuando se los mandas.
- **Terraria**: tu panadero va por un lado y tus mapas por otro. Lo que traes encima viaja contigo, también al mapa de un amigo.

## Panaderos y mapas
| | Panadero | Mapa |
|---|---|---|
| Guarda | nombre, aspecto, vida, hambre, mochila, herramientas | la semilla, lo construido en cada isla, lo navegado, dónde quedó el barco, cofres, changos, pistas, planos, día y clima, y cómo va cada quien con la gente del pueblo (`lazos`) |
| Se usa | en cualquier mapa | con cualquier panadero |

Una partida con nombre es un mapa. Hasta cuatro personas en el mismo mapa: quien lo abre lo mueve (`red/`), los demás entran con un código.

## Siempre en horizontal
Se juega en horizontal, en la computadora y en el celular. La app de Android abre de lado; en el navegador de un celular de pie sale «Gira tu celular», tapa todo y la partida espera (`piezas/Gira.tsx`). Todo lo del celular se diseña y se prueba a 844×390 y a 740×320.

## Tu personaje
Hombre o mujer, piel, complexión, peinado, color de pelo, ojos, barba, ropa, color, gorro y mandil (`motor/aspecto.ts`). Se elige al crear al panadero y se cambia en la pausa. Los panaderos de la 0.1.0 solo traían piel, pelo y ropa: lo demás se completa solo, y nadie pierde el suyo.

## El mar
Cada mapa es un archipiélago que sale de su semilla (`motor/carta.ts`): dónde queda cada isla, su forma (redonda, larga, de luna, doble, atolón o rota), su nombre, su clima y qué tan brava es. Siempre hay de siete a nueve, más el Puerto del Traidor. Dos islas del mismo mar nunca comparten clima. La primera siempre es mansa; la del cobre queda a media distancia y la del hierro, lejos.

La semilla es un número o una frase, sin que importen las mayúsculas (`semillaEscrita`). Se ve en la pausa, se escribe en «Mapa nuevo» y también puede llegar en la dirección: `/migajas/?semilla=1808`.

Un mapa es idéntico en todos los aparatos, aunque cada navegador saque senos y ángulos con otro último decimal: lo que sale de la semilla solo usa `seno`, `coseno`, `largo` y `acomoda`, de `motor/azar.ts`. Lo cuidan `pruebas/iguales.test.ts` y la escena `iguales`.

**Navegar** es tiempo real en un mapa aparte, de 320 casillas por lado (`motor/` y `pinta/`, igual que tierra). Una isla de 96 casillas mide 16 en el mar. El viento ayuda o estorba, los arrecifes golpean, la tormenta también. Hay cardúmenes, restos a la deriva y cada día son otros. Se desembarca en cualquier playa.

**La carta** se dibuja con lo que navegas. Si tocas una isla que ya viste, el barco va solo; cualquier toque al timón lo detiene.

**La bruma** es el límite del mundo. A 134 casillas del centro empieza, a 156 es un muro. Entre más adentro, menos se ve y menos se oye, y la corriente te regresa hasta que el barco da la vuelta. No quita vida. Ahí se esconde el Puerto del Traidor hasta que juntas las tres hojas.

Los mapas de antes de la 0.3.0 (`gen` 1) conservan sus cuatro islas casilla por casilla, con su clima de siempre, y el mar les agrega las nuevas alrededor.

## Los climas
Diez, en `motor/biomas.ts`. Cada uno cambia el suelo, los árboles, la luz, el sonido, los jabalíes y lo que se da.

| Clima | Lo que se da | Su pan | Cuidado con |
|---|---|---|---|
| Bosque | bayas, encinos | | |
| Bosque de sakuras | pétalos | Bollo de cerezo: Con encanto, 2 min | |
| Bosque de otoño | calabazas | Pan de calabaza: llena 75 y cura 50 | |
| Selva tropical | plátano por todos lados | | |
| Sabana | mucho trigo | | |
| Sierra | roca y cobre | | |
| Desierto | tunas y cobre | Pan de tuna: Fresco, 2.5 min | de día el calor da más hambre |
| Pantano | hongos que alumbran | Pan de hongos: Sigiloso, 75 s | el lodo frena |
| Tierra nevada | piñones y cobre | Pan de piñón: Recio, 90 s | de noche el frío quita vida; el hielo se cruza a pie |
| Volcán | chiles y hierro | Pan de chile: Enchilado, 90 s | la lava no se cruza |

Cada receta se aprende al juntar por primera vez lo que lleva. Empiezas siempre en bosque, sakuras, otoño, selva o sabana.

## Los pueblos
Hay tres: uno de pescadores en la isla donde despiertas, uno de mineros en la del cobre y uno de herreros en la del hierro. Las demás islas están solas. En los pueblos no se construye ni se quita nada, y los jabalíes no entran.

**Todo sale de la semilla** (`motor/aldeas.ts`): cómo se llama el pueblo, cuántas casas tiene y dónde, quién vive ahí y qué se trae con sus vecinos. Son de once a dieciséis personas por mapa, con nombre, cara, estatura, edad, modo de ser, oficio y horario: salen, trabajan, van a la plaza, a la cantina y a dormir.

| De dónde sale | Archivo |
|---|---|
| Nombres de gente, de pueblos y de cantinas | `motor/nombres.ts` |
| Los veinte oficios: cómo visten, dónde trabajan, qué muebles llevan a su casa, qué les gusta | `motor/oficios.ts` |
| Lo que cuentan de su trabajo, de su vida y de sus vecinos | `motor/chambas.ts`, `motor/vidas.ts` |
| Los modos de ser: cómo saludan, cómo coquetean, cómo se enojan | `motor/temples.ts` |
| El plano: plaza, caminos, casas por dentro y lugares de trabajo | `motor/trazos.ts` |

Tres reglas que no se rompen:
- **La casa va con quien vive ahí.** El tamaño sale de cuántos viven y de cuánto ganan; los muebles, de su oficio. Quien cose tiene telares, quien cura tiene frascos. Afuera está donde trabaja: el muelle, la mina, el huerto, el faro.
- **Lo que hace falta para avanzar siempre está.** En la isla del cobre se consigue cobre por pan, y en la del hierro, hierro; lo demás del trueque cambia.
- **Nadie queda encerrado ni encimado.** `pruebas/pueblos.test.ts` recorre muchas semillas y revisa que cada quien llegue a su cama, a su trabajo y a la plaza.

Dónde está cada quien sale de la hora y de la semilla, así que con amigos no hay que mandarlo por la red.

El pelo de los vecinos es de color natural. Desde la 0.3.5 (`gen` 4), muy de vez en cuando alguien lo trae teñido: cerca de tres de cada diez mapas tienen a alguien así, y lo platica (`tenido` en `motor/aldeas.ts`).

Cada mapa dice de qué versión es (`gen`, en `motor/carta.ts`). Los de antes de la 0.3.3 conservan a su gente de siempre (Inés, Tomás y los demás, en `motor/vecinos.ts` y `motor/charlas.ts`) y sus tres pueblos de plano fijo (`motor/pueblo.ts`). En los de la 0.1.0 esos pueblos aparecieron solos, sin tocar lo que ya se construyó.

### Ligar
De ocho a diez están solteros en cada mapa. Todos tienen al menos 25 años y aceptan a hombres y mujeres.

| Paso | Qué pide | Qué da |
|---|---|---|
| Platicar | Una vez al día | Depende de lo que contestes |
| Darle algo | Una vez al día | Le encanta, le gusta, le da igual o lo odia |
| Coquetear | 2 corazones, una vez al día | Con sinceridad, atrevimiento o humor; a cada quien le llega uno y le cae mal otro |
| Andar | 5 corazones y un ramo | Besos, y saludos de pareja |
| Comprometerse | 8 corazones y un anillo de perla | |
| Casarse | Una cama bajo techo, de día | Se muda contigo, te ayuda cada mañana y sale en el final |

Si andas con alguien y le coqueteas a otra persona, se entera: hay que dar la cara, y puede perdonar o terminar. Las reglas están en `motor/amores.ts`.

## Reglas que el encargo no fijaba
- Si mueres con cofre despiertas a su lado: pierdes la mochila, tus herramientas se quedan. Sin cofre se acaba la partida: el mapa se pierde y el panadero empieza de cero.
- Con amigos y sin cofre, mientras quede alguien de pie regresas a la playa sin mochila. Si caen todos, se acaba la partida.
- Un cuarto cerrado con pared, puerta y piso se techa solo. Eso es "bajo techo".
- Las puertas se abren solas para los panaderos y sus changos, no para los jabalíes.
- Los planos y las pistas son del mapa: los aprovecha todo el que esté ahí.
- Hecho el barco, siempre hay uno en la orilla de la isla donde estés: nadie se queda varado. Si caes en el mar cuenta como caer en la isla de donde saliste.
- Ya con la receta recuperada, cada horneada da dos.
- Don Rancio tiene 80 de vida; con amigos, 48 más por cada uno.

## Los changos
Un chango se hace tu amigo por 3 plátanos. Sin orden va contigo y te defiende, pero no trabaja. Se le manda con el botón del chango (en la PC, también con R), que solo sale si tienes alguno en esa isla y trae encima el dibujo de lo que están haciendo.

| Orden | Qué hace |
|---|---|
| Sígueme | Va contigo y te defiende. Es como empiezan todos |
| Ayúdame | Hace lo mismo que tú: si talas, tala; si picas, pica; si cosechas, cosecha |
| Quédate aquí | Cuida ese lugar de los jabalíes. No sube al barco ni se va contigo, hasta que le digas otra cosa |
| Tala, Pica piedra, Recoge | Trabaja en lo que haya cerca de ti, a siete casillas, y lo que saca va a tu mochila |

Con varios, se le manda a uno o a todos. La orden se guarda con el mapa (`Criatura.orden`), y con amigos cada quien manda a los suyos. En una isla no hay dos con el mismo nombre al nacer.

## Los menús
Todas las ventanas se arman igual, con las piezas de `piezas/Piezas.tsx`:

- `Hoja` es el marco: el título arriba y cerrar en la esquina. En la PC las grandes miden lo mismo; en el celular ocupan toda la pantalla.
- `Riel` son las secciones, a la izquierda y siempre a la vista.
- En medio se escoge (`Loseta`), y nunca se hace nada con solo escoger. La excepción son las órdenes a los changos: picar la orden ya la da, porque se usa a cada rato y siempre se puede cambiar.
- `Detalle` es la ficha de lo escogido, a la derecha. El botón dorado, que es lo principal de esa ventana, queda siempre en la misma esquina: la del pulgar. Lo que tienes y lo que pide se lee junto («12/8»).
- En el celular, todo lo que se toca mide al menos 44 puntos y ninguna letra baja de 11.5. Si algo no cabe, se desliza y la orilla se desvanece.
- En una tableta se usan las ventanas de la computadora con letras del tamaño del celular (`piezas/medida.ts`).
- Con una ventana abierta, los avisos salen arriba, para no tapar los botones.

Los ajustes viven en `gustos.ts` y solo sale lo de ese aparato: teclado y ratón en la PC; tamaño de botones, mano y vibración en el celular; pantalla completa donde existe. Las escenas `ajustes`, `ventanas` e `inicio` de `pruebas/navegador.cjs` (y sus versiones `_cel` y `_app`) tocan cada botón y revisan que cada ajuste haga lo que dice.

## Partes
| Carpeta | Qué hace |
|---|---|
| `src/motor/` | El juego entero sin pantalla: mundo, tiempo, criaturas, órdenes. Nada de aquí toca la página |
| `src/pinta/` | Todo el arte, hecho por código |
| `src/partida/` | Una partida en pantalla: cámara, controles, indicadores y paneles |
| `src/menus/` | Inicio, mapas, panaderos, amigos, ajustes |
| `src/red/` | Jugar con amigos |
| `src/nube/` | Cuenta de Velcore Games y guardado con nombre |
| `src/sonido/` | Efectos y música |
| `pruebas/` | Motor, y el juego en un navegador de verdad |

## El dibujo
Una casilla mide 48 puntos (en la 0.1.0 eran 24). Todo sale de código: `pinta/lienzo.ts` dibuja manchas, tubos y rayas con luz de arriba a la izquierda y una rampa de color por material; `materiales.ts` hace tablas, sillares y tejas; `gente.ts` dibuja a cualquier persona desde su aspecto, y `retrato.ts` la misma persona de cerca, con gestos. La gente mide 64 puntos desde la 0.3.1, un 30 % menos que antes: la cabeza y lo ancho son los de siempre y solo se acortan el torso y las piernas (`Bajito` y `BAJA`, en `gente.ts`). Lo que va a la altura de la cabeza, como los nombres o los corazones, se mide con `BAJA`. Desde la 0.3.2 todo lo demás va a su medida: los muebles llegan a la cintura o al pecho, una puerta deja pasar a una persona sin gorro, un chango llega al pecho y un jabalí al hombro. Los muebles, las plantas y los árboles se encogen con `encoge` (`lienzo.ts`), que quita renglones y columnas enteras para no borrar el punto; los animales se dibujan chicos desde el trazo (`Menor`, en `animales.ts`); lo que se junta con su vecino, como paredes, barras y cercas, solo cambia de alto, y las armas usan `MANO` (`mano.ts`). Es puro dibujo: las reglas, los choques y los mapas guardados no cambian. Lo que se agregue después se dibuja a esta medida. Las pláticas suben la cámara para que se vea a los dos.

## Queda para después, a propósito
Oficios y niveles de los changos, habilidades del panadero, mejoras del barco, más muebles y armas, y cuevas.
