# Rediseño de Duck Heist · Etapa 1: menús (la guarida)

Fecha: 27 de diciembre de 2026
Estado: aprobado por el dueño el 27 de diciembre de 2026
Maquetas: <https://claude.ai/artifact/CDsrH1mNARMuk3zepNbvnB> (privadas, solo las abre el dueño del proyecto)

## 1. Qué se quiere y por qué

El dueño pidió rediseñar todo el juego (menús, imágenes, partida) en PC y en celular, y dejó el diseño en manos de quien lo construye. Aprobó la dirección propuesta y pidió empezar por los menús.

El problema de hoy: los menús parecen el tablero de un sistema de seguridad (fondo azul oscuro, tarjetas, letra diminuta en mayúsculas) y no cuentan el chiste del juego, que es un pollito robando pan. Además hay dos juegos de menús distintos: PC los dibuja dentro del lienzo del juego y el celular tiene los suyos en HTML, y cinco pantallas del celular siguen siendo las de PC encogidas.

La idea: **el menú es la trastienda de la panadería donde el pollito planea el golpe.** Cada parte del menú es un objeto del cuarto. Lo cálido es la guarida, lo azul es el banco y lo rojo es la persecución.

### Etapas del rediseño completo

| Etapa | Contenido | Documento |
|---|---|---|
| **1. Menús** | Todo lo que se ve cuando no estás disparando, más las imágenes de esas pantallas | Este |
| 2. Partida | Menos paneles, cámara más cercana en celular, salas con más vida, tamaño del pollito, presentaciones de piso y de jefe | Después |
| 3. Atraco | Alerta que importe, fuga con el Pan Dorado, armas distintas y con nombre de panadería, guardias nuevos en pisos 5 y 6, ropa real en los aspectos | Después |
| 4. Página del juego | Capturas y textos nuevos en `sitio/` | Después |

## 2. Metas

1. Entrar al juego y entender de un vistazo que es una panadería que planea un robo.
2. De abrir el juego a estar en el banco: dos decisiones como máximo (Planear, Entrar).
3. Un solo juego de menús para PC y celular, con el mismo contenido y dos acomodos.
4. Todo se lee sin acercarse: texto de 16 px o más en PC y de 14 px o más en celular.
5. Todo se puede usar con ratón, teclado, control de consola y dedos.
6. Que cada texto diga qué pasa, en español de México y sin mayúsculas sostenidas.

### Lo que no es meta de esta etapa

- Cambiar reglas, precios, premios, enemigos, armas u objetos.
- Cambiar lo que se ve mientras disparas (corazones, minimapa, botones táctiles, avisos de sala). Es la etapa 2. Durante un tiempo convivirán menús nuevos con partida actual.
- Cambiar las presentaciones animadas (entrada al atraco, entrada a piso, piso limpio, entrada de jefe). Etapa 2.
- Cambiar nombres de armas. Los menús leen el nombre desde el juego, así que en la etapa 3 cambian solos.
- Traducir a inglés. El juego hoy solo está en español.
- `velcoregames.com`, `/eca` y Me Debes Una.

### Lo que lo haría un fracaso aunque funcione

- Que el dibujo estorbe: que cueste encontrar un botón porque "está bonito".
- Que alguien pierda monedas, aspectos, récords o su atraco guardado.
- Que tarde más en abrir que hoy.
- Que PC y celular se vuelvan a separar en dos diseños.

## 3. Límites que no se tocan

- Direcciones `/duck-heist`, `/duck-heist-movil` y `/eca`.
- Formato y claves de guardado (`localStorage` y nube), cuentas de Supabase y toda la lógica de `src/cloud/`.
- Los estados del motor (`GameState`) y las funciones que ya hacen el trabajo: comprar, equipar, iniciar, retomar, confirmar, reasignar teclas.
- Las comprobaciones automáticas (`?auditoria=1`, hoy 634 aprobadas en PC y en celular). Las que miden el menú viejo se reemplazan por equivalentes del nuevo; ninguna se quita sin reemplazo.
- `dist/` es generado. `main` se publica solo, así que **nada llega a `main` sin el visto bueno del dueño**, y llega la etapa completa, no a medias.

## 4. Caminos considerados

