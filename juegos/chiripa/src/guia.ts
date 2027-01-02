// Las partidas guiadas: se juega de verdad y se va diciendo lo que importa justo cuando pasa. Van primero los avisos que urgen.
import { PALOS_ES, nombreEspanol, numIngles, paloEspanol } from './baraja.ts';
import { valeBrisca, type Brisca } from './reglas/brisca.ts';
import { bajadas, posibles, type Conquian } from './reglas/conquian.ts';
import type { Backgammon } from './reglas/backgammon.ts';
import { deFicha, type Chinas } from './reglas/chinas.ts';
import { juntan, valeEscoba, type Escoba } from './reglas/escoba.ts';
import { MANCALA, siembra, type Mancala } from './reglas/mancala.ts';
import type { Minas } from './reglas/minas.ts';
import { MOLINOS, type Molino } from './reglas/molino.ts';
import type { Poker } from './reglas/poker.ts';
import { REVERSI, type Reversi } from './reglas/reversi.ts';
import { lugar } from './lugar.ts';

/** Un aviso: cuándo toca, qué dice y qué señala. Con `lee`, no hace falta jugar: se lee y se toca "Entendido". */
export interface Paso<E> { k: string; si: (e: E) => boolean; t: string | ((e: E) => string); en?: (e: E) => string; lee?: boolean; }
type Duelo<E> = { e: E; yo: number };
const guia = <E,>(l: Paso<E>[]) => l as Paso<never>[];
const TOCA = lugar === 'pc' ? 'Haz clic en' : 'Toca', casilla = (l: number[]) => l.map(i => `.casilla[data-i="${i}"]`).join(), carta = (de: string, l: number[]) => l.map(c => `${de} button:has([data-v="${c}"])`).join();
const mia = <E extends { turno: number }>(d: Duelo<E>) => d.e.turno === d.yo;

