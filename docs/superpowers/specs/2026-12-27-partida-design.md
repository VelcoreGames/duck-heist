# Rediseño de Duck Heist · Etapa 2: la partida

Fecha: 27 de diciembre de 2026
Estado: aprobado por el dueño el 27 de diciembre de 2026
Maquetas: <https://claude.ai/artifact/CDsrH1mNARMuk3zepNbvnB>, página "2. Partida" (privadas, solo las abre el dueño del proyecto)
Etapa anterior: [menús](2026-12-27-menus-guarida-design.md), publicada el 27 de diciembre de 2026

## 1. Qué se quiere y por qué

El dueño pidió rediseñar todo el juego en PC y en celular y dejó el diseño en manos de quien lo construye. Los menús ya están publicados. Sigue lo que se ve **mientras juegas**.

Lo que falla hoy, visto en el juego real:

- En PC hay ocho paneles a la vez. Algunos tapan puertas y casi todos llevan letra diminuta en mayúsculas.
- En celular la sala completa cabe en la pantalla, así que el pollito mide unos 18 px y los botones tapan la esquina donde también hay enemigos.
- Los pisos 1 a 4 usan los mismos muebles pintados de otro color. La pared del fondo está casi vacía.
- Antes de cada jefe sale un expediente de seguridad que no dice cómo ganarle.

La idea: **que se vea el banco, no los paneles.** Lo que antes explicaba un panel ahora lo cuenta la sala, y el panel solo aparece cuando sirve.

## 2. Metas

1. En combate solo se ve lo que se usa para sobrevivir: vida, arma, objeto activo y, si hay, la barra del jefe.
2. Reconocer cada uno de los seis pisos con una captura, sin leer nada.
3. En celular, pollito y enemigos se distinguen a la distancia normal del brazo, y ningún peligro queda escondido sin aviso.
4. Cada presentación dice algo útil y se puede saltar.
5. Las mismas reglas de pantalla en PC y en celular.

### Lo que no es meta de esta etapa

- Cambiar reglas, daño, vida, velocidad, precios, premios, enemigos, armas, jefes o el armado de las salas. Lo que cambie cómo se juega es la etapa 3.
- Nombres nuevos para las armas y ropa nueva para los aspectos: etapa 3.
- La página del juego y sus capturas: etapa 4.
- Los menús, salvo lo que esta etapa necesite para verse igual.

### Lo que lo haría un fracaso aunque funcione

- Que la sala esté tan adornada que se pierda una bala.
- Que en celular te peguen desde donde no ves.
- Que alguien sienta que el juego se volvió más difícil o más fácil.
- Que baje la fluidez en un celular modesto.
- Que haya que esperar una animación para jugar.

## 3. Límites que no se tocan

- Direcciones `/duck-heist`, `/duck-heist-movil` y `/eca`.
- Guardados, cuentas y nube. Un atraco guardado hoy se retoma igual.
- El tamaño de golpe del pollito (radio 6), el de los muebles (`worldProps.ts`), el de los enemigos y el de las balas. Se agranda el dibujo, no el blanco.
- El tamaño de las salas y dónde va cada mueble y cada puerta.
- `dist/` es generado y `main` se publica solo: **nada llega a `main` sin el visto bueno del dueño**, y llega la etapa completa.

## 4. Caminos considerados

### Cámara en celular

| Camino | Qué es | Costo |
|---|---|---|
| Sala completa con personajes más grandes | Como hoy, pero con pollito y enemigos agrandados | Los dibujos crecen y los golpes no: parece que las balas te atraviesan. Los botones siguen tapando la sala |
| **Cámara más cercana que te sigue** | Todo se ve 1.5 veces más grande y la cámara acompaña al pollito | Hay enemigos fuera de cuadro, así que hacen falta flechas que los señalen |
| Cámara que se acerca y se aleja sola | Encuadra siempre a todos los enemigos | El tamaño cambia a cada rato: marea y complica apuntar |

**Elegido: cámara más cercana que te sigue.** En pelea de jefe baja a 1.2 y encuadra a los dos.

### Información en pantalla

| Camino | Qué es | Costo |
|---|---|---|
| Repintar los paneles de hoy | Los mismos ocho con los colores nuevos | Se ve más bonito y estorba igual |
| **Pantalla que respira** | En combate, lo mínimo; con la sala limpia aparecen mapa y migajas; con Tab, todo | Hay que aprender que Tab existe |
| Nada en pantalla | Todo se lee en el pollito y en la sala | La vida y la recarga dejan de ser claras en el peor momento |

**Elegido: pantalla que respira.**

### Con qué se dibuja lo que va encima

