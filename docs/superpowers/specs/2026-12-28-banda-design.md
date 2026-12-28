# La banda: cuatro compañeros jugables

**Pedido:** "Proponer contenido" y luego "Diseñar La banda". Las decisiones de diseño están delegadas; esta hoja dice
cuáles tomé. No se construye nada hasta que el dueño apruebe el diseño.

## Por qué esto

Todos los atracos empiezan igual: el mismo pollito, 5 corazones, la Pistola cuac y el Cuac de emergencia. Hay 13 armas,
unos 64 objetos y 25 guardias, pero nada cambia desde el primer paso, y después de ganar no queda una razón para volver
a entrar. La banda da cinco comienzos distintos y una meta larga: escapar con los cinco.

## Metas

- Cada compañero se juega distinto desde la primera sala, sin leer instrucciones.
- Se ganan jugando. Quien ya terminó el juego también los tiene que ir a buscar.
- Todo funciona igual en PC y en la app del celular, con los mismos botones de hoy.

## Lo que no es

- No hay tienda, precios ni monedas nuevas. No cambian los precios, premios ni mejoras de hoy.
- No hay disfraces para los compañeros. Los 11 de hoy siguen siendo del pollito.
- No hay dos jugadores a la vez, ni compañeros que te sigan en el atraco.
- Sería un fracaso si alguien pierde su avance, si un compañero deja obsoletos a los demás o si el celular necesita otro
  botón.

## Caminos considerados

1. **Solo cambian los números** (vida, paso, arma). Rápido y sin riesgo, pero a las dos salas todos se sienten iguales.
2. **Una habilidad propia por compañero, sobre los botones que ya existen.** Cada uno cambia una regla que el jugador ya
   conoce: el aparato, el esquive, la comida o las llaves. **Escogido.**
3. **Un botón nuevo de habilidad.** Más vistoso, pero no cabe bien en el celular y obliga a reaprender los controles.

El dueño escogió La banda entre tres contenidos (La banda, Se busca, El segundo golpe). El camino 2 es decisión mía.

## La banda

| | Pollito | Radio | Bolillo | Doña Tupper | Ganzúa |
|---|---|---|---|---|---|
| Quién es | El de hoy | Cotorra con audífonos | Guajolote panadero | Pata abuela | Urraca con boina |
| Corazones | 5 | 5 | 6 | 7 | 4 |
| Paso | 100 % | 100 % | 95 % | 88 % | 108 % |
| Arma inicial | Pistola cuac | Migas mensajeras | Escopeta de migajas | Búmeran de pan | Tostadora táctica |
| Aparato inicial | Cuac de emergencia | Interferencia | Cuac de emergencia | Cuac de emergencia | Cuac de emergencia |
| Lo suyo | Nada: es la vara | Interferencia | Embestida | Para llevar | Mano fina |
| Preso en | Ninguno | Piso 2 | Piso 3 | Piso 4 | Piso 5 |

Las mejoras compradas y la dificultad se suman encima de estos números, igual que hoy con el pollito.

**Ajuste después de medir** (`tools/banda_prueba.cjs vara`, 28 atracos por cabeza). Lo que desbalanceaba no era el
personaje sino su arma: con la misma pistola, los cuatro quedaban cerca del pollito. Por eso el arma de inicio pega
distinto en manos de quien la trae de casa; si se cambia por otra, pega como todos. El resto de la tabla quedó igual.

| | Pollito | Radio | Bolillo | Doña Tupper | Ganzúa |
|---|---|---|---|---|---|
| Fuerza de su arma de inicio | 100 % | 85 % | 175 %, y abre menos | 70 % | 88 % |
| Golpes recibidos contra el pollito, PC / celular | igual | +12 % / +3 % | +7 % / +17 % | −10 % / +1 % | −5 % / −4 % |
| Tiempo de pelea contra el pollito, PC / celular | igual | −12 % / −10 % | −15 % / −8 % | −12 % / −8 % | −2 % / +1 % |

Es el promedio de los seis pisos. Bolillo pelea de cerca: recibe menos en los dos primeros pisos y más en el quinto.

### Interferencia (Radio)

Aparato que solo tiene Radio, con el botón de siempre. Durante 5 segundos se apaga todo lo que lleva enchufe: cámara de
seguridad, cámara móvil, dron policial, torretas y robot cajero. Apagado quiere decir que no ve, no dispara, no camina y
se dibuja en gris con un rayo encima; el daño sí le entra. Durante esos segundos la acompaña su propio dron. Recarga: 12
segundos. A los jefes no los apaga, solo a sus torretas y cámaras. Se puede cambiar por otro aparato como cualquiera, y
no aparece en salas, tiendas ni en la Colección, para no mover el total de quien ya la completó.

### Embestida (Bolillo)

Su esquive es más largo y pega: 12 de daño una vez por guardia, lo empuja y lo deja aturdido segundo y medio. Mientras
embiste, los guardias no lo lastiman al tocarlo, pero las balas sí. Recarga más lento que un esquive (75 cuadros contra
45). A los jefes les hace daño sin aturdirlos, y a los escudos los cansa. Las mejoras y objetos de esquive también le
sirven.