| Camino | Qué es | Costo |
|---|---|---|
| Retocar en su sitio | Repintar los menús dibujados en el lienzo (PC) y los HTML (celular) por separado | Rápido al principio, pero cada pantalla se hace dos veces, y el lienzo limita el tamaño de letra, el teclado, los lectores de pantalla y el texto nítido |
| **Una sola interfaz HTML compartida** | Un juego de pantallas en React, encima del motor actual, con acomodo amplio y compacto | Hay que rehacer las pantallas de PC una vez; después todo se cambia en un solo lugar |
| Rehacer desde cero | Motor e interfaz nuevos | Arriesga lo que ya funciona (guardados, 634 comprobaciones, equilibrio) sin que el jugador lo note |

**Elegido: una sola interfaz HTML compartida.** Se le presentó al dueño como parte de la dirección y la aprobó. El celular ya demostró que HTML encima del motor funciona aquí.

## 5. Aspecto

### Color

| Nombre | Valor | Uso |
|---|---|---|
| Tinta | `#3a1d1a` | Texto, bordes |
| Crema | `#fff3d8` | Placas, botones secundarios |
| Papel | `#fffaf0` | Ticket, notas, fichas |
| Oro | `#ffc23a` (luz `#ffe08a`, sombra `#d98a1e`) | Acción principal y pestaña activa, nada más |
| Rojo | `#c8324a` | Alerta, chinches, calendario |
| Rojo de peligro | `#a3203a` | Texto y borde de acciones que borran algo |
| Azulejo | `#17707a` | Estado activo (puesto, encendido) |
| Azul plano | `#234e9c`, `#2f62b8`, `#1b3f82` | Todo lo del banco: plan y mapa |
| Foco | `#1fd3c0` | Lo que está seleccionado con teclado o control |
| Noche | `#1d1026` | Fondo y velo sobre la partida |

Rareza: conserva los cinco colores del juego, siempre acompañados de su palabra (Común, Poco común, Raro, Épico, Legendario).

### Letra

- **Jersey 15** para títulos, botones, pestañas y números.
- **Nunito Sans** 700 y 800 para lo que se lee.
- Las dos se sirven desde el propio sitio (`@fontsource/jersey-15`, `@fontsource/nunito-sans`), solo latín. Las letras actuales se quedan mientras la partida las use.

### Piezas

Un solo juego de piezas para todas las pantallas: botón principal, botón secundario, botón de peligro, placa de estación, pestañas, ficha, contador de monedas, tecla, nivel (cuadritos), paso a paso (− / +), interruptor, sirenas de dificultad, aviso breve y ventana de confirmación. Borde escalonado de 3 o 4 px, sin esquinas redondas y sin sombras difusas.

### Dibujos

- Escenas nuevas en pixel art: guarida (amplia y compacta), horno, armario con espejo, vitrina, corcho y radio. Son PNG en su tamaño real (alrededor de 427×240) que el navegador agranda sin suavizar.
- Se generan con un programa en `tools/`, como el resto del arte del repositorio, y se guardan en `src/menus/arte/`. Al compilar reciben nombre con huella, así que el CDN nunca muestra una versión vieja.
- Pollito, aspectos, objetos, armas, guardias y jefes **no se copian**: se dibujan con las funciones que ya usa el juego. Si su arte cambia en la etapa 3, los menús cambian solos.
- Peso máximo de todas las escenas juntas: 300 KB. La guarida se carga primero; las demás, cuando la guarida ya se ve.

### Movimiento

- El fuego del horno titila, el pollito parpadea y respira, las estaciones se iluminan al pasar por encima.
- Cambio de pantalla: 150 ms. Nunca bloquea un botón.
- Los sonidos de moverse, aceptar, volver, comprar y negar son los que ya existen.
- Con "Menos movimiento" encendido (o si el sistema lo pide) todo queda quieto.

### Textos

- Tutear, frases cortas, sin mayúsculas sostenidas, sin emojis y sin inglés.
- Un botón dice lo que hace: "Hornear por 40", "Entrar al banco", "Dejar esta".
- El humor va en los detalles (el ticket: "No se aceptan devoluciones."), nunca en una instrucción o un error.