Se puede seguir en el lienzo o pasar a HTML como los menús. **Elegido: HTML** con las piezas, letras y colores de la etapa 1. Lo que debe moverse pegado al mundo (anillo de esquive, flechas, mira, telégrafos) se queda en el lienzo.

## 5. La pantalla mientras juegas

### Qué se ve y cuándo

| Elemento | Combate | Sala limpia | Con Tab |
|---|---|---|---|
| Corazones, arriba a la izquierda | Sí | Sí | Sí |
| Arma en la mano y arma guardada | Sí | Sí | Sí |
| Objeto activo y su recarga | Sí | Sí | Sí |
| Barra del jefe, arriba al centro | Con jefe | — | — |
| Mapa chico, migajas y llaves, arriba a la derecha | — | Sí | Sí |
| Objetos que llevas y qué hace cada uno | — | — | Sí |

- **Tab** se mantiene apretada y al soltarla se quita; no pausa. En control es el botón View. En celular no hay equivalente: para eso está la pausa, que ya muestra lo que llevas.
- Las migajas también salen un momento cada vez que ganas o gastas, aunque estés peleando. Las monedas solo cuando ganas una.
- **Se va de la pantalla:** nombre del piso, contador de vida escrito, nombres de las armas, fila de objetos, barra de esquive, "Sala de policías", "Puertas bloqueadas" (lo dicen las puertas al cerrarse) y la línea de controles del pie, que sale solo en el primer atraco.
- El letrero de sala queda para las especiales: tienda, tesoro, camioneta de armas, desafío, elección y jefe.
- **Poca vida** (1 y medio o menos): los corazones laten y el borde se enrojece. Con "Menos movimiento" no laten.
- **Balas y recarga del arma** se leen en la placa del arma, como relleno de la propia placa.
- **Esquive:** un anillo bajo el pollito que se llena mientras recarga y desaparece al estar listo.
- **Alerta:** una sirena chica junto a los corazones, solo desde que hay alerta.
- **Atraco sin fin:** ronda y presión arriba al centro. **Desafío diario:** el sello del día en el mismo lugar. Con jefe, la barra toma ese sitio y ellos se corren a la izquierda, debajo de los corazones.
- Fuga y otros eventos con tiempo: el reloj grande arriba al centro, en rojo.
- Texto de 16 px o más en PC y de 14 px o más en celular, sin mayúsculas sostenidas.
- Si el pollito pasa por debajo de una pieza de la pantalla, esa pieza se vuelve translúcida.

### Objetos, tienda y botones de la sala

- Al acercarte a algo que puedes tomar o comprar sale una **tarjeta de papel junto al objeto**: nombre, qué hace y precio o tecla. Una sola a la vez, la más cercana.
- En la tienda los precios están a la vista en etiquetas. Si no te alcanza, la etiqueta va en rojo y la tarjeta dice "Te faltan 12 migajas".
- El aviso de "objeto descubierto" se junta con esa tarjeta.

### Celular

- Palanca a la izquierda y cuatro botones a la derecha: disparar, objeto activo, esquivar y cambiar de arma, con el borde escalonado de los menús y sin letreros. La palanca es translúcida; al tocarla se marca.
- Cuando hay algo que hacer aparece un quinto botón con la acción escrita ("Comprar", "Abrir", "Tomar"). La tarjeta muestra el precio y no repite la palabra.
- La tarjeta y el mapa no salen a la vez.
- Pausa arriba a la derecha. El mapa chico se toca para abrir el grande.
- Botones de 44 px o más, fuera de muescas y barras del sistema.

## 6. Cámara

**PC.** La sala completa siempre a la vista, como hoy. Cambia que el dibujo llena toda la ventana: donde hoy hay franjas negras ahora sigue la pared del banco.

**Celular.**

- 1.5 veces en combate y en sala limpia; 1.2 contra jefe, encuadrando a pollito y jefe y dejando libre la barra.
- La cámara sigue al pollito con suavidad y se adelanta un poco hacia donde apuntas. Con "Menos movimiento" sigue sin suavizado ni adelanto.
- Se detiene en las paredes, pero deja un margen extra abajo y a los lados: así una esquina de la sala nunca queda atrapada debajo de los botones.
- **Aviso de peligro:** flecha roja en el borde por cada enemigo fuera de cuadro, y más grande y parpadeando si está por disparar. Lo mismo si el enemigo queda debajo de un botón.
- Los ataques que caen en el piso y los tiros que vienen de fuera se dibujan completos al entrar en cuadro; nada nace encima de ti.
- La puntería automática no elige a un enemigo que no se ve si hay otro que sí.

**Las dos.** Temblor de cámara como hoy, con el mismo ajuste. La mira y el toque pasan por la cámara, así que apuntan a lo que se ve.

