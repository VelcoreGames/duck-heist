# Rediseño de Duck Heist · Etapa 3: el Atraco

Fecha: 28 de diciembre de 2026
Estado: en construcción en la rama de trabajo. El dueño pidió seguir con él; falta su visto bueno para publicar
Maquetas: <https://claude.ai/artifact/CDsrH1mNARMuk3zepNbvnB>, página "3. Atraco" (privadas, solo las abre el dueño del proyecto)
Etapas anteriores: [menús](2026-12-27-menus-guarida-design.md) y [partida](2026-12-27-partida-design.md), publicadas

## 1. Qué se quiere y por qué

El dueño pidió rediseñar todo el juego en PC y en celular y dejó el diseño en manos de quien lo construye. Los menús y la pantalla de juego ya están. Falta lo que haces mientras juegas: armas, guardias, alerta y el final. El alcance quedó aprobado en la etapa 1: "Alerta que importe, fuga con el Pan Dorado, armas distintas y con nombre de panadería, guardias nuevos en pisos 5 y 6, ropa real en los aspectos".

Lo que falla hoy, visto en el código y midiendo 30 atracos con el juego de verdad:

- **No te llevas el Pan Dorado.** Le ganas al último jefe, bajas una escalera más y sale el ticket. El pan que da nombre al atraco nunca aparece y no hay escape.
- **Las trece armas son la misma.** Todas tiran una bala recta; cambian el daño y la velocidad. Se llaman "Fusil 7.62" o "Subfusil 9 mm" en un juego de panaderías.
- **Las combinaciones no cumplen.** Casi todas las 17 solo enseñan su nombre. "Tres rebotes adicionales" no rebota nada.
- **La alerta no se entiende.** Al terminar cada piso va en 18, 45, 73, 97, 100 y 100 de 100, juegues como juegues. No se puede bajar de verdad y casi no se nota qué cambia.
- **Los pisos 5 y 6 no traen a nadie nuevo.** Repiten las listas del piso 4. Cinco guardias dibujados nunca salen en el atraco.
- **Los aspectos son pintura.** Prometen traje, sombrero y corona, y solo cambian el color del pollito. El más caro cuesta 750 monedas.

La idea: **que el atraco se cuente jugando.** Entras callado, te descubren, agarras el pan y corres.

## 2. Metas

1. Con los ojos cerrados a los números, dos armas distintas se juegan distinto.
2. Saber siempre qué tan buscado estás, por qué subió y cómo bajarlo.
3. Que el final del atraco sea el mejor momento del atraco.
4. Que cada piso tenga guardias que obliguen a jugar diferente.
5. Que el pollito traiga puesto lo que compraste.

### Lo que no es meta de esta etapa

- Rediseñar los 145 jefes, agregar pisos, objetos o monedas nuevas.
- Cambiar precios, premios totales o el costo de las mejoras.
- La página del juego y sus capturas: etapa 4. El sonido nuevo se limita a la sirena y al paso de la fuga.

### Lo que lo haría un fracaso aunque funcione

- Que alguien pierda un atraco, una compra o una moneda al actualizar.
- Que el arma favorita de alguien se sienta más débil sin razón.
- Que la alerta castigue por jugar normal.
- Que la fuga se sienta injusta: perder todo en el último minuto por un reloj.
- Que un guardia nuevo parezca un error: que no se entienda por qué no le haces daño.

## 3. Límites que no se tocan

- Direcciones `/duck-heist`, `/duck-heist-movil` y `/eca`.
- Guardados, cuentas y nube. Los identificadores de armas, objetos, guardias y aspectos **no cambian**: solo cambian nombre, dibujo y comportamiento.
- Un atraco guardado con la versión publicada se retoma donde iba, aunque estuviera en la última sala.
- Precios de aspectos y mejoras. Ganar el atraco sigue dando 100 monedas en total.
- Vida, daño y velocidad de los guardias que ya salen.
- El tamaño de golpe del pollito y el de los muebles.
- La pantalla de la etapa 2. Solo cambian la sirena, que ahora son cinco, y el reloj, que ya existía, para la fuga.
- `main` se publica solo: **nada llega a `main` sin el visto bueno del dueño**, y llega la etapa completa.