| Hoy | Nuevo |
|---|---|
| RUN | Atraco |
| BUILD | Lo que llevas |
| SEED | Código del atraco |
| SLOT 1 / SLOT 2 | En la mano / Guardada |
| SCORE | Puntos |
| CHECKPOINT | Atraco guardado |
| DMG, DISP., ENEM. | Daño, disparos, guardias |
| MAD BREAD | Loco por el pan |
| CONTRATOS | Encargos |
| SINERGIAS | Combinaciones |
| NONE, BRONZE, SILVER, GOLD, PLATINUM | Sin medalla, Bronce, Plata, Oro, Platino |
| MIGAS, MIGAJAS | Migajas (solo durante el atraco) |
| MONEDAS, MONEDAS DORADAS | Monedas (se quedan contigo) |

Los nombres del juego están guardados en mayúsculas. Los menús los muestran como nombre normal ("Casco de pan") con una sola función que respeta las excepciones (OXXO, K9, .357, .308, .45, .50, mm). Los datos no se modifican.

## 6. Acomodo

- **Amplio:** ventana de 600 px de alto o más. Referencia 1280×720.
- **Compacto:** menos de 600 px de alto. Referencia 844×390, mínimo 667×375.
- También usa el compacto una ventana de menos de 1000 px de ancho, para que nada se encoja por debajo de lo legible.
- Lo decide el tamaño de la ventana, no la dirección. Así una tableta en `/duck-heist-movil` usa el amplio y una ventana chica de PC usa el compacto.
- Tamaño: los espacios y dibujos crecen con la ventana, tomando la medida más justa entre ancho y alto contra la referencia, entre 0.8 y 2 veces. El texto crece igual pero nunca baja de 16 px en amplio ni de 14 px en compacto; si no cabe, se quitan columnas (Colección pasa de siete a cinco por repisa en 1024×768) antes que achicar letra.
- Lo que sí depende de la entrada: los dibujos de tecla solo salen si usas teclado, los del control solo si usas control, y con dedos no sale ninguno.
- Escena más ancha o más alta que 16:9: siempre se ve el cuarto completo; lo que sobra se rellena con más pared, piso o ladrillo. Las estaciones se colocan respecto a la escena, no a la ventana.
- Si una escena no carga, queda su color de fondo y todo se puede usar igual.
- Respeta los márgenes de muescas y barras del celular.
- Celular en vertical: se queda la pantalla que pide girarlo, con el aspecto nuevo y un pollito volteándose.

**"Volver" siempre está arriba a la derecha**, en todas las pantallas y en los dos acomodos. Las monedas van a su izquierda. Lo único que ocupa ese lugar con otro nombre es "Seguir" (mapa) y "No cambiar" (cambio de arma).

## 7. Pantallas

Marcadas con ▣ las que tienen maqueta.

### 7.1 Fuera del atraco

**La guarida ▣ (`MENU`).** Letrero "Duck Heist" colgado, monedas y cuenta arriba a la derecha, y el pollito en la mesa con el aspecto que traes puesto.

| Objeto | Abre | Placa (amplio / compacto) |
|---|---|---|
| Mesa con el plano | Plan, o Atraco guardado si hay uno | Planear el atraco (botón principal) |
| Horno | Mejoras | Mejoras |
| Calendario | Desafío diario | Desafío diario / Diario |
| Corcho | Carrera | Carrera |
| Vitrina | Colección | Colección |
| Perchero | Armario | Armario |
| Radio | Ajustes | Ajustes |
| Costales | Cómo jugar | Cómo jugar |
| Túnel | Atraco sin fin | Atraco sin fin / Sin fin |

- Se puede tocar el objeto o su placa.
- Si hay un atraco guardado, el botón principal dice "Seguir el atraco" y debajo "Piso 3 · Difícil".
- Un punto rojo en el calendario si hoy no has jugado el diario. En ningún otro lado: si todo avisa, nada avisa.
- La versión del juego va en Ajustes, no aquí.

**Plan del atraco ▣ (`DIFFICULTY`).** Plano azul sobre la mesa. Cuatro dificultades con una a cuatro sirenas, código opcional y los seis pisos reales.

- Fácil: "Guardias lentos y un corazón extra." Normal: "Ni te regala nada ni te persigue de más." Difícil: "Más guardias y más resistentes." Loco por el pan: "Más élites y casi sin respiro."
- Loco por el pan cerrado: candado y "Termina un atraco para abrirlo."
- El código solo aparece en el atraco normal. Vacío dice "Al azar". Acepta lo mismo que hoy (letras, números, guion y guion bajo, 28 caracteres).
- En Atraco sin fin la misma pantalla se titula "Atraco sin fin", no muestra código, y a la derecha van tu récord por dificultad y "Cada 10 rondas llega el mercado", en vez de los pisos.
- Compacto: las dificultades en cuadrícula de 2×2; los pisos se resumen en una línea.

