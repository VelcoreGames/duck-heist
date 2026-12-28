# La página del juego

**Pedido:** "Quiero que reestructures todo el juego, menus, imagenes, toooodo […] el juego en pc y movil", y ahora "Empezar
la página". Es la etapa 4, después de menús, partida y Atraco, que ya están publicados. Las decisiones de diseño están
delegadas; esta hoja dice cuáles tomé.

**Para verlo:** láminas en el Diseño "Rediseño de Duck Heist", hoja "4. Página", y un boceto que se puede tocar, "Boceto de la
página de Duck Heist". Los dos son privados. El boceto se tira: la página se construye de nuevo sobre `sitio/index.html`.

## Por qué

La página anuncia un juego que ya no existe. Hoy en `velcoregames.com`:

- Las trece armas salen con nombres de armas de verdad ("Pistola 9 mm", "Fusil 7.62"). En el juego son de panadería.
- El video, la captura de celular y las imágenes para compartir son de la versión vieja.
- El pollito sale sin antifaz y los pisos, con guardias que ya no viven ahí.
- No dice nada de lo que más distingue al juego: la fuga con el Pan Dorado, las sirenas, las salas y los disfraces.

Quien llega decide en segundos si juega. Debe ver el juego de verdad y entender el chiste: entras, bajas seis pisos, te
llevas el pan y sales corriendo.

## Metas

1. Que todo lo que se ve y se lee de Duck Heist sea el juego publicado.
2. Que la página cuente un atraco completo de arriba abajo, y que se pueda tocar.
3. Que se vea igual de bien en computadora y en celular, y que en celular el botón de instalar esté a la mano.
4. Que no se vuelva a quedar vieja sin que nadie se entere.

## Lo que no es meta

- Cambiar el juego, sus precios, premios o partidas guardadas.
- Rediseñar Me Debes Una, ECA, Estudio o Contacto. Se quedan como están.
- Una tienda, comentarios de jugadores o cifras. No hay testimonios ni números que no salgan del juego.

## Lo que lo haría un fracaso

- Que tarde en abrir o se trabe en un celular modesto por tener tantas escenas.
- Que algo se mueva para quien pidió menos movimiento.
- Que se rompa una dirección que la gente ya usa o un enlace ya compartido.

## Límites que no se tocan

- Direcciones: `/`, `/duck-heist`, `/duck-heist-movil`, `/eca`, `/me-debes-una/`, `?instalar` y las anclas `#duck-heist`,
  `#controles` y `#armas`.
- La barra, el orden de la página, español e inglés, tema claro y oscuro, y las reglas de `sitio/` del README: HTML
  estático, sin fuentes ni programas de fuera.
- Archivos cambiados llevan nombre nuevo, porque el sitio los guarda mucho tiempo. Los viejos se quedan servidos.
- Se publica en `main` solo con un sí nuevo.

## Caminos considerados

| | Qué es | A favor | En contra |
|---|---|---|---|
| A | Corregir textos, dibujos y video sobre la página de hoy | Lo más barato; deja de mentir | Sigue sin contar la fuga, las sirenas ni las salas, y se ve de otro mundo que el juego |
| **B** | **Rehacer la parte de Duck Heist con el mundo del juego y dejar el resto** | Cuenta el atraco, se siente como el juego y no mueve direcciones | Más escenas que cuidar en celular |
| C | Página aparte para el juego | Espacio libre para todo | Otra dirección que mantener, parte en dos los enlaces y lo que Google ya conoce |

Va **B**.

## Cómo queda, de arriba abajo

**Portada.** Mismo título, botones y carteles. El cartel de Duck Heist lleva al pollito con antifaz y paliacate. El mini atraco
usa el piso 1 nuevo, sus guardias y las armas de panadería. Junto a las migajas hay cinco sirenas: cada 10 migajas se prende
una y entra otro guardia. Con las cinco prendidas aparece el Pan Dorado; tomarlo es el final, con el botón de jugar.

**1. El tablero.** Un corcho como el de la guarida. A un lado, un papel con el logo, de qué va y "Jugar ahora"; al otro, el
video de una fuga real; abajo, tres notas unidas con hilo rojo: entras, bajas, corres. En celular el video va primero y
debajo de "Jugar ahora" está "Instalar en el celular".

