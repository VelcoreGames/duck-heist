# Se busca: diez niveles para quien ya ganó

**Pedido:** "Proponer contenido", donde salió como segunda idea, y luego "Sigue con Se busca". Las decisiones de diseño
están delegadas; esta hoja dice cuáles tomé. Se construye y se prueba sin publicar: eso se pregunta al final.

## Por qué esto

Quien escapa con el Pan Dorado abre "Loco por el pan" y ahí se acaba el camino: no hay una meta después de ganar. Se busca
da diez, una tras otra, y cada una cambia una regla que el jugador ya conoce. Subir se nota desde la primera sala, no en
un número escondido.

## Metas

- Al ganar se entiende solo qué sigue: tu cara está en un cartel y el banco ofrece una recompensa.
- Cada nivel agrega **una** regla que se dice en una frase. Las anteriores se quedan.
- Cada nivel da un premio que se ve jugando y que no hace el atraco más fácil.
- Igual en PC y en la app del celular, sin botones nuevos durante la partida.

## Lo que no es

- No hay monedas, tienda ni precios nuevos. A quien no entra a Se busca no le cambia nada: ni dificultades, ni precios, ni
  premios, ni mapas, ni el total de la Colección, ni los logros.
- No aplica en el desafío diario ni en el atraco sin fin.
- Sería un fracaso que alguien pierda su avance, que un nivel sea injusto en vez de difícil o que haya que leer una lista
  larga para saber qué cambió.

## Caminos considerados

1. **Diez niveles que solo suben números** (vida y daño de los guardias). Lo más rápido, pero todos se sienten iguales.
2. **Una regla nueva por nivel, acumuladas, sobre Normal.** Cada nivel se siente distinto y se puede medir. **Escogido.**
3. **Reglas sueltas que cada quien prende y apaga.** Más libertad, pero son mil combinaciones que no se pueden medir y una
   pantalla difícil de usar en el celular.

Siempre se juega sobre Normal. Mezclarlo con las cuatro dificultades daría cuarenta combinaciones y nadie sabría cuál
nivel ganó.

## Los diez niveles

| | Nombre | Regla nueva | Recompensa del cartel | Premio |
|---|---|---|---|---|
| 1 | Ya te conocen | Entras con una sirena prendida. | 500 panes | Estela de sirena |
| 2 | Precios de susto | Todas las tiendas cobran 25 % más. | 1,000 | Estela de recibos |
| 3 | Más vigilancia | En cada pelea hay un guardia más. | 2,500 | Estela de migajas |
| 4 | Gente pesada | Salen más guardias de élite. | 5,000 | Estela de insignias |
| 5 | Sin descanso | Bajar de piso ya no te cura. | 10,000 | Estela de vapor |
| 6 | Gatillo fácil | Los guardias disparan más seguido. | 25,000 | Estela de chispas |
| 7 | Un corazón menos | Entras con un corazón menos. | 50,000 | Estela de corazones |
| 8 | Radio abierta | Los refuerzos llegan desde la primera sirena. | 100,000 | Estela de plumas |
| 9 | Salida corta | Con el Pan Dorado tienes 70 segundos para salir. | 250,000 | Estela de relámpagos |
| 10 | Nadie se escapa | Cada jefe llega con dos guardias de élite. | 1,000,000 | Estela dorada |

La recompensa es lo que ofrece el banco por ti: se lee en el cartel y no se cobra. El premio es la **estela**: lo que
dejas atrás al esquivar. Solo cambia cómo se ve; la distancia, los cuadros sin daño y la recarga son los mismos.

## Cómo se abre y cómo se sube

- El nivel 1 se abre junto con "Loco por el pan": al levantar el Pan Dorado por primera vez. Quien ya lo había ganado lo
  encuentra abierto.
- Se sube escapando a la calle con el pan en el nivel más alto que tengas abierto. Se puede volver a jugar cualquiera ya
  ganado.
- El cartel se queda con la cara y la ropa de quien ganó ese nivel. Si después lo ganas con otro, el cartel no cambia.
- La estela se gana en ese momento y queda puesta. Se cambia, o se vuelve a la de siempre, en la misma pantalla.
- Al ganar un nivel queda escogido el siguiente, y el botón del ticket lo dice: "Ir por el nivel 4".

## Dónde se ve

- **Plan del atraco.** Quien ya ganó ve una quinta fila: "Se busca", con el nivel que va y su recompensa. Quien no ha
  ganado ve el plan de hoy. Tocarla abre la pantalla. Escoger cualquier otra dificultad la deja de lado.
- **Pantalla "Se busca".** Los diez carteles en dos renglones: ganados con su retrato, el que sigue en color y los
  cerrados con candado. Al tocar uno se lee su regla nueva y las que ya trae, y a un lado el cartel grande con la
  muestra de su estela. El botón escoge el nivel y regresa al plan.
- **En el banco.** Tus carteles están pegados en la pared de la primera sala de cada piso, con quien esté jugando.
- **Al empezar.** El título dice "Se busca, nivel 3" y su regla nueva.
- **Pausa, atraco guardado, ticket y carrera** dicen "Se busca, nivel 3" donde hoy dicen "Normal".

## Guardado y compatibilidad

- Cajón propio, `duckheist_sebusca`: quién ganó cada nivel (en orden), nivel escogido y estela puesta. La nube copia todo
  lo que empieza con `duckheist_`, así que viaja con la cuenta sin tocar el servidor. Tener niveles ganados cuenta como
  avance al comparar celular y nube.
- Sin el cajón, o si está dañado, no hay nivel escogido y se juega como hoy.
- El atraco guardado recuerda su nivel. Los de antes siguen sin nivel.
- Un código de atraco da el mismo banco en cualquier nivel.
- Lo ganado en Se busca cuenta en los récords de Normal, porque es Normal con más reglas.

## PC y app del celular

Los dos usan el mismo juego y se revisan los dos, 1280×720 y 844×390. La app abre la página, así que lo recibe sin volver
a instalarse. En el celular la quinta fila cabe sin que ninguna mida menos de 44 puntos.

## Cómo se sabe que quedó bien

- El mismo piloto juega los mismos atracos en Normal, en cada nivel y en las otras dificultades. Los golpes recibidos no
  bajan al subir de nivel, el nivel 5 queda cerca de Difícil y el 10 no pasa de un cuarto más que "Loco por el pan". Si no
  da, se ajustan los números de la tabla, no la idea de cada nivel.
- Prueba propia por regla, por el guardado (nuevo, viejo, dañado, dos ventanas) y por el avance; en nivel 0 las huellas de
  la partida de hoy no cambian.
- Cada botón nuevo se prueba con teclado, control, ratón y dedo, y las comprobaciones de hoy siguen pasando.

## Queda a quien construye

El dibujo de cada estela y del cartel, en qué lugar de la pared va y cómo se acomoda la pantalla en cada tamaño.