**Atraco guardado (`ENDLESS_RESUME`).** Una nota pegada al plano: "Dejaste un atraco a medias", piso o ronda, dificultad y código. "Seguir" (principal) y "Empezar otro", que pide confirmación.

**Desafío diario ▣ (`DAILY_BRIEF`).** Hoja de calendario con la fecha, las tres reglas del día, tu mejor marca de hoy, tu medalla, tu racha y cuántos puntos faltan para la siguiente medalla. Nota fija: "Aquí no cuentan tus mejoras: todos juegan igual." En compacto, marca, medalla y racha van en la hoja del calendario.

**Mejoras ▣ (`UPGRADES`).** El horno con cuatro charolas. Nombre, efecto, nivel en cuadritos y "Hornear por 40". Al máximo: "Ya está al máximo". Sin monedas suficientes: botón apagado y "Te faltan 12 monedas". Al comprar, la charola brilla y sube un cuadrito.

**Armario ▣ (`WARDROBE`).** Espejo con el pollito grande que gira y once aspectos en dos repisas. Estados: Puesto, Tuyo, precio. Botón: "Ponértelo", "Comprar por 150" o "Te faltan 252 monedas". Siempre aclara que solo cambia cómo te ves. En Pato dorado: "También te lo ganas si terminas un atraco."

**Colección ▣ (`COLLECTION`).** Vitrina con seis pestañas: Objetos (135), Armas (13), Guardias (21), Jefes (145), Aspectos (11), Combinaciones (17). Contador total de 342. Lo no descubierto se ve como "?" y su ficha dice dónde encontrarlo. Botones "Ver" (todo, descubierto, por descubrir) y "Orden" (normal, A a Z, rareza). Tres repisas a la vista y el resto se desliza. En compacto, dos repisas y la ficha a la derecha.

**Carrera ▣ (`CAREER`).** Corcho con seis pestañas: Resumen, Atracos (últimos 12, contra el anterior), Récords (por dificultad), Arsenal (armas y objetos más usados), Encargos (tres de hoy y tres de la semana) y Logros (nueve). Vacía dice "Todavía no hay atracos. Aquí se guardan los últimos 12." **Ahora se entra directo desde la guarida;** antes estaba escondida dentro de Colección.

**Ajustes ▣ (`SETTINGS`).** Radio con pestañas, para que nada se deslice:

| Pestaña | Contenido |
|---|---|
| Sonido | Sonido del juego, volumen general, música, efectos |
| Pantalla | Pantalla completa (si el equipo lo permite), brillo, temblor de cámara, números de daño |
| Comodidad | Menos movimiento, más contraste y "Poner todo lo cómodo" (el ajuste rápido de hoy) |
| Controles (no sale en celular) | Lo de abajo |
| Cuenta | Nombre, si está guardado en la nube, sincronizar, cerrar sesión o crear cuenta, y la versión del juego |

Todo se guarda al momento, como hoy. Ajustes y Cómo jugar también se abren desde la pausa y regresan a ella; en ese caso la pestaña Cuenta no sale, para que nadie cierre sesión a mitad de un atraco.

**Controles (`CONTROLS`).** Pestaña de Ajustes con las 16 acciones en tres grupos (moverte, disparar, acciones). Eliges una, dice "Presiona la tecla nueva" y Esc cancela. Si la tecla ya se usaba, se intercambian y se avisa. "Volver a los de siempre" pide confirmación.

**Cómo jugar (`HOW_TO_PLAY`).** Recetario con dos hojas. Controles: los tuyos de verdad, con teclas, control o dedos según con qué juegas. Receta: los cinco pasos del atraco en orden (limpia la sala, júntate buen equipo, cúrate con pan, gánale al jefe, baja al siguiente piso).

### 7.2 Durante el atraco

**Pausa ▣ (`PAUSED`).** Nota sobre la partida oscurecida: Seguir, Mapa del piso, Ajustes, Cómo jugar y, separados al fondo y en rojo, Empezar de nuevo y Abandonar. En amplio, a la derecha se ve lo que llevas, así que no hay botón aparte. En compacto se agrega "Lo que llevo".