## 4. Caminos considerados

### Qué tanto cambiar

| Camino | Qué es | Costo |
|---|---|---|
| Ajustar lo que hay | Nombres nuevos, otros números y los dibujos | Barato y sin riesgo, pero se sigue jugando igual |
| **Reglas nuevas sobre el motor de hoy** | El motor ya sabe regresar, rebotar, perseguir, explotar, cargar y dejar charcos, y hoy no lo usa. Se prende eso y se agregan piezas chicas para alerta y fuga | Hay que medir para no desbalancear |
| Motor nuevo de pelea | Rehacer balas, guardias y salas desde cero | Rompe guardados y el Atraco sin fin, y meses de detalles ya arreglados |

**Elegido: reglas nuevas sobre el motor de hoy.** Es donde más cambia el juego por lo que cuesta.

### La alerta

| Camino | Qué es | Costo |
|---|---|---|
| Quitarla | Un número menos | Se pierde la razón para jugar callado |
| **Cinco sirenas** | El mismo número de 0 a 100, enseñado como cinco niveles con una consecuencia cada uno | Hay que decir bien cada consecuencia |
| Sigilo completo | Conos de vista, esconderse, distraer | Es otro juego; en salas de una pantalla no hay dónde esconderse |

**Elegido: cinco sirenas.**

### El final

| Camino | Qué es | Costo |
|---|---|---|
| Solo agarrar el pan | El pan aparece y ganas | Bonito, pero sin tensión |
| **Fuga corta de cinco salas** | Subes por el banco con el pan a la espalda y un reloj | Se puede perder después de ganarle al jefe; por eso la mitad del premio se asegura antes |
| Regresar los seis pisos completos | La fuga dura lo que un piso | Demasiado larga al final de media hora de juego |

**Elegido: fuga corta.**

## 5. La fuga con el Pan Dorado

**El pan.** Al caer el jefe del piso 6 ya no sale la escalera: aparece el **Pan Dorado** en un pedestal con luz. También sale, como hoy, el premio del jefe. La tarjeta dice "Al levantarlo se cierra el banco. Tienes minuto y medio para salir con él." Puedes curarte, cambiar de arma y agarrarlo cuando quieras. La comida que hoy se llama "Pan dorado" (la que cura todo) pasa a llamarse "Pan de fiesta" para que no se confundan; hace lo mismo.

**Al agarrarlo.** Te llevas **50 monedas** y se abre lo que hoy abre ganar (el aspecto dorado y la dificultad Loco por el pan). Suena la sirena, el piso se tiñe de rojo, las cinco sirenas se prenden y el pollito carga el pan en la espalda.

**La ruta.** Cinco salas en línea, una por piso, de la 5 a la 1: Bóveda, Panadería, Bodega, Oficinas y Vestíbulo. Cada una con el suelo, los muebles y los guardias de su piso. Entras por un lado, sales por el otro y **las puertas nunca se cierran**: se puede pelear o correr. Una flecha marca la salida.

**El reloj.** 90 segundos, arriba al centro, con "Sal del banco" y los pisos que faltan. Atravesar las cinco salas corriendo toma unos 20 y cuesta entre tres y siete golpes; pelear en todas no cabe en los 90. En Fácil son 120.

**Si se acaba,** no pierdes: entran dos guardias cada cinco segundos por la puerta de atrás hasta que salgas o te atrapen.

**El pan se rompe.** Tiene cinco trozos y cada golpe que te quita vida le tumba uno. No cambia el premio: el ticket lleva el sello "Pan entero", "Pan mordido" o "Puras migajas".

**La calle.** Sales por la puerta del banco, la camioneta de la panadería espera y se oyen las patrullas. "Te llevaste el Pan Dorado", el tiempo que sobró y cómo llegó el pan. Ahí caen las **otras 50 monedas** y cuenta como victoria.

**Si te atrapan en la fuga** el ticket dice "Te atraparon con el pan en las manos". Conservas las primeras 50 monedas y lo que se abrió.