// Molino: dónde falta una sola ficha de `s` para cerrar una línea.
const falta = (t: number[], s: number) => MOLINOS.flatMap(m => (m.filter(i => t[i] === s).length === 2 ? m.filter(i => !t[i]) : []));
// Mancala: los hoyos que llegan justo a la casa, y los que comen.
const justos = (e: Mancala) => [0, 1, 2, 3, 4, 5].filter(i => e.t[i] && siembra(e.t, i, 0).at(-1) === 6), comen = (e: Mancala) => [0, 1, 2, 3, 4, 5].filter(i => e.t[i] && MANCALA.aplica(e, { a: i }).come.length);
const ESQUINAS = [0, 7, 56, 63], puedo = (e: Reversi) => REVERSI.jugadas(e).map(m => m.a), sirve = (e: Conquian) => e.turno === 0 && e.fase === 'sirve';
const mejor = (e: Escoba) => e.manos[0].flatMap(c => juntan(e.mesa, c).map(l => ({ c, l }))).sort((a, b) => b.l.length - a.l.length)[0], lista = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`);

export const GUIAS: Record<string, Paso<never>[]> = {
  molino: guia<Duelo<Molino>>([
    { k: 'quita', si: d => mia(d) && d.e.quita, t: `¡Hiciste molino! ${TOCA} una ficha del otro para quitársela. Las que están en un molino se salvan, si hay otras.` },
    { k: 'cierra', si: d => mia(d) && d.e.faltan[0] > 0 && falta(d.e.t, 1).length > 0, t: 'Ya tienes dos en la misma línea. Pon aquí la tercera y haces molino.', en: d => casilla(falta(d.e.t, 1)) },
    { k: 'tapa', si: d => mia(d) && d.e.faltan[0] > 0 && falta(d.e.t, -1).length > 0, t: 'Cuidado: a la IA le falta una para hacer molino. Tápasela.', en: d => casilla(falta(d.e.t, -1)) },
    { k: 'pon', si: d => mia(d) && d.e.faltan[0] === 9, t: `Cada quien pone nueve fichas, una por turno. ${TOCA} cualquier punto. La idea es juntar tres en una misma línea.` },
    { k: 'vuela', si: d => mia(d) && !d.e.faltan[0] && d.e.t.filter(x => x === 1).length === 3, t: 'Te quedan tres fichas. Ahora pueden brincar a cualquier punto vacío, pero si pierdes una más, se acabó.' },
    { k: 'mueve', si: d => mia(d) && !d.e.faltan[0], t: `Ya pusiste las nueve. Ahora se mueven: ${TOCA.toLowerCase()} una tuya y luego un punto vecino, siguiendo las líneas.` },
    { k: 'abre', si: d => mia(d) && !d.e.faltan[0] && MOLINOS.some(m => m.every(i => d.e.t[i] === 1)), t: 'El mejor truco: saca una ficha de tu molino y regrésala al siguiente turno. Cada vez que se cierra, quitas otra.', lee: true },
  ]),
  mancala: guia<Duelo<Mancala>>([
    { k: 'empieza', si: d => mia(d) && d.e.t[6] + d.e.t[13] === 0, t: `Los seis hoyos de abajo son tuyos y tu casa es la de la derecha. ${TOCA} el que está marcado: sus cuatro semillas se siembran de una en una y la última cae justo en tu casa.`, en: () => '.mc-hoyo[data-i="2"]' },
    { k: 'otra', si: d => mia(d) && d.e.otra, t: 'La última cayó en tu casa, así que vuelves a tirar. Ese es el truco de la Mancala.' },
    { k: 'come', si: d => mia(d) && comen(d.e).length > 0, t: 'Con este hoyo, la última semilla cae en uno tuyo que está vacío. Te llevas esa y todas las de enfrente.', en: d => comen(d.e).map(i => `.mc-hoyo[data-i="${i}"]`).join() },
    { k: 'justo', si: d => mia(d) && d.e.t[6] > 0 && justos(d.e).length > 0, t: 'El hoyo marcado llega justo a tu casa: con él vuelves a tirar.', en: d => `.mc-hoyo[data-i="${justos(d.e).at(-1)}"]` },
    { k: 'guarda', si: d => mia(d) && d.e.t[6] + d.e.t[13] > 8, t: 'Un hoyo tuyo muy lleno es tentador para el otro: si cae enfrente, se lo lleva. Repártelo antes.', lee: true },
    { k: 'acaba', si: d => mia(d) && d.e.t.slice(0, 6).reduce((a, x) => a + x, 0) < 8, t: 'Cuando un lado se queda vacío, se acaba y el otro recoge lo suyo. Gana quien junte más en su casa.', lee: true },
  ]),
  backgammon: guia<Backgammon>([
    { k: 'barra', si: e => e.turno === 0 && e.barra[0] > 0 && e.dados.length > 0, t: 'Te mandaron una ficha a la barra, la franja de en medio. Antes de mover otra, tienes que meterla.' },
    { k: 'tira', si: e => e.turno === 0 && !e.tiro.length, t: 'Tus fichas avanzan hacia la esquina de abajo a la derecha: ahí está tu casa. Tira los dados para ver cuánto.', en: () => '[data-listo]' },
    { k: 'dobles', si: e => e.turno === 0 && e.dados.length === 4, t: e => `¡Dobles! En vez de dos movimientos, te tocan cuatro de ${e.dados[0]}.` },
    { k: 'casa', si: e => e.turno === 0 && e.dados.length > 0 && !e.barra[0] && e.t.every((x, i) => x <= 0 || i < 6), t: 'Ya tienes todas en casa. Ahora sácalas: escoge una y tócala en la orilla derecha. Gana quien saca las quince.' },
    { k: 'mueve', si: e => e.turno === 0 && e.dados.length > 0, t: e => `Te salió ${lista(e.tiro.map(String))}. ${TOCA} una ficha tuya y se marca a dónde puede ir. Puedes mover dos fichas, o la misma dos veces.` },
    { k: 'dos', si: e => e.turno === 0 && e.dados.length > 0, t: 'Procura dejar tus fichas de dos en dos: así el otro no puede caer ahí. Una sola corre peligro de irse a la barra.', lee: true },
    { k: 'pega', si: e => e.turno === 0 && e.dados.length > 0 && e.barra[1] > 0, t: 'Le mandaste una a la barra. Mientras no la meta, no puede mover nada más.', lee: true },
  ]),
  conquian: guia<Conquian>([
    { k: 'empieza', si: () => true, t: 'Tienes ocho cartas y gana quien baja nueve. Se bajan en juegos de tres o más: del mismo número, o seguidas del mismo palo.', lee: true },
    { k: 'destapa', si: e => !!e.tapada, t: `Te toca sacar del montón. ${TOCA} el montón para destapar tu carta.`, en: () => '.mazo-solo' },
    { k: 'tira', si: e => e.turno === 0 && e.fase === 'tira', t: `Bajaste juego. Ahora tira una de tu mano: escoge la que menos se junte con las otras, y piensa si le sirve a la IA.`, en: () => '.mano-esp button' },
    { k: 'baja', si: e => sirve(e) && posibles(e, 0).length > 0, t: e => `Salió ${nombreEspanol(e.sale!).toLowerCase()} y hace juego con las tuyas. Aquí están las formas de bajarla.`, en: () => '.cq-ops > div button' },
    { k: 'nada', si: e => sirve(e) && !posibles(e, 0).length, t: 'La del centro no hace juego con las tuyas: pasa. Esa carta nunca se guarda en la mano.', en: () => '.mandos-solo .boton.oscuro' },
    { k: 'agrega', si: e => sirve(e) && posibles(e, 0).some(b => b.en !== null), t: 'Esta también se le puede agregar a un juego que ya bajaste. Ayuda a llegar a nueve.', en: () => '.cq-ops > div button' },
    { k: 'paso', si: e => sirve(e) && posibles(e, 0).length > 0 && bajadas(e, 0) > 0, t: 'No siempre conviene bajar. Si te rompe algo mejor que traes en la mano, puedes pasar.', lee: true },
    { k: 'cerca', si: e => e.turno === 0 && bajadas(e, 0) >= 6, t: 'Ya casi: con tres más bajadas, ganas. Quédate con cartas que le agreguen a lo que ya está en la mesa.', lee: true },
  ]),
  brisca: guia<Brisca>([
    { k: 'triunfo', si: () => true, t: e => `Mandan ${PALOS_ES[paloEspanol(e.manda)].t.toLowerCase()}: ese palo le gana a cualquier otro. En total hay 120 puntos y gana quien junte más de 60.`, lee: true },
    { k: 'sale', si: e => e.turno === 0 && !e.mesa.length, t: 'Sales tú. Empieza con una que no valga puntos y que no sea del palo que manda.', en: e => carta('.mano-esp', e.manos[0].filter(c => !valeBrisca(c) && paloEspanol(c) !== paloEspanol(e.manda))) || '.mano-esp button' },
    { k: 'vale', si: e => e.turno === 0 && e.mesa.length === 1 && valeBrisca(e.mesa[0].c) > 0, t: e => `La IA puso una que vale ${valeBrisca(e.mesa[0].c)}. Gánasela con una más alta del mismo palo, o con una del palo que manda.` },
    { k: 'nada', si: e => e.turno === 0 && e.mesa.length === 1 && !valeBrisca(e.mesa[0].c), t: 'Esa no vale nada. No gastes una buena: tira una barata, o gánala con un as o un tres del mismo palo para asegurar sus puntos.' },
    { k: 'puntos', si: e => e.turno === 0 && e.mazo.length < 32, t: 'Lo que más vale es el as, 11, y el tres, 10. Luego el rey, 4; el caballo, 3; y la sota, 2. Las demás, cero.', lee: true },
    { k: 'final', si: e => e.turno === 0 && !e.mazo.length, t: 'Ya no quedan en el montón. Las últimas tres manos se juegan con lo que traes: guarda el triunfo para la que valga más.' },
  ]),
  escoba: guia<Escoba>([
    { k: 'limpia', si: e => !e.cierre && e.turno === 0 && e.manos[0].some(c => juntan(e.mesa, c).some(l => l.length === e.mesa.length)), t: '¡Puedes limpiar la mesa! Eso es una escoba y vale un punto.', en: e => { const c = e.manos[0].find(x => juntan(e.mesa, x).some(l => l.length === e.mesa.length))!; return `${carta('.mano-esp', [c])},.es-cartas button`; } },
    { k: 'junta', si: e => !e.cierre && e.turno === 0 && !!mejor(e), t: e => { const { c, l } = mejor(e); return `Se trata de juntar 15. Tu ${valeEscoba(c)} con ${lista(l.map(x => `el ${valeEscoba(x)}`))} da quince: escoge primero la tuya y luego ${l.length > 1 ? 'las' : 'la'} de la mesa.`; }, en: e => { const { c, l } = mejor(e); return `${carta('.mano-esp', [c])},${carta('.es-cartas', l)}`; } },
    { k: 'deja', si: e => !e.cierre && e.turno === 0 && !mejor(e), t: 'Ninguna tuya junta 15. Escoge una y déjala en la mesa: de preferencia, una que no le complete 15 a la IA.' },
    { k: 'valen', si: e => !e.cierre && e.turno === 0 && e.mazo.length < 30, t: 'Al acabar la mano hay un punto para quien tenga más cartas, más oros y más sietes, y otro por el siete de oros. Por eso conviene llevarse muchas.', lee: true },
    { k: 'cierre', si: e => !!e.cierre, t: 'Así se cuentan los puntos de la mano. Gana quien llega primero a 11.', lee: true },
  ]),
  reversi: guia<Duelo<Reversi>>([
    { k: 'esquina', si: d => mia(d) && puedo(d.e).some(i => ESQUINAS.includes(i)), t: '¡Una esquina! Tómala: ahí ya nadie te puede voltear la ficha.', en: d => casilla(puedo(d.e).filter(i => ESQUINAS.includes(i))) },
    { k: 'pon', si: d => mia(d), en: d => casilla(puedo(d.e)), t: `${TOCA} una de las casillas marcadas. Tu ficha encierra una fila de las del otro y todas se vuelven tuyas.` },
    { k: 'pocas', si: d => mia(d) && d.e.t.filter(Boolean).length > 7, t: 'Al principio no conviene voltear muchas. Mientras menos tengas, más lugares te quedan para poner.', lee: true },
    { k: 'junto', si: d => mia(d) && d.e.t.filter(Boolean).length > 12, t: 'Evita las casillas pegadas a una esquina vacía: le abres la puerta al otro para que la tome.', lee: true },
    { k: 'final', si: d => mia(d) && d.e.t.filter(Boolean).length > 48, t: 'Ya casi se llena. Ahora sí, voltea todas las que puedas: gana quien tenga más.' },
  ]),
  chinas: guia<Duelo<Chinas>>([
    { k: 'mueve', si: d => mia(d), t: `Lleva tus diez fichas a la punta de enfrente. ${TOCA} una y se marca a dónde puede ir: un paso, o un brinco sobre otra.` },
    { k: 'brinca', si: d => mia(d) && d.e.t.some((x, i) => x === 1 && deFicha(d.e, i).some(m => (m.camino?.length ?? 0) > 1)), t: 'Ya puedes dar varios brincos en un solo turno. Busca la que llegue más lejos.', en: d => casilla(d.e.t.flatMap((x, i) => (x === 1 && deFicha(d.e, i).some(m => (m.camino?.length ?? 0) > 1) ? [i] : []))) },
    { k: 'escalera', si: d => mia(d), t: 'Nadie come a nadie: las fichas del otro también sirven de escalera. Deja las tuyas en fila con un hueco entre ellas.', lee: true },
    { k: 'atras', si: d => mia(d), t: 'No olvides las de hasta atrás. La que se queda sola, sin a quién brincar, tarda muchísimo en llegar.', lee: true },
  ]),
  poker: guia<Poker>([
    { k: 'cierre', si: e => !!e.cierre, t: 'Se acabó la mano: gana la mejor combinación de cinco cartas entre las dos tuyas y las de la mesa. Sigue con la siguiente.' },
    { k: 'par', si: e => e.turno === 0 && e.ronda === 0 && e.a[0].cartas.length === 2 && numIngles(e.a[0].cartas[0]) === numIngles(e.a[0].cartas[1]), t: 'Te tocó un par desde el principio. Es de lo mejor: súbele.' },
    { k: 'mano', si: e => e.turno === 0 && e.ronda === 0, t: 'Estas dos cartas solo las ves tú. Con dos altas o un par, sigue. Con dos chicas y distintas, puedes irte sin perder mucho.' },
    { k: 'mesa', si: e => e.turno === 0 && e.ronda === 1, t: 'Salieron tres cartas que usan todos. Junto a las tuyas dice qué llevas hasta ahora.' },
    { k: 'apuesta', si: e => e.turno === 0 && e.ronda > 0 && e.a[0].puesto < e.alto, t: 'Alguien subió. Igualar es seguir jugando, subir es apretarlo, e irte es perder solo lo que ya pusiste.' },
    { k: 'cuarta', si: e => e.turno === 0 && e.ronda === 2, t: 'Ya van cuatro y falta una. Si con esa completarías algo bueno, vale la pena seguir, si no cuesta mucho.', lee: true },
    { k: 'ultima', si: e => e.turno === 0 && e.ronda === 3, t: 'Ya salieron las cinco. Si llevas dos pares o más, casi siempre vale la pena. Con nada, también puedes subir para asustar.' },
  ]),
  minas: guia<Minas>([
    { k: 'abre', si: e => !e.minas.length, t: `${TOCA} cualquier cuadro. El primero nunca truena.` },
    { k: 'numero', si: e => e.v.filter(x => x === 1).length > 0, t: 'Cada número dice cuántas minas hay en los ocho cuadros de alrededor. Un cuadro sin número no tiene ninguna cerca.', lee: true },
    { k: 'esquina', si: () => true, t: 'Busca un 1 que solo toque un cuadro tapado: ahí está la mina seguro. Y si ya conoces esa mina, lo demás alrededor del 1 está libre.', lee: true },
    { k: 'bandera', si: e => !e.v.includes(2), t: lugar === 'pc' ? 'Cuando sepas dónde hay una, márcala con clic derecho.' : 'Cuando sepas dónde hay una, déjala apretada para ponerle bandera.' },
    { k: 'rapido', si: e => e.v.includes(2), t: `${TOCA} un número que ya tiene sus banderas y se abre lo que falta a su alrededor.`, lee: true },
  ]),
  nono: guia<unknown>([
    { k: 'que', si: () => true, t: 'Los números de cada renglón y columna dicen cuántos cuadros seguidos van pintados. Con «2 1» van dos juntos, por lo menos un hueco, y luego uno.', lee: true },
    { k: 'grande', si: () => true, t: 'Empieza por los números más grandes. Un 5 en un renglón de cinco se pinta completo.', lee: true },
    { k: 'arrastra', si: () => true, t: lugar === 'pc' ? 'Haz clic para pintar, o arrastra para pintar varios de un jalón.' : 'Toca para pintar, o arrastra el dedo para pintar varios de un jalón.', lee: true },
    { k: 'cruz', si: () => true, t: 'Con la cruz marcas los que seguro van vacíos. Ayuda mucho: lo que queda libre casi se pinta solo.', lee: true },
    { k: 'pista', si: () => true, t: 'Si te atoras, la pista pinta uno y te dice de qué renglón o columna sale. Al acabar aparece un dibujo.', lee: true },
  ]),
};
