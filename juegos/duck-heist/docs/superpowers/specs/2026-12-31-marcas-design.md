# Marcas entre amigos · Diseño

Fecha: 31 de diciembre de 2026. Estado: **aprobado**, en construcción.

## Pedido

El dueño lo escribió así: «Diseñar Marcas entre amigos y me gusta que el dayle salga una tabla de puntos». Se le había
propuesto como ver los récords de tus amigos y tratar de ganarles. El centro es la **tabla de puntos del Desafío diario**.
Va en PC y en la app del celular. Las decisiones de diseño están delegadas.

**Dos cosas esperan su permiso aparte:** cambiar la base de datos publicada y publicar el juego.

## Por qué el Diario

Es el único modo donde comparar es justo: ese día todos juegan el mismo banco, con las mismas tres reglas, el mismo compañero y
sin mejoras. Hoy eso no se nota, porque cada quien ve solo sus propios puntos.

## Metas

1. Abrir el Diario y ver en un segundo en qué lugar vas y a quién le puedes ganar.
2. Enterarte de que te pasaron, para que quieras volver a intentarlo ese mismo día.
3. Ver los demás récords de un amigo y poder ir por ellos desde ahí.
4. Que quien no tiene cuenta o amigos no pierda nada de lo que ya tiene.

## Lo que no es

- No es una tabla mundial. Los puntos los calcula cada aparato, y entre desconocidos ganaría quien hiciera trampa.
- No da monedas, ropa ni ningún otro premio. Las medallas del Diario siguen pagando lo mismo.
- No cambia los puntos, el banco ni las reglas del Diario.
- No manda avisos con el juego cerrado.
- No guarda marcas de las partidas con amigos: hoy tampoco cuentan como récord.

## Caminos considerados

1. **Una pantalla nueva de récords en el menú.** Junta todo, pero nadie la abriría justo después de jugar, y el inicio ya está lleno.
2. **La tabla dentro del Diario, y los demás récords con cada amigo (escogido).** Lo ves donde lo vas a usar.
3. **Meter las marcas en Carrera.** Carrera es de lo tuyo; mezclarla con otros la complica.

## La tabla del Diario

El Diario tiene dos hojas: **La tabla** y **Reglas y medallas**. La segunda es todo lo que la pantalla tiene hoy, igual.

- **Renglones:** lugar, pollito con la ropa que trae, nombre, piso al que llegó (en PC), medalla y puntos. El tuyo va resaltado y
  dice «Tú».
- **Arriba:** «Vas en segundo lugar» y «A 3,840 puntos de Mariana». En primero dice cuánto le llevas al segundo. Del lugar once en
  adelante, «Vas en el lugar 14».
- **Abajo:** quién no ha jugado hoy, en un solo renglón. Si son más de tres: «Hoy no han jugado Caro, Memo y 5 más».
- **Al lado:** los tres primeros parados en cajas de pan, y el botón de jugar de siempre.
- Si no caben, la lista se desliza y tu renglón se queda a la vista.
- Tocar un renglón abre el cara a cara con esa persona.

Reglas:

- Cuenta tu **mejor intento** del día. Los intentos siguen siendo los que quieras.
- Empate: va arriba quien lo hizo primero.
- El día es la fecha del banco que jugaste, no la hora. Con amigos en otro país la tabla sigue siendo del mismo banco.
- **Cada quien ve su propia tabla:** tú y tus amigos. En la de Mariana están los suyos, así que ahí ella puede ir en otro lugar.
- **El pan de ayer:** quien quedó en primero ayer lleva ese letrero junto a su nombre todo el día. Hace falta que ayer hayan
  jugado dos o más de tu tabla.
- Se abre en La tabla. Sin cuenta o sin amigos, en Reglas y medallas.

### Un arreglo que hace falta

Hoy, si empiezas un intento antes de la medianoche y acabas después, los puntos se apuntan al día nuevo aunque jugaste el banco de
ayer (`finalizeDaily` cambia de día antes de guardar). En una tabla eso sería injusto. Quedan en el día en que empezó el intento,
con su medalla y su racha.

## Cuando no hay con quién comparar

| Situación | Qué se ve en La tabla |
|---|---|
| Sin cuenta | Tu renglón, los lugares vacíos y «Crear cuenta» |
| Con cuenta, sin amigos | Tu renglón, los lugares vacíos y «Agregar amigos» |
| Nadie ha jugado hoy | «Nadie ha jugado hoy. Te toca abrir.» y quién tiene el pan de ayer |
| Tú no has jugado | Los demás en su lugar y tu renglón al final, sin puntos |
| Sin señal | Lo último que se supo y «Sin señal. Así iba hace un rato.» |

## Te enteras