**Dónde pasa.** En el atraco normal y en el Desafío diario. En el diario, como hoy, ganar no da las 100 monedas; los puntos por ganar se dan al salir. El Atraco sin fin no tiene fuga.

## 6. Las armas

Los identificadores se quedan. "Ruido" dice cuánto sube la alerta. La fuerza se mide contra la de hoy.

| Hoy | Ahora | Qué hace | Ruido |
|---|---|---|---|
| Pistola 9 mm (`quack_blaster`) | **Pistola Cuac** | Tiro recto. Cada sexto tiro es un graznido que empuja | Normal |
| Escopeta 12 ga (`breadcrumb_shotgun`) | **Escopeta de migajas** | Ocho migajas en abanico; de cerca avienta contra la pared | Escandalosa |
| Subfusil 9 mm (`feather_gun`) | **Metralleta de plumas** | Muy rápida; caliente, se abre el tiro | Normal |
| Carabina 5.56 (`bread_boomerang`) | **Búmeran de pan** | Va, regresa a donde estés y pega de ida y de vuelta. Máximo dos en el aire | Callada |
| Fusil 7.62 (`rubber_duck_cannon`) | **Cañón de patitos** | Rebota tres veces y pega más en cada rebote | Normal |
| Lanzagranadas 40 mm (`baguette_launcher`) | **Lanzabaguettes** | Explota en área | Escandalosa |
| Ametralladora ligera 5.56 (`quack_laser`) | **Láser Cuac** | Rayo sin pausa que hace lento; se calienta | Normal |
| Revólver .357 (`golden_egg_revolver`) | **Revólver de huevos de oro** | Mantener el tiro afina y sube el golpe; si derriba, suelta migajas | Normal |
| Pistola .45 suprimida (`tactical_toaster`) | **Tostadora táctica** | Dos panes tostados en paralelo | Callada |
| DMR 7.62 (`egg_cannon`) | **Cañón de huevos** | Al romperse deja un charco donde los guardias resbalan | Normal |
| Fusil cerrojo .308 (`baguette_sniper`) | **Baguette de precisión** | Atraviesa a todos los de la fila; mantener afina | Escandalosa |
| Rifle pesado .50 (`plasma_baker`) | **Horno de plasma** | Mantener hace crecer la bola; deja el piso ardiendo | Escandalosa |
| PDW 5.7 (`homing_crumbs`) | **Migas mensajeras** | Buscan solas al guardia más cercano | Callada |

- **Fuerza:** contra un guardia que se mueve, cada arma queda a ±15 % de su daño por segundo de hoy. Las que piden más trabajo (Búmeran, Horno, Baguette de precisión, Revólver) pueden llegar a +25 % si se usan bien.
- Contra jefes se mide aparte: rebotar, atravesar o explotar no puede matar a un jefe más de 20 % más rápido que hoy.
- **Cada bala se reconoce por su dibujo.** Las tuyas son claras y las de los guardias siguen con aro rojo o azul.
- El charco y el fuego propios no te lastiman.
- **Las 17 combinaciones hacen lo que dice su texto.** Si un texto promete algo que rompe el balance se cambia el número, no se deja sin efecto.
- El nombre y el dibujo cambian solos en menús, tienda, colección y ticket, que ya los leen del juego.

## 7. La alerta

El número de 0 a 100 se queda. Cada 20 puntos prenden una sirena junto a los corazones.

| Sirenas | Nombre | Qué cambia |
|---|---|---|
| 0 | Tranquilo | Al entrar a una sala tardan un segundo en darse cuenta |
| 1 | Sospechan | Lo normal |
| 2 | Te buscan | Un guardia más por pelea |
| 3 | Llegan refuerzos | A media pelea entran dos más por una puerta, con aviso |
| 4 | Unidades especiales | Los refuerzos son antidisturbios, granaderos o K9 |
| 5 | Banco cerrado | Además, hay una pareja de ronda en salas que ya limpiaste; las puertas siguen abiertas |

Al prenderse o apagarse una sirena sale un letrero con su nombre y qué cambia. Solo la primera vez en cada atraco lleva la explicación completa.

