# Salas con forma propia y pulido del Atraco

**Pedido:** "Por el momento así, mejor continua mejorando el juego." El Atraco se queda sin publicar en la rama de
trabajo y el juego se sigue mejorando ahí. Las decisiones de diseño están delegadas; esta hoja dice cuáles tomé.

## Por qué esto

Medido en 60 pisos de cada uno (`generateMap`, semillas `SALA0` a `SALA59`):

| Piso | Salas de pelea | Distribuciones distintas | Salas vecinas idénticas | Muebles en el centro |
|---|---|---|---|---|
| 1 | 12.4 | 2.4 | 65 % | 0 % |
| 2 a 6 | 12.4 | 3 | 30 a 35 % | 0 a 25 % |

Un atraco completo cruza unas 74 salas de pelea y solo ve 18 distribuciones, casi todas con los muebles pegados a la
pared. No hay dónde cubrirse ni nada que rodear, así que todas las peleas se juegan igual. Además, en los videos del
Atraco se vieron tres cosas chicas: el consejo de cambiar de arma vuelve cada 10 segundos en celular, disparar de frente
a un escudo no sirve nunca y llena la pantalla de "Bloqueo", y con el mismo piloto se reciben entre 20 y 45 % menos
golpes por piso que en el juego publicado.

## Qué cambia

1. **Cuarenta y ocho salas nuevas, ocho por piso.** Cada piso tiene las suyas, con sus muebles: filas y ventanillas en la
   entrada, cubículos en la oficina, pasillos de estantes en el almacén, islas de cocina en la panadería, montones de oro
   en la bóveda, galerías en el salón. Cada una propone una pelea distinta: pasillos, islas, diagonales, una mitad abierta
   y otra cerrada. Pueden salir volteadas.
2. **No se repiten.** En un piso no vuelve a salir una distribución hasta que salieron las ocho, y dos salas vecinas
   nunca tienen la misma.
3. **Los guardias rodean.** Hoy un guardia que choca con un mueble se queda empujándolo. Con más muebles eso sería
   regalar la pelea: van a buscar el camino hasta ti.
4. **El celular apunta a quien sí puede pegarle.** La ayuda para apuntar prefiere a los guardias sin un mueble en medio.
5. **Los escudos ceden.** Los tiros de frente no quitan vida, pero cansan el escudo; cuando no aguanta más, el guardia lo
   baja un momento. Rodearlo sigue siendo lo más rápido. El letrero "Bloqueo" sale una vez, no diez encimadas.
6. **Los consejos no insisten.** El de cambiar de arma sale dos veces por atraco como mucho y nunca a media pelea.
7. **La dureza vuelve a su lugar.** En Normal, cada piso pega más que el anterior y ninguno queda en peleas de a dos.
   Cambió al medir: la idea era quedar a 15 % de los golpes del juego publicado, pero ahí una cuarta parte venía de los
   antidisturbios que de frente no se podían vencer (casi la mitad en el piso 6). Eso no era dureza, era un atorón, y no se
   repone. Queda en 1.6, 3.4, 11.8, 13.4, 15.3 y 26 golpes por piso (publicado: 2.9, 7.6, 16.2, 18.5, 22.8 y 31.4):
   en total, 28 % menos.
8. **El pollito libra las esquinas.** Salió al ver jugar al piloto: caminando por la orilla del pasillo, un mueble lo paraba
   en seco por dos píxeles. Detrás de los muebles
   era peor: en uno de cada diez huecos ninguna dirección sostenida lo sacaba. Ahora, si solo roza la esquina, se desliza,
   y de todos esos huecos sale; de frente un mueble lo sigue deteniendo.

## Reglas de las salas

- El pasillo en cruz (de puerta a puerta) y el centro quedan libres siempre: se puede cruzar corriendo, también en la fuga.
- Desde cualquier hueco se llega a cualquier otro. Nada queda encerrado.
- Cada sala tiene entre 10 y 34 muebles, y al menos cuatro lejos de las paredes.
- Se dibujan para la sala de PC (19 columnas) y se acomodan a otros anchos (de 15 a 41) moviendo cada grupo entero, sin
  separarlo.
- Solo usan muebles que ya tienen dibujo.
- Salas de jefe, subjefe y minijefe siguen con el centro despejado, como hoy.
- Un atraco guardado conserva sus salas. Las distribuciones viejas se quedan en el código para eso.

## Maneras que consideré

- **Generar salas al azar con reglas.** Variedad infinita, pero sin intención: es lo que hacen las salas que se sienten
  iguales. Descartada.
- **Reusar las 28 distribuciones viejas que ya no salen.** Barata, pero son iguales para todos los pisos y usan muebles que
  no tienen dibujo nuevo. Descartada.
- **Dibujar las salas a mano, piso por piso.** Es la elegida: cada piso se reconoce también por cómo se pelea en él.

## Fuera de esta vuelta

El atraco sin fin (su arena sigue abierta), la música y la página del juego.

## Cómo se comprueba

Una parte nueva en la revisión del Atraco (`salas`), en PC y celular; las revisiones de siempre; el piloto midiendo golpes,
tiempo y salas atoradas contra el juego publicado; y una lámina de las cuarenta y ocho salas revisada a ojo.
