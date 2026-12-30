# Atraco juntos, de 2 a 4: diseño

Segundo paso del modo cooperativo. El primero fue la prueba de una sala (docs en el commit 9a32129, `src/juntos`).
El dueño pidió: invitar con un código, de dos a cuatro, dureza según cuántos son, cada quien con su cámara, todos en las
mismas salas (no empieza una sala sin todos y si uno cruza se van todos), PC y celular en la misma partida. Aceptó el
reparto en cuatro pasos: prueba, **Atraco completo**, Sin fin, amigos. Las decisiones de diseño están delegadas.

## Qué se va a jugar
- **La sala de espera.** Uno abre y comparte el código o el enlace. Se ve quién está, con su nombre, su pollito y su color.
  Quien abrió escoge la dificultad y empieza desde que hay dos. Con lugar libre se puede entrar a medio atraco.
- **El Atraco de siempre**, los seis pisos y la fuga. Cada quien trae a su compañero de la banda, su ropa y sus mejoras.
- **Puertas.** Cruza uno, cruzan todos. Si alguien tiene algo pendiente en la sala (premio sin tomar, tienda, cambio de arma
  abierto) hay tres segundos de aviso que se cancelan si quien estaba en la puerta se quita. Escalera, pan y calle, igual.
- **Los guardias esperan** a que todos estén adentro.
- **Lo que cae es para todos.** Cada aparato suelta su propio botín: mismas migajas, cada quien su premio y su tienda.
- **Del equipo:** las llaves, la alerta, las puertas abiertas y las salas limpias.
- **Caer.** Un amigo te levanta quedándose junto a ti. Al limpiar la sala o cambiar de sala, te levantas. Pierden si caen todos.
- **El Pan Dorado** lo carga quien lo levanta y solo sus golpes le quitan trozos. Si cae, queda en el piso y lo toma otro.
- **No hay pausa.** El menú, el mapa y el cambio de arma se abren con el juego corriendo atrás.
- **Lo que se queda cada quien:** monedas doradas, lo descubierto en la Colección y los compañeros liberados. La carrera,
  los encargos, los niveles de Se busca y las marcas siguen siendo de quien juega solo.
- **El atraco guardado de quien juega solo no se toca.**

## Cómo está hecho
Tres caminos: un servidor que mueva la partida (habría que pagarlo y mantenerlo), los aparatos calculando lo mismo a la vez
(un navegador distinto redondea distinto y se separan) o **que mande el aparato de quien abrió la sala**. Va el tercero, que ya
quedó probado: cada quien manda en su pollito, en los golpes que recibe y en los que da, y el que abrió manda en los guardias.
- `cable.ts` une a quien abrió con hasta tres. Cada uno habla directo con él; si no se puede, por el servidor (gratis, sin guardar nada).
- `red.ts` parte en pedazos lo grande (un piso entero) y repite lo que no llegue.
- `partida.ts` lleva el atraco. El motor de siempre avisa por `engine.juntos` en los puntos donde algo es de todos.
- Cada sala tiene un número que solo sube; lo que llega de otra sala se tira.
- Quien recarga vuelve a su lugar con lo que traía (sessionStorage). A quien se calla se le espera ocho segundos.
- Sin `engine.juntos`, ni un solo cuadro del juego cambia: lo comprueba `partida_prueba igual` y la huella de los guardados.

## Dureza
Con cada jugador de más: un guardia más por pelea, 40 % más vida en los guardias y 110 % más en los jefes. Se empezó en 30 % y 75 %, pero
medido con jugadores automáticos los jefes salían más fáciles entre varios.

## No entra aquí
Sin fin de varios, lista de amigos (pide cambios en la base de datos y el visto bueno del dueño) y el Diario, que sigue siendo de uno.