**Qué la sube** (valores ya medidos): bajar de piso +18; una paloma que termina su aviso +12; una cámara que te ve +6; usar un arma escandalosa en una pelea +1.5, una vez por pelea; sala con alarma +3, como hoy.

**Qué la baja:** tirar las cámaras de la sala −6; interrogar a un guardia −10; sobornar en la tienda −15 a cambio de migajas, desde dos sirenas y una vez por tienda; limpiar una sala sin que te toquen −1. Credencial falsa sigue haciendo que suba más lento.

**La paloma con radio.** Al ver una pelea se queda quieta, saca el radio y se llena una barra de cuatro segundos sobre su cabeza. Si la tumbas o la golpeas antes, no avisa. Sale "Una paloma da el aviso". En celular, si está fuera de cuadro, su flecha lleva el radio.

**Lo que ganas:** 10 % más de migajas por sirena en cada pelea y mejor suerte en cofres. Con una sirena caen las de hoy. Nunca da monedas.

**A qué debe llegar,** medido con 30 atracos por estilo: callado, 1 o 2 sirenas al final; normal, 3; escandaloso, 5. Con juego normal el total de guardias por piso queda a ±10 % del de hoy.

Un guardado viejo conserva su número. El Atraco sin fin sigue con su presión y no usa sirenas.

## 8. Los guardias

Cada piso tiene su gente. Las listas de pelea se rehacen por piso, con el mismo peso total que hoy.

| Piso | Salen | Novedad |
|---|---|---|
| 1. Vestíbulo | Policía pato, policía rápido, paloma con radio | Vuelve el **policía con porra** |
| 2. Oficinas | Antidisturbios, dron, francotirador | Vuelve la **cámara móvil** |
| 3. Bodega | Ganso guardia, rosquilla rodante, K9, policía escopeta | — |
| 4. Panadería | Cuernito malvado, torreta tostadora, médico | Vuelve el **policía granadero** |
| 5. Bóveda | Acompañan los de arriba | **Caja fuerte andante** y **gemelos láser**; vuelven el **robot cajero** y la **torreta del banco** |
| 6. Pan Dorado | Capitán, gallina banquera | **Guardia real** y **cisne de gala** |

Desde el piso 2 puede salir alguno de los anteriores, pero al menos la mitad de cada pelea es de su piso.

- **Caja fuerte andante.** Cerrada, las balas rebotan con chispas y sonido de metal. Cada tres segundos se abre para escupir monedas; abierta recibe el doble. Se le ve el oro adentro: ahí es cuando hay que darle. Las explosiones le hacen la mitad aunque esté cerrada.
- **Gemelos láser.** Dos aparatos unidos por un rayo que cruza la sala despacio. El rayo avisa medio segundo antes de prenderse. Si tumbas a uno, el otro se apaga.
- **Guardia real.** Camina de frente y su alabarda desvía lo que le llega por delante. Hay que darle por los lados o por atrás: esquivar a través de él, rebotar o el búmeran de regreso.
- **Cisne de gala.** No persigue: cruza la sala en curvas y al girar suelta un abanico de cinco plumas. Tiene poca vida, es difícil de atinar.

Los cuatro entran a la Colección y al Atraco sin fin desde la ronda 12. Ninguno necesita un arma en especial: con la Pistola Cuac se les gana a todos.

## 9. La ropa

Los once aspectos llevan ropa dibujada en las ocho direcciones y en cada paso: ladrón con antifaz; gánster con sombrero de fieltro y traje a rayas; presidiario con gorro y uniforme; panadero con gorro alto; ejecutivo con traje y lentes; rosa con mohicana y chamarra; ninja; infiltrado con gorra y placa; pirata con sombrero y parche; dorado con pluma roja; rey con corona y capa de armiño.

- Se sigue viendo un pollito: la cara es amarilla, salvo rosa, dorado y rey, que cambian de plumaje.
- Se ve en la partida, el Armario, el elevador, la fuga y el ticket.
- No cambia el golpe ni la velocidad. Los precios se quedan y quien ya los compró los recibe vestidos.

## 10. Cómo se construye