**Lo que llevo (`RUN_INFO`).** Solo en compacto: armas, objetos con su efecto y números del atraco.

**Mapa ▣ (`MAP`).** Plano azul con las salas conocidas escritas con palabras ("Tienda", "Minijefe"), el pollito en tu sala, el camino en amarillo y una ficha de la sala elegida. Con palabras ya no hace falta la tira de símbolos que hoy se encima. Con el GPS robado aparecen los accesos a Tienda, Jefe y Escaleras. Sigue sin transportarte ni revelar salas.

**Cambio de arma ▣ (`swap`).** "¿Cuál dejas aquí?" La nueva a la izquierda y las dos tuyas con sus barras y la diferencia contra la nueva. "Dejar esta" o "No cambiar".

**Cambio de objeto activo (`activeSwap`).** La misma pantalla con dos fichas: "Cambiar" o "Quedarme con el mío".

**Recompensa sin fin (`ENDLESS_REWARD`).** Tres cajas de pan para elegir una, o "Cambiar todo por 22 migajas". Cada 10 rondas, el mercado: tres ofertas con precio, o "Guardar mis migajas". Alerta y presión en una línea.

**Confirmar (`CONFIRM`).** Ventana chica encima de la pantalla en la que estabas. Dice qué pierdes y qué se queda. El botón que borra va en rojo y dice la acción ("Abandonar el atraco"), nunca "Sí". La selección empieza en cancelar.

### 7.3 Al terminar

**Ticket ▣ (`GAME_OVER`, `VICTORY`).** Recibo impreso: "Banco del Pan · Comprobante de atraco", números, monedas y código. A la derecha, el pollito mareado y dónde te atraparon, o el pollito con el Pan Dorado si ganaste, más lo que llevabas. "Otro atraco" y "Volver a la guarida".

- Encargos cumplidos en ese atraco: salen impresos en el ticket con su premio.
- Atraco sin fin: ronda, puntos, récord, racha y qué te hizo más daño.
- Desafío diario: sello de la medalla, puntos, tu mejor marca y premio.

### 7.4 Entrada y cuenta

**Cambio después de aprobar:** ese mismo día el dueño publicó en `main` su propio rediseño del acceso (marco con el vestíbulo del banco y el pollito asomado). Se respeta esa composición y solo se alinean letra, colores, botones y textos con los menús nuevos; la credencial ya no se hace.

Mismas pantallas y misma lógica: cargando, entrar, crear cuenta, recuperar contraseña, verificar correo, elegir usuario, contraseña nueva, dos avances distintos, sin conexión e invitado. "Jugar como invitado" siempre visible en la primera pantalla.

- La etiqueta flotante de la cuenta deja de ir encima de todo: aparece en la guarida junto a las monedas, y completa en la pestaña Cuenta de Ajustes. Durante el atraco no se ve. El guardado en la nube sigue trabajando igual.
- El aviso "Juega la versión móvil" y "Gira tu celular" usan las mismas piezas.

## 8. Cómo se maneja

| Entrada | Moverse | Aceptar | Volver | Pestañas |
|---|---|---|---|---|
| Ratón | Pasar por encima | Clic | Botón Volver | Clic |
| Teclado | Flechas, WASD o Tab | Enter o Espacio | Esc | Q y E |
| Control | Cruceta o palanca izquierda | A | B | LB y RB |
| Dedos | — | Tocar | Botón Volver | Tocar |

- Las flechas van al elemento más cercano en esa dirección, así que funciona igual en la guarida (objetos regados) y en una lista.
- Al abrir una pantalla la selección empieza en la acción principal, y al volver regresa a donde estabas.
- En Colección, Q y E pasan de filtrar y ordenar a cambiar de pestaña, como en todas; filtrar y ordenar son botones. La tecla P (Carrera) se retira porque Carrera ya tiene su lugar.
- F sigue siendo pantalla completa y M el mapa. En PC, Esc desde la pausa sigue la partida.
- **El control de consola hoy no funciona en ningún menú** (solo en partida). Con este diseño funciona en todos. Start abre y cierra la pausa.
- Las pantallas que saltan a mitad del combate (cambio de arma, recompensa) ignoran los botones durante 250 ms y piden soltar el que ya venías apretando, para no elegir sin querer.
- Botones de 44 px o más en celular.
- Los botones son botones de verdad: los lee un lector de pantalla y el nombre dice qué hacen.

