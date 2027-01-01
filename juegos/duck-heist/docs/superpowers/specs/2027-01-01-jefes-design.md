# Jefes épicos: los cinco estilos dentro del juego

Pedido (1 de enero de 2027): «Están buenos todos, pueden ser distintos con sus animaciones y patrones, agrega todos». Se construyen los cinco estilos de la propuesta y se reparten entre jefes, subjefes y minijefes. Cada estilo se mueve y ataca a su manera. Los guardias normales no se tocan: al terminar se entregan cinco propuestas para ellos.

## Qué cambia para quien juega

- Cada jefe se ve grande y armado por piezas: pies, torso, brazos, cabeza, arma, capa. Camina, se prepara, pega, salta, se cansa, cambia de fase y cae con su propio movimiento.
- Los ataques se ven venir: el piso marca dónde va a pegar y el cuerpo hace la seña antes. Ya no comparten la misma docena de ráfagas.
- Cada estilo tiene un momento en que queda abierto y cada golpe vale la mitad más.

| Estilo | Cómo pelea | Qué le pasa | Cuándo queda abierto |
|---|---|---|---|
| Pesos pesados | Pisotón con olas de polvo, mazazo que raja el piso, salto, hombrazo, avienta cosas, llama a su gente | Pierde el sombrero y luego el saco | Si el hombrazo topa con la pared y después del salto |
| Guardia de Acero | Tajo, estocada larga, lluvia de lanzas, muro que avanza, molinete, escudo al frente | Se le caen hombreras, capa y casco; al final se ve quién era | Después del molinete y de la estocada fallada |
| Máquinas de guerra | Ráfaga que barre, misiles, láser que gira, garra, arrolla dejando fuego, drones | Cañón, garra y motor se rompen y cada uno quita un ataque; los jefes grandes terminan a pie | Al romperle una pieza |
| Maldición del Pan | Zarpazo, grietas que arden, masa caliente, manos del piso, aparece a tu lado, te jala | Las grietas brillan más con cada fase | Al jalar enseña el pecho encendido |
| Rudos del ring | Pose, plancha desde las cuerdas, rebote, silla, estrellas, relevo | Pierde la capa; al vencerlo se le cae la máscara | Si la plancha falla |

El Gran Jefe del Banco pasa por tres formas: la bóveda que camina, a pie, y la maldición del Pan. Los cuatro jefes del tren conservan sus ataques (maletas, boleto, campanas, palancas) y estrenan cuerpo.

## Variedad

149 jefes: 48 mini, 48 sub, 48 de piso, 4 del tren y el final. Cada uno tiene en `src/jefes/estilos.ts` su estilo, cabeza (16), sombrero, arma y cuerpo; los colores salen de los que ya tenía. En cada piso hay dos de cada estilo por nivel. Los ataques salen de la lista de su estilo según su nivel: mini 3, sub 4, jefe 5 o 6; su arma decide con cuál empieza y qué tira.

## Medidas

Alto a la vista: mini 88, sub 112, jefe 150, final 168. Lo que pisa (caja de choque y de contacto): 30, 38, 48 y 54. Los tiros le pegan a todo el cuerpo, no solo a los pies. Ninguno sube tanto que se le corte la cabeza. Si te tapa, se hace transparente.

## Cómo está hecho

- `taller.ts`: las figuras con luz de la propuesta, sobre `ImageData`, recortadas y guardadas por jefe.
- `dibujo/*.ts`: un armador por estilo. Entrega capas con su eje.
- `gesto.ts`: pose según `q.gesto` y `q.gestoK`. Es función pura: con amigos se ve igual en todos los aparatos.
- `pelea.ts` + `ataques/*.ts`: la máquina de estados que ya usan los jefes del tren (`hace`, `turno`, `ManosJefe`).
- `peligro.ts`: lo que pega en el piso (`c.acto.golpes`): círculo, raya, arco, ola, rayo y muro. Cada aparato revisa a su propio pollito.
- `pinta.ts`: avisos en el piso, cuerpo, destellos y las piezas que se caen.

## Reglas que no se rompen

Vida, premios, códigos del banco, Diario y Sin fin siguen iguales; el reparto de jefes por piso no cambia. Los guardados viejos abren: las piezas que ya no existen se cambian por las nuevas. Funciona en PC, celular y app, y de 1 a 4 jugadores.

## Dureza

Medida de hoy con `tools/jefes_prueba.cjs` (golpes por pelea, mismo piloto): Fácil 0.5 / 1.7 / 6.3; Normal 0.9 / 2.9 / 11.2; Loco 2.1 / 6.4 / 21.1 (mini / sub / jefe). En celular, Normal 0.8 / 3.1 / 10.5. Meta: quedar a menos de 15 % en cada nivel y dificultad, y sin pasarse de 15 % en lo que tarda.