- **Al terminar un intento:** el ticket trae tres renglones: quien va arriba, tú y quien va abajo, con «Subiste al segundo lugar» y a
  quién pasaste. Si no subiste, cuánto te faltó. Si la respuesta tarda, el ticket sale sin esperarla y los renglones se ponen después.
- **En el inicio:** la tarjeta del Diario dice «Vas en segundo de 5» o «Mariana te pasó», con el punto rojo. En el celular, «Te
  pasaron». Sin jugar hoy: «3 amigos ya jugaron». El punto se quita al abrir la tabla.
- **Durante el intento:** junto a tus puntos, a quién sigues: «Mariana lleva 17,420». Al pasar a todos, «Vas en primero». Cambia solo
  si la diferencia pasa de 100 puntos, para que no brinque cuando te pegan.

## Cara a cara

Se abre tocando a alguien en la tabla o en Con amigos. Muestra tu marca y la suya:

| Marca | Con qué se compara |
|---|---|
| Diario de hoy | Puntos |
| Sin fin | Ronda más lejana |
| Se busca | Nivel más alto ganado |
| Banco | Mejor tiempo |
| Tren | Mejor tiempo |

- En Sin fin, Banco y Tren se compara la dificultad más alta que tengan **los dos**. Si no coinciden, la más alta del otro.
- Quien va ganando sale en dorado. Arriba, el total: «Vas ganando 3 a 2». Lo que nadie ha hecho no sale.
- Al escoger un renglón, a un lado dice cuánto falta, y **Ir por su marca** abre ese modo ya puesto: dificultad, nivel y lugar.

En **Sin fin**, al pasar la ronda de un amigo en esa dificultad sale un letrero: «Pasaste a Mariana». Una vez por amigo en cada
partida.

## Qué ven los demás

Tu nombre de usuario, tu ropa, tus puntos y piso del Diario, y las cinco marcas. Solo tus amigos aceptados. Si quitas a alguien, los
dos dejan de verse en ese momento. Con amigos lo dice: «Tus amigos ven dónde andas y tus marcas».

## Cómo está hecho

- **Base:** dos tablas cerradas a acceso directo, como las de amigos.
  - `vg_marcas`: persona, día, puntos, piso y cuándo. Una fila por persona y día. Al guardar se borran las tuyas de más de 14 días.
  - `vg_records`: persona, ronda de Sin fin por dificultad, nivel de Se busca y tiempos de banco y tren por dificultad.
- **Funciones**, solo con sesión y siempre sobre quien la abrió:
  - `vg_marcas_ver(dia)`: tú y tus amigos con sus puntos de ese día, sus demás récords y quién ganó el día anterior.
  - `vg_marcas_poner(dia, puntos, piso, records)`: guarda lo mejor y regresa la misma tabla, para que el ticket no pregunte dos veces.
    Mandarlo dos veces no cambia nada. Sin `dia`, solo los récords.
- **Topes:** día entre anteayer y mañana (la señal pudo volver tarde y en otro huso), piso del 1 al 6, hasta 99,999 puntos y 999
  rondas, tiempos de un minuto para arriba y 60 guardados por hora. Esto para los números absurdos, no a quien sepa programar. Por eso es entre amigos y sin premios.
- **Juego:** `src/marcas/` con el estado, los textos y sus piezas. Pregunta al abrir el Diario y cada 20 segundos ahí, cada minuto en el
  inicio y al terminar un intento. Nunca con la ventana escondida ni sin cuenta.
- **Sin señal:** la marca se queda en el aparato y se manda al volver. El récord de siempre sigue en su lugar y en la nube.
- **Con la misma cuenta en PC y celular** es un solo renglón, con lo mejor de los dos.
- **Si la base no tiene las funciones**, La tabla muestra solo tu renglón y nada más cambia. Así se puede publicar en cualquier orden.

## PC y app

Las mismas pantallas en las dos. En PC las hojas cambian con Q y E, o LB y RB; en el celular se tocan. El renglón en el celular no
lleva el piso. En Reglas y medallas del celular se quita la línea de «Te faltan…» para que quepan las tres reglas. Va en la versión 1.3
del juego y de la app, junto con los tres textos que ya esperan.

## Cómo se comprueba

- Base en una copia aparte: permisos, topes, empates, cambio de día, amistad quitada y dos cuentas que no se conocen.
- Dos navegadores con cuentas distintas, uno PC y otro celular: jugar, pasar, ser pasado, perder la señal y recuperarla.
- Todas las situaciones de la tabla de arriba, en las revisiones de menús de PC, celular y app, con nombres de 20 letras y 100 amigos.
- El Diario da los mismos puntos, banco y medallas que antes. El intento que cruza la medianoche queda en su día.

## Orden de construcción

1. Base de datos, probada aparte.
2. La tabla en el Diario y sus situaciones.
3. Ticket, inicio y partida.
4. Cara a cara y letrero de Sin fin.
5. Comprobar todo, versión 1.3 y novedad en la página.