## 9. Cómo se construye

Esto lo decide quien construye; se escribe para que el plan parta de algo concreto.

- Carpeta nueva `src/menus/`: `Menus.tsx` (elige pantalla según el estado), `piezas.tsx`, `menus.css`, `foco.ts` (moverse con flechas y control), `nombres.ts` (mayúsculas a nombre normal), `pantallas/` (un archivo por pantalla) y `arte/`.
- `App.tsx` conserva el motor, el dibujo y la partida. Las acciones que hoy viven dentro de su efecto (`activateMenu`, `activatePause`, `executeConfirm`, `goTo`, `beginHeist`, comprar, equipar…) se exponen como un objeto `acciones` que reciben los menús. Los menús no simulan teclas ni tocan el motor directo.
- `mobileMenuStates.ts` pasa a decidir lo mismo para PC y celular; `render.ts` deja de dibujar esas pantallas.
- Cuando la última pantalla nueva esté lista se retiran `MobileMenus.tsx`, los menús dibujados en lienzo (`collectionUI`, `careerUI`, `controlsUI`, `dailyChallengeUI` salvo el marcador en partida, y los `render…UI` de `render.ts`) y las zonas de clic que ya nadie use en `layout.ts`. La lógica que vive en esos archivos (filtros, pestañas, reasignar teclas, camino del mapa) se conserva.
- El lienzo deja de dibujarse (el motor sigue contando) detrás de las pantallas opacas, para no gastar batería en algo que no se ve.
- Fallas actuales que se corrigen de paso: la lista de Controles muestra "ARROWUP" y deja vacía la barra espaciadora (`keyLabel` en `controls.ts` evalúa mal la condición) y el control no responde en menús (`padAction` en `App.tsx` sale antes de tiempo).

### Orden

1. Piezas, letras, escenas, movimiento con flechas y control, y la guarida.
2. Plan, atraco guardado, desafío diario y confirmar.
3. Mejoras, armario, colección, carrera, ajustes, controles y cómo jugar.
4. Pausa, lo que llevo, mapa, cambio de arma, cambio de objeto y recompensa sin fin.
5. Ticket en sus cuatro versiones.
6. Entrada, cuenta y avisos de celular.
7. Retirar lo viejo, actualizar comprobaciones y README.

Todo se hace en la rama `claude/keen-feynman-aw7la7`.

## 10. Cómo se sabe que quedó

1. `npm run build` termina bien y la revisión de tipos no suma errores a los 40 que ya existen.
2. `?auditoria=1` sin fallas en `/duck-heist` y en `/duck-heist-movil`, con 634 comprobaciones o más.
3. Comprobaciones nuevas, en cada pantalla y en 667×375, 844×390, 1024×768, 1280×720, 1920×1080 y 2560×1080: nada se sale de la ventana, nada se encima, nada se corta y los botones miden 44 px o más en compacto.
4. Se recorre todo el menú solo con flechas, solo con control simulado, solo con ratón y solo con toques, sin quedarse atorado.
5. Un guardado hecho con la versión actual abre en la nueva con las mismas monedas, mejoras, aspectos, récords, teclas y atraco guardado.
6. Ningún texto de menú contiene las palabras retiradas en la sección 5.
7. Contraste de texto de 4.5 a 1 o más.
8. La guarida no tarda más en aparecer que el menú actual, medido igual en los dos.
9. Capturas de todas las pantallas en PC y celular para que el dueño las vea **antes** de pasar a `main`.

## 11. Decisiones tomadas por quien diseña

El dueño puede cambiar cualquiera:

1. Carrera se saca de Colección y tiene su propio lugar en la guarida.
2. En PC, "Lo que llevas" se ve dentro de la pausa y deja de ser otra pantalla.
3. Volver siempre arriba a la derecha.
4. "Contratos" pasa a "Encargos" y "Sinergias" a "Combinaciones".
5. Un solo aviso rojo en la guarida (diario pendiente).
6. La selección en las confirmaciones empieza en cancelar.
7. Los nombres de panadería de las armas y el tamaño del pollito esperan a sus etapas (3 y 2).
8. Q y E cambian de pestaña en todas las pantallas; la tecla P deja de usarse.
9. Mientras se hace la etapa 2, los menús nuevos conviven con la partida actual.
