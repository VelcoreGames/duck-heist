import { nombre } from '../../movil/app.json';

/** El número de versión, el mismo en la PC, el celular y la app de Android. Vive en movil/app.json; lo sube movil/herramientas/version.mjs. */
export const GAME_VERSION = nombre;
export const GAME_VERSION_LABEL = `Versión ${GAME_VERSION}`;

// v0.0.2.3.18: rebalance visual del protagonista frente a la utilería.
// v0.0.2.3.19: silueta frontal reautorizada fila por fila desde la referencia.

// v0.0.2.3.20: sprite frontal fiel a la referencia integrado como asset de juego.

// v0.0.2.3.21: mismo diseño de referencia en 4 direcciones + parpadeo natural.

// v0.0.2.3.22: pato 100% pixel-art nativo, 8 direcciones, parpadeo y arma integrada.

// v0.0.2.3.23: refinado frontal/trasero/perfiles nativos y diagonales 3/4 sin imágenes.

// v0.0.2.3.24: miniatura de Duck Heist integrada al catálogo de Velcore Games.

// v0.0.2.3.25: miniatura del catálogo con la acción del Banco del Pan.

// v0.0.2.3.26: jugar como invitado (guardado local, cuenta opcional), aviso para celulares,
//            vista previa al compartir cada ruta y autodiagnóstico en verde.
// v0.0.2.3.27: pato más kawaii: ojos con destello, mejillas, cara "> <" y gotita al recibir daño,
//            contoneo al caminar, respiración en reposo, estrellitas en dash, disparo e impactos,
//            balas doradas con estela rosa y derrota con ojos en "x" y estrellas de mareo.
// v0.0.2.4.0: nuevo protagonista "Pollito ladrón" hecho desde cero (pixel art 30x30, 8 direcciones,
//           caminata de 4 frames, ojos con brillo, cara de daño y de mareo) y skins por paleta.
// v0.0.2.4.1: carga rápida: el juego se publica en archivos separados que el CDN guarda y la portada precarga.
// v0.0.2.4.2: manitas redondas que no rotan, arma que nunca queda boca abajo, pasa detrás del pato al
//           apuntar hacia arriba y se corre a un costado; armas largas más grandes para que se vean.
// v0.0.2.4.3: 13 armas kawaii nuevas (de juguete, mismos colores que el pato) con agarre propio; manitas de ala
//           que aprietan al disparar y se mecen al caminar; guantes claros en skins oscuras; iconos nuevos.
// v0.0.2.4.4: 21 enemigos y la paloma de la tienda rediseñados en estilo kawaii (chibi, ojos enojados que parpadean,
//           cara de daño, ojos en "x" al caer, burbuja "!" antes de atacar y escudo nuevo del antidisturbios).
// v0.0.2.4.5: 145 jefes kawaii: 8 cuerpos por facción (comando, finanzas, panadería, antidisturbios, guerra, riqueza,
//           tecnología, bóveda) con accesorios por rol, colores propios de cada jefe, ojos enojados, vena de enojo
//           en fase 2, burbuja "!" al preparar ataques, módulos destructibles como aparatitos y corona del jefe final.
// v0.0.2.4.6: el Pollito ladrón es más chico (escala 0.9 en vez de 1.18) para que se note pequeño frente a policías
//           y jefes; el radio de impacto de las balas enemigas baja de 10 a 8 para coincidir con su tamaño.
// v0.0.2.4.7: el pollito mide poco más de la mitad de un policía pato (escala 0.62, radio de impacto 6); arma y
//           manitas un poco más grandes que el cuerpo para que se lean.
// v0.0.2.5.0: escenario kawaii completo: pisos pastel por piso (damero, duela, mármol), muros con repisa y
//           decoración, alfombra con emblema, puertas con arco del color del destino y candado, 20 familias de
//           objetos destructibles + 12 piezas de lujo que llenan su caja de impacto, grietas al dañarse, y
//           escala de tamaños pareja (muebles 26-30 px, policías ~27 px, pollito ~16 px).
// v0.0.2.5.1: interfaz kawaii: menús, botones, tarjetas, encabezados, teclas y HUD con paneles ciruela redondos,
//           contorno grueso y sombra sólida; corazones kawaii; monedas y llaves con contorno; escena del menú teñida.
// v0.0.2.5.2: enemigos generados a su tamaño real (píxel parejo con el escenario), balas enemigas kawaii, cofre,
//           pedestal de premio y escalera nuevos, humo en nubecitas y alfombra más discreta.
// v0.0.2.5.3: mira kawaii grande (anillo rosa con contorno grueso, marcas y punto; amarilla al disparar) en lugar
//           del cursor del sistema; pisos y muros en tonos medios, una loseta por baldosa y luces más suaves.
// v0.0.2.5.4: Duck Heist Móvil (/duck-heist-movil): el mismo juego y motor con controles táctiles (stick de
//           mover, stick de apuntar y disparar con puntería asistida, AUTO, ESQUIVAR, USAR/mantener=reciclar, CUAC,
//           ARMA, pausa, mapa y pantalla completa); textos "TOCA"; el stick de apuntar del control gira al pato.
// v0.0.2.5.5: Móvil más limpio e intuitivo: botón grande de DISPARO (mantener = apunta solo, arrastrar = apuntas tú),
//           ESQUIVAR/ARMA/CUAC con íconos y anillo de recarga, USAR sólo cuando hay algo cerca (dice ABRIR, TOMAR…),
//           pausa y minimapa tocables arriba, HUD compacto sin placas abajo, mira sobre el blanco y pantalla completa al primer toque.
// v0.0.2.5.6: Menús de celular grandes y táctiles (HTML): principal, dificultad, pausa, confirmación, fin de partida,
//           ajustes, cómo jugar (controles táctiles), mejoras, armario y mi equipo; barra táctil en mapa, colección,
//           carrera, desafío diario, recompensas y cambio de arma. Usan los mismos datos y acciones que PC.
// v0.0.2.5.7: Móvil sin estirar: la sala toma la proporción horizontal del celular aunque la página cargue en
//           vertical, y en celular el canvas siempre escala igual en ambos ejes (también en pantalla completa).
// v0.0.2.5.8: Continuar un atraco guardado en otra pantalla (otro ancho de sala) ya no deja la parte derecha
//           bloqueada: las salas se adaptan al ancho actual y se mueve lo que hay dentro.
// v0.0.2.6.0: menús nuevos en PC y celular: el menú es la guarida de la banda y cada cosa del cuarto abre algo (mesa del
//           plano, horno de mejoras, armario, vitrina, corcho de carrera, radio de ajustes, trampilla del atraco sin fin);
//           plan, pausa, mapa, cambios y recompensas rediseñados y un ticket al terminar. Se manejan completos con teclado,
//           control, ratón o dedos. "Guardar y salir" cuando el atraco está guardado, nombres de teclas correctos en
//           Controles y proyectil del pato de hule corregido. Guardados, precios y dificultad quedan igual.
// v0.0.2.7.0: la partida nueva en PC y celular: el juego llena la ventana, en celular la cámara sigue al pollito y unas
//           flechas avisan de quien no se ve. Seis pisos con suelo, pared y muebles propios, salas especiales con su
//           lugar, pantalla de juego que enseña solo lo necesario, tarjeta con lo que tienes cerca, presentaciones con
//           el banco cortado a la mitad y un consejo por jefe. Se juega igual: mismas reglas, golpes y dificultad.
// v0.0.2.8.0: el Atraco nuevo en PC y celular: trece armas de panadería que se juegan distinto, 17 combinaciones que hacen lo
//           que dicen, alerta con cinco sirenas, guardias propios en cada piso y cuatro nuevos, los once aspectos con su ropa
//           y la fuga: al vencer al último jefe hay que salir del banco con el Pan Dorado. Al jefe siempre se llega sin
//           llaves. Precios, premios y atracos guardados quedan igual.
// v0.0.2.9.0: salas con forma propia en PC y celular: cuarenta y ocho distribuciones, ocho por piso, que no se repiten hasta que
//           salieron todas. Los guardias rodean los muebles, el celular apunta a quien sí se le puede pegar, los escudos se
//           cansan y se bajan, el pollito libra las esquinas y el consejo de cambiar de arma ya no insiste. Precios, premios y guardados quedan igual.
// v0.0.2.10.0: la banda en PC y celular: cuatro compañeros presos en los pisos 2 a 5 que se liberan y con los que luego se juega,
//           cada quien con su arma, sus corazones y su habilidad. El diario los presta por turnos. Quien entra se escoge en
//           "La banda" y se guarda en la cuenta. Precios, premios y guardados quedan igual.
// v0.0.2.11.0: los menús rediseñados en PC y celular: barra para ir de una sección a otra, un color por sección y un escenario que
//           enseña lo que escoges antes de escogerlo (ajustes incluidos). La entrada y la cuenta hacen juego. Cada botón se hunde al
//           tocarlo y hace algo que se ve; Volver ya no pierde el toque al abrir una pantalla. Precios, premios y guardados quedan igual.
// v0.0.2.12.0: Se busca: diez niveles que se abren al escapar con el Pan Dorado. Cada uno agrega una regla a las anteriores sobre Normal, cuelga tu cartel y da una estela para el esquive. Se escogen en el plan, se ven en el ticket, la carrera, la guarida y la pared del banco, y se guardan en la nube. La página también los cuenta.
// v0.0.2.13.0: jugar con amigos: el Atraco completo para dos, tres o cuatro, con código o enlace, PC y celular en la misma partida. Todos van
//           a las mismas salas, la dureza cambia según cuántos son, un amigo te levanta si caes y el Pan Dorado lo puede cargar cualquiera.
//           Está en la guarida, en "Con amigos". El atraco guardado de quien juega solo no se toca. Los pisos nuevos son más largos: solo la
//           entrada puede tener cuatro puertas, las salas con llave, las de premio y la celda tienen una sola, y al jefe se entra por el subjefe.
// v0.0.2.14.0: Sin fin con amigos, para dos, tres o cuatro, en PC y en celular. Quien abre la sala escoge entre Atraco y Sin fin. Las rondas son
//           las mismas para todos, cada quien escoge su caja y compra en su mercado, y la dureza cambia según cuántos son. Quien cae se levanta
//           con un amigo o al terminar la ronda. La mejor marca juntos se guarda aparte del récord de quien juega solo. También se corrige que,
//           al escoger "Otra vez" después de avanzar varias salas, el invitado se quedara en la sala de espera.
// v0.0.2.15.0: agregar amigos. Con cuenta, en "Con amigos" hay una lista: se agregan por su usuario, con tu enlace o al jugar juntos, y la otra
//           persona tiene que aceptar. Se ve quién está jugando y se le invita con un toque; a quien invitas le sale una tarjeta en la guarida
//           o un letrero a media partida, y entra sin escribir el código. La sala para tus amigos en los lugares libres y tu nombre ya es tu
//           usuario. Sin cuenta todo sigue como antes: abrir una sala, mandar el enlace o escribir el código.
// v0.0.2.16.0: el tren del pan, un segundo golpe junto al banco, en PC y en celular, solo o con amigos. Cuatro tramos de vagones en fila, por dentro
//           o por el techo, con túneles, curvas y frenones, ocho guardias y cuatro jefes nuevos. Al final se toma la Masa Madre y se suelta el último
//           vagón. Trae dos aspectos: el Maquinista y el Masa Madre. Al recargar quien abrió la sala, el menú ya no tapa la partida. El banco, el
//           diario, Sin fin, sus códigos, los precios y los guardados quedan igual.
// v0.0.2.17.0: la Rosca de Reyes, del 2 al 10 de enero, en PC y en celular, solo o con amigos. Ocho rebanadas escondidas en los muebles del banco y
//           del tren; a quien le sale el muñequito trae corona de papel, un corazón más y pone los tamales: una olla por piso. Con la corona puesta
//           los guardias tiran más seguido. En la guarida, una charola junta las rebanadas y con doce se gana el Pato rosca. Se quita sola al
//           pasar la fecha. El diario, Sin fin, los códigos, los precios y los guardados quedan igual.
// 1.2: una sola versión para todo. Desde aquí el juego y la app de Android comparten número (antes el juego iba en la 0.0.2.17.0 y la app en la
//           1.1). La app pide actualizarse al abrirla y quien tiene el juego abierto se entera de que salió otra, nunca a media partida.
//           Además, cada quien habla de lo suyo: la PC de teclas y clic, el celular de tocar, y la app nunca de navegador ni de instalar.
// 1.3: marcas entre amigos, en PC y en celular. El Diario trae una tabla con los puntos de hoy de tus amigos, el ticket dice en qué lugar quedaste y la
//           guarida avisa si te pasaron. Al tocar a alguien se comparan sus récords y se puede ir por ellos; en Sin fin sale a quién pasaste. Una partida
//           del Diario que cruza la medianoche ya cuenta para el día en que empezó. Los códigos, los precios, los premios y los guardados quedan igual.
// 1.4: el inicio estrena fondo, en PC y en celular: la banda en una azotea, de noche, con el Banco del Pan enfrente. Los reflectores barren el cielo,
//           brillan las estrellas y parpadea la antena; con menos movimiento se queda quieto. En los días de la Rosca, la charola toma el lugar de la caja.
//           Se adapta a cualquier pantalla. Los botones, los códigos, los precios, los premios y los guardados quedan igual.
// 1.5: entrar con Google y tu perfil a la vista, en PC y en celular: el inicio y Ajustes dicen con qué cuenta entraste y si tu sesión está iniciada.
//           A quien juega como invitado se le ofrece la cuenta otra vez a los tres días, con "Ahora no" a la mano. Es la misma cuenta de todos los juegos.
//           Los códigos, los precios, los premios y los guardados quedan igual.
// 1.6: sonido nuevo de principio a fin, en PC y en celular. 256 efectos hechos para el juego: cada arma suena a lo que avienta, cada guardia a su tiro
//           y cada mueble a su material, y se oye de qué lado de la sala viene cada cosa. Veintisiete canciones propias que una banda toca en vivo:
//           crece con los guardias, se calma cuando acabas y cambia en cada piso, tramo, sala y jefe. El juego ya no suena bajito. También sin internet.
//           Los volúmenes que ya escogiste, los códigos, los precios, los premios y los guardados quedan igual.
// 1.7: armas de cerca, guardias nuevos y jefes nuevos, en PC y en celular. Once armas más: siete para pelear de cerca (espada, katana, martillo, bate,
//           cuchillos, tenedor y batidora), que también paran tiros, y cuatro de lejos (ballesta, soplete, palomitas y microondas). Cuatro combinaciones nuevas.
//           Los guardias se redibujaron en cinco estilos, y cada quien camina a su modo: la nueva guardia, el grupo de asalto, la jauría, el pan dulce armado y los
//           juguetes de cuerda. Cada piso y cada tramo trae el suyo, y el tiro les pega donde se ven. Los jefes se mueven por partes y pelean en otros cinco:
//           pesos pesados, guardia de acero, máquinas de guerra, maldición del pan y rudos del ring. Cada golpe avisa en el piso dónde va a caer.
//           La pistola del principio es la peor arma del juego y limpiar una sala ya no da objetos: salen de sus salas, los cofres, las tiendas y los jefes.
//           Los guardias ya no tiran contra los muebles, apuntan por turnos y te llegan por lados distintos. Los muebles detienen justo donde se ven.
//           Las mejoras de daño chicas ya cuentan con todas las armas. Los códigos, los precios, los premios y los guardados quedan igual.
// 0.2.3: los enemigos caminan de verdad: pasos que salen de lo que avanzan, brazos y cuerpo en guardias y jefes; orugas que ruedan
//           y los que vuelan se ladean. Una piedra que cae junto a la pared ya no hace parpadear la sala. La versión lleva tres números.
// 0.2.4: Puros jefes, un modo nuevo en PC y en celular, solo o con amigos: un jefe tras otro, dos a la vez en la quinta pelea, y si te tardas se enfurecen.
//           Cada pelea deja una caja y cada cinco hay mercado. Tiene sus propios récords y su propio guardado. Además, el arma que agarras queda en
//           tu mano, y si ya traes dos se cambia la de la mano sin preguntar. Los códigos, los precios, los premios y los guardados quedan igual.