### Para llevar (Doña Tupper)

Con la vida llena, la comida que pisa no se queda en el piso: se guarda en el tupper, hasta tres. Cuando un golpe la deja
en un corazón, se come sola la primera que guardó. Los tres lugares se ven junto a los corazones. Lo guardado pasa de
piso a piso y queda en el atraco guardado.

### Mano fina (Ganzúa)

La primera puerta cerrada de cada piso se abre sin gastar llave, incluida la secreta, que cuesta dos. Mientras le quede,
las puertas cerradas dicen "Gratis con la ganzúa". En el atraco sin fin no hay puertas: ahí escoge entre cuatro premios
en vez de tres.

## Cómo se liberan

- Mientras un compañero siga preso, su piso tiene una sala más: **la celda**, un callejón sin salida, sin llave y marcada
  en el mapa al descubrirla. Adentro hay guardias del piso y una jaula.
- Con la sala limpia, la jaula se abre con el botón de acción. Cuenta en ese momento y para siempre, aunque el atraco se
  pierda después.
- Al salir deja algo útil: Radio enseña el mapa del piso, Bolillo una baguette, Doña Tupper una torta y Ganzúa una llave.
- La celda se agrega al final, con su propio azar. El resto del piso queda idéntico salvo la puerta que lleva a ella, para que un código de atraco
  compartido dé el mismo banco a quien ya liberó a alguien y a quien no.
- No hay celdas en el desafío diario ni en el atraco sin fin.

## Cómo se escogen

- **Guarida.** Los liberados están detrás de la mesa junto al pollito. Tocarlos abre la pantalla "La banda". Sin nadie
  liberado, la guarida se ve como hoy más el letrero "La banda".
- **La banda.** Los cinco de pie, con nombre, corazones, paso, arma y habilidad con una muestra que se mueve. Los presos
  salen en silueta tras las rejas con "Preso en el piso 3 · Almacén de pan". Con "Reducir movimiento" la muestra se queda
  quieta.
- **Plan del atraco.** Arriba dice "Entra Radio" con su dibujo y "Cambiar". Lo mismo antes del atraco sin fin.
- Se recuerda al último escogido. Un atraco guardado sigue con quien lo empezó, sin importar a quién escojas después.
- **Desafío diario.** Cada fecha le toca un compañero, igual para todos, y lo presta aunque siga preso. Empieza al día
  siguiente de publicarse, para no cambiar un desafío a medias. "Pico de cristal" sigue dejando 3 corazones a quien sea.
- **Marca de pan.** Quien escapa con el Pan Dorado en un atraco normal queda con un panecito junto a su nombre. El
  pollito la recibe de entrada si el jugador ya había ganado.

## Guardado y compatibilidad

- Lo nuevo va en su propio cajón del navegador (`duckheist_banda`: liberados, escogido, marcas). La nube ya copia todo lo
  que empieza con `duckheist_`, así que viaja con la cuenta sin tocar el servidor. No va dentro de `duckheist_save` porque
  una pestaña abierta con el juego de antes lo borraría al guardar.
- Sin ese cajón, o si está dañado, se juega con el pollito y nadie liberado. La cuenta con solo compañeros liberados
  cuenta como avance de verdad al comparar celular y nube.
- Los atracos guardados sin compañero siguen con el pollito y conservan su mapa. La celda aparece desde el siguiente piso
  nuevo.
- Rutas, cuentas, precios, premios, Colección y logros quedan igual. "Loco por el pan" y el disfraz dorado se ganan con
  cualquiera.

## PC y app del celular

Los dos usan el mismo juego y se revisan los dos. La app del celular abre la página, así que recibe La banda sin volver a
instalarla. En celular, el tupper cabe junto a los corazones sin tapar los controles y todos los botones nuevos miden lo
mismo que los de hoy.

## Cómo se sabe que quedó bien

- Con el mismo piloto en Normal, ningún compañero supera ni queda abajo del pollito por más de 20 % en golpes recibidos y
  en tiempo por piso. Los números de la tabla se ajustan con esa medida; la idea de cada uno no.
- Pruebas propias para cada habilidad, la celda en 60 mapas por piso, códigos iguales con y sin liberados, guardado
  viejo, guardado dañado, ida y vuelta de la nube y diario prestado.
- Las comprobaciones de hoy siguen pasando, y se juega con los cinco en PC (1280×720) y celular (844×390).
- La página del juego presenta a la banda cuando esté construida.

## Queda a quien construye

Los sonidos de cada uno con lo que ya hay, la forma exacta de la sala de la celda en cada piso, el orden del diario y
cómo se parten las tareas.

## Muestra

Los dibujos y las animaciones son de este diseño, con salas, guardias, armas y pantallas del juego de hoy. Las
animaciones son guiones, no la partida real.