Esto lo decide quien construye; se escribe para que el plan parta de algo concreto. La maqueta es desechable: su código no pasa al juego tal cual.

- `src/atraco/`: `alerta.ts` (niveles, sumas y restas, letreros), `radio.ts`, `fuga.ts` (mapa de cinco salas, reloj, trozos, final), `armas.ts` (lo que hace cada bala al nacer, volar y pegar), `combos.ts`, `guardias.ts` (los cuatro nuevos y las listas por piso). `engine.ts` los llama y pierde lo que reemplazan.
- **La fuga es un mapa más**, con `floorIndex` 5 y un campo `piso` por sala que solo cambia el aspecto y la lista de guardias. Así el guardado sigue siendo válido. El guardado agrega `fuga` (tiempo, trozos, si ya se pagó); si falta, no hay fuga.
- **Guardados en la última sala:** al cargar, si el jefe del piso 6 ya cayó y hay escalera, se cambia por el pedestal del pan.
- La ropa sale de `tools/ropa_gen.py`, que genera los datos como los demás dibujos del juego. Los guardias y armas, de `tools/enemigos_gen.py` y `tools/armas_gen.py`.
- `drawDuckSkin` y los menús pintan la ropa con la misma función.

### Orden

0. Medir el juego publicado: daño por arma contra guardias y jefes, guardias por piso, alerta, tiempo por piso y migajas. Es la vara para todo lo demás.
1. Armas y balas, con su balance.
2. Combinaciones.
3. Alerta, paloma con radio y refuerzos.
4. Guardias por piso y los cuatro nuevos.
5. Fuga y final.
6. Ropa.
7. Comprobaciones, balance completo, capturas y README.

Todo se hace en la rama `claude/keen-feynman-aw7la7`.

## 11. Cómo se sabe que quedó

1. `npm run build` termina bien y la revisión de tipos no suma errores a los 33 de hoy.
2. `?auditoria=1` sin fallas en PC y en celular. Las comprobaciones de menús y partida siguen pasando.
3. Un atraco guardado con la versión publicada se retoma en cada piso, en la sala del último jefe antes y después de ganarle, y a media fuga con la versión nueva.
4. Cada arma dentro de su margen de fuerza, medida contra la de hoy.
5. Las 17 combinaciones: una prueba por cada una que falla si se quita el efecto que promete su texto.
6. Treinta atracos simulados por estilo llegan a las sirenas de la sección 7 y no se apartan del total de guardias, tiempo y migajas de hoy en más de 10 % (jugando normal).
7. La fuga se puede ganar a pie sin disparar en menos de 60 segundos, y siempre hay camino libre en las cinco salas.
8. Las 100 monedas se pagan una sola vez aunque cierres, recargues o retomes entre el pan y la calle.
9. A los cuatro guardias nuevos se les gana con la Pistola Cuac, y ninguno se atora en muebles ni puertas.
10. Los once aspectos en ocho direcciones y cinco pasos: la ropa no flota ni se corta, y se distinguen a tamaño de celular.
11. Tiempo por cuadro igual o menor que el de hoy en la sala más llena, con el procesador frenado.
12. Capturas y un atraco completo grabado en PC y celular para que el dueño los vea **antes** de pasar a `main`.

Lo que no se puede comprobar desde aquí: un celular y un control de verdad, y si divierte. Eso lo dice quien juega.

## 12. Decisiones tomadas por quien diseña

El dueño puede cambiar cualquiera:

1. El premio de 100 monedas se parte: 50 al agarrar el pan y 50 al salir.
2. Lo que hoy se abre al ganar se abre al agarrar el pan, no al salir.
3. Cuando se acaba el reloj no pierdes; se llena de guardias.
4. Romper el pan no quita monedas, solo cambia el sello del ticket.
5. La alerta alta también da algo: más migajas.
6. Las armas pierden sus nombres reales por completo.
7. El Pato ladrón estrena antifaz.
8. La fuga también pasa en el Desafío diario. El día que se publique, los puntos de ese día mezclan las dos versiones.
9. El Atraco sin fin recibe armas, combinaciones, ropa y guardias nuevos (desde la ronda 12), pero ni sirenas ni fuga.