**2. "Seis pisos para abajo".** El edificio de lado a lado, un piso por franja, con su decoración, sus muebles, sus guardias y su
jefe. El pollito baja al ritmo de la página y tumba a los que se encuentra. El piso donde va está encendido; los otros,
en penumbra. En el sexto toma el Pan Dorado.

**3. "Y ahora, para afuera".** La página se pone roja. El pollito corre con el pan a la espalda por los cinco pisos, con reloj,
rebanadas y "Faltan tres pisos", hasta la camioneta de la panadería. Se repite solo.

**4. "Trece armas de panadería".** Un estante y un cuarto de pruebas con cuatro guardias. Cada arma hace ahí lo mismo que en el
juego: los patitos rebotan, el búmeran regresa, el láser frena, el huevo deja charco, las migas buscan. La tarjeta trae el
nombre, la descripción, lo especial, las cuatro barras y el ruido, tal como los da el juego. La que escojas se va también
al mini atraco.

**5. "Haz ruido y verás".** Cinco sirenas que se tocan. Cada una cambia el letrero y llegan más guardias a la escena. Tocar la
última prendida la apaga.

**6. "Ningún atraco sale igual".** Las cuarenta y ocho salas dibujadas como planos, y tres datos: 17 combinaciones, desafío
diario y atraco sin fin.

**7. "Once maneras de disfrazarse".** Los once aspectos en el armario, con su nombre.

**8. Cómo se juega.** En computadora, las teclas que se encienden al presionarlas, la captura de celular y el código QR. En
celular se voltea: primero la captura con "Jugar ahora" e "Instalar en el celular", y no salen teclas ni QR.

**El pie.** La misma persecución, con los dibujos nuevos.

## Cómo se ve

- Los colores, la letra de título (Jersey 15) y los papeles con borde de tinta son los de los menús. Sin esquinas redondas
  dentro de Duck Heist. El texto corrido sigue en Roboto.
- Oscuro: noche `#1d1026` con crema `#fff3d8`. Claro: crema con tinta `#3a1d1a`. La fuga es roja en los dos.
- Los rótulos de los pisos van en papel, nunca sobre el dibujo directo, para que se lean.

## Datos que no se quedan viejos

- Nombres, textos, barras y ruido de las armas, guardias por piso, niveles de alerta, planos y aspectos salen del código del
  juego con un generador, junto con los dibujos. No se copian a mano.
- Una revisión compara lo que dice la página con el juego y falla si algo no cuadra. Se corre con las demás.
- El generador de hoy usa Python y aquí no corre; se reemplaza por uno de Node con el mismo papel.
- La versión en inglés de esos textos se escribe a mano, y la revisión falla si falta alguno.

## Movimiento y peso

- Solo se anima la escena que está en pantalla. Las demás están quietas, y todas se detienen al cambiar de pestaña.
- Con "menos movimiento" activado, cada escena es una imagen fija que se entiende: el pollito a media fuga, los guardias en
  su lugar. Las armas y las sirenas se pueden escoger igual.
- El video no se descarga hasta que se acerca, tiene botón de pausa y no lleva sonido.
- Todo el arte nuevo pesa unos 60 KB; el video, menos de 2 MB. Meta en un celular modesto: 50 cuadros por segundo o más en
  cada escena.

## También cambia

- Imágenes para compartir (`/`, `/duck-heist`, `/duck-heist-movil`), sus títulos y descripciones, y la ficha para Google.
- El README de `sitio/` con el generador nuevo.

## Cómo se comprueba

- Computadora, tableta y celular; claro y oscuro; español e inglés; solo con teclado; con menos movimiento.
- Las trece armas y las cinco sirenas, una por una. El mini atraco se gana y se vuelve a empezar.
- Nada se sale de la pantalla a 360 px. Contraste de los textos de 4.5 a 1 o más.
- Todas las direcciones y anclas de "Límites" responden, y el juego en PC y en la app del celular abre desde los botones.

## Mis decisiones

- "Rebanadas" en la página para los cinco trozos del pan; el juego los dibuja igual.
- En celular el edificio enseña un guardia y el jefe por piso, no cuatro: con más, se enciman.
- La alerta va después de las armas porque lo que la prende es el ruido de las armas.

## Queda a quien construye

Los tiempos exactos de cada animación, el acomodo en tableta y qué trozo de video se usa, mientras sea una fuga real del juego
publicado y empiece ya corriendo.