## 7. El pollito y la sala

**Pollito.** El dibujo crece de 0.55 a 0.74, en PC y en celular. Su golpe sigue igual: que una bala roce la pluma y no lastime es a favor de quien juega. Enemigos y jefes conservan su tamaño de dibujo.

### Los seis pisos

| Piso | Suelo | Pared del fondo | Muebles |
|---|---|---|---|
| 1. Entrada del banco | Mármol claro con rombos, alfombra azul y medallón de pan | Ventanillas con cajeros, letreros, reloj | Cajeros automáticos, filas, plantas |
| 2. Oficinas de seguridad | Loseta gris verdosa gastada | Monitores, cámaras, tablero de avisos, persianas | Escritorios con computadora, sillas, archiveros, garrafón |
| 3. Almacén de pan | Madera con marcas amarillas de carga | Estantes con pan, cajas, cortina metálica | Costales, canastas, charolas, refrigeradores |
| 4. Panadería subterránea | Barro rojo con pasillo de hule | Hornos encendidos, vitrina, utensilios | Botes de harina, mesas de amasar, fregadero, mostrador |
| 5. Bóveda de alta seguridad | Placas de acero con remaches | Cajitas de seguridad, rejas, puerta de bóveda | Lingotes, billetes, trofeos |
| 6. La cámara del Pan Dorado | Mármol azul con oro y alfombra vino | Cortinas, pan en exhibición, retrato del jefe | Vitrinas, joyas, estatuas |

- Se quita la cuadrícula del piso. Un camino lleva a cada puerta, así que las salidas se ven sin leer.
- Los muebles nuevos ocupan **el mismo lugar y el mismo tamaño** que los de hoy. En una misma sala no se repite el mismo mueble en fila: se alternan variantes.
- Las salas especiales también cambian: tienda con alfombra verde y su vendedor, tesoro, camioneta de armas, desafío, elección y arena de jefe.

### La sala reacciona

- Empieza la pelea: las luces bajan un poco, los cajeros se esconden detrás de su cortina, las lámparas de alarma giran.
- Sala limpia: vuelve la luz, los cajeros se asoman y las puertas se abren con su sonido.
- Los tiros dejan marca en la pared, y los papeles y las migajas del piso se mueven al pasar. Es adorno: no estorba ni tapa balas.

**Regla de lectura:** balas, enemigos y peligros siempre contrastan con el piso. Suelo y pared usan tonos medios sin brillo; los tonos vivos se reservan para lo que se mueve o te lastima.

## 8. Presentaciones

**El banco cortado a la mitad.** Un solo dibujo, la fachada y los seis pisos con el elevador, sirve para tres momentos:

| Momento | Qué se ve | Texto | Dura, máximo |
|---|---|---|---|
| Empieza el atraco | La calle de noche y el pollito frente al banco | "Seis pisos hacia abajo. El Pan Dorado está en el último." | 2.3 s |
| Llegas a un piso | El elevador baja y se enciende el piso | "Piso 4 de 6. Panadería subterránea" y una línea | 1.8 s |
| Piso limpio | El piso se apaga con una palomita y el elevador espera | Lo que ganaste en ese piso | 2 s |

Los pisos que ya pasaste quedan apagados y los que faltan se ven en azul, como plano: siempre sabes cuánto falta.

**Jefe.** La presentación pasa en la misma sala: se oscurece, un reflector cae sobre el jefe y la cámara se acerca. Letrero "Jefe del piso 1", nombre y **un consejo**. Al terminar, la cámara regresa y la pelea empieza ahí mismo. Minijefes y subjefes: igual, más corto, con "Te cierra el paso". Las presentaciones dobles muestran los dos nombres y un consejo.

- El consejo tiene que ser cierto. Hay 145 jefes: 131 usan una lista de doce ataques y su consejo sale del **primer ataque que hacen**; los 14 clásicos tienen coreografía propia y llevan un consejo escrito a mano.
- La segunda vez que te topas con el mismo jefe la presentación dura menos de la mitad, como hoy.
- Ninguna dura más que la de hoy.
- Todas se saltan con Espacio, Enter, clic, A en el control o un toque. El toque que salta no dispara.
- Con "Menos movimiento" la imagen aparece quieta en su posición final.

Doce consejos base:

| Ataque | Consejo |
|---|---|
| Abanico | Abre su tiro en abanico: rodéalo, no te le pongas de frente. |
| Anillo | Dispara en círculo: pasa por los huecos en vez de correr hacia atrás. |
| Espiral | Suelta dos anillos que giran al revés: espera el hueco, no corras. |
| Fuego cruzado | Abre dos abanicos, uno a cada lado de ti: no corras hacia ellos. |
| Jaula | Te rodea de fuego: sal por un hueco y no regreses. |
| Minas | Marca círculos alrededor de ti: sal antes de que caigan. |
| Carriles | Bombardea una franja que cruza la sala: aléjate del centro. |
| Embestida | Embiste en línea recta: esquiva de lado, nunca hacia atrás. |
| Refuerzos | Llama refuerzos: acaba primero con ellos. |
| Francotirador | Tira pocas balas, pero muy rápidas: no camines en línea recta. |
| Explosión | Explota y deja fuego a su alrededor: pelea de lejos. |
| Salto | Se esfuma y aparece lejos de ti, ya tirando: búscalo de inmediato. |

## 9. Cómo se construye

Esto lo decide quien construye; se escribe para que el plan parta de algo concreto. La maqueta es desechable: sirvió para ver, y su código no pasa al juego tal cual.

- `src/partida/`: `Hud.tsx` y `hud.css` (pantalla), `Presentaciones.tsx` (atraco, piso, piso limpio, jefe), `camara.ts` (encuadre y conversión entre pantalla y mundo), `consejos.ts`.
- `src/game/sala/`: `paletas.ts`, `suelo.ts`, `pared.ts` y `muebles.ts`. El fondo de cada sala se dibuja una vez y se guarda, como hoy; solo se redibuja lo que se mueve.
- `render.ts` deja de dibujar paneles, barras, minimapa, avisos y presentaciones, y pierde ese código. Conserva mundo, telégrafos, anillo, flechas y mira.
- `App.tsx`: el lienzo ocupa toda la ventana y `toWorld` pasa por la cámara. `TouchControls.tsx` conserva su lógica de dedos y cambia de aspecto.
- La cámara **no entra al motor**: el motor sigue calculando la sala completa, así que nada del juego depende de lo que se ve.
- La pantalla lee del motor diez veces por segundo; vida, recarga y barra del jefe, en cada cuadro y sin pasar por React.

### Orden

1. Cámara y lienzo a ventana completa, con mira y toque.
2. Pantalla de juego en PC y en celular, y retiro de los paneles viejos.
3. Suelos y paredes de los seis pisos y salas especiales.
4. Muebles, pollito y reacciones de la sala.
5. Presentaciones y consejos.
6. Comprobaciones, rendimiento, capturas y README.

Todo se hace en la rama `claude/keen-feynman-aw7la7`.

## 10. Cómo se sabe que quedó

1. `npm run build` termina bien y la revisión de tipos no suma errores a los 36 de hoy.
2. `?auditoria=1` sin fallas en PC y en celular, con 632 comprobaciones o más. Las que miden paneles viejos se cambian por equivalentes de los nuevos.
3. **Se juega igual:** el mismo código de atraco con las mismas teclas da el mismo resultado, cuadro por cuadro, antes y después del cambio.
4. En 667×375, 844×390, 1024×768, 1280×720, 1920×1080 y 2560×1080, en los seis pisos: nada se encima, nada se corta, los corazones no tapan puertas y los botones miden 44 px o más.
5. Tocar o apuntar a un enemigo le apunta a ese enemigo con cualquier acercamiento de cámara, también en las esquinas.
6. En celular, todo enemigo vivo fuera de cuadro tiene su flecha.
7. Los 145 consejos: el ataque que describe el consejo es el primero que hace el jefe, comprobado con el motor.
8. Contraste de balas y enemigos contra el suelo de cada piso, medido.
9. Tiempo por cuadro igual o menor que el de hoy en la sala con más enemigos, medido igual en los dos y con el procesador frenado para imitar un celular modesto.
10. Las revisiones de los menús siguen pasando y un atraco guardado hoy se retoma.
11. Capturas de PC y celular para que el dueño las vea **antes** de pasar a `main`.

Lo que no se puede comprobar desde aquí: un celular y un control de verdad. Queda dicho al entregar.

## 11. Decisiones tomadas por quien diseña

El dueño puede cambiar cualquiera:

1. En combate desaparecen mapa y migajas; vuelven al limpiar la sala o con Tab.
2. Tab sigue sirviendo para ver lo que llevas, pero deja de tapar toda la pantalla y agrega mapa y migajas.
3. En celular ya no se ve la sala completa: se ven más grandes las cosas y las flechas avisan de lo demás.
4. En PC la cámara no se mueve.
5. El pollito se dibuja un tercio más grande sin volverse más fácil de golpear.
6. Los botones del celular no llevan nombre escrito, salvo el de acción.
7. El expediente del jefe se cambia por un consejo de una línea.
8. El nombre del piso solo sale al llegar y en el mapa.
