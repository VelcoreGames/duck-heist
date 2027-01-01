import { lugar } from './lugar';
import type { Op } from './tipos';

/** Algo que se escoge antes de empezar. `si` dice cuándo se enseña, según lo demás que se escogió. */
export interface Opcion { k: string; t: string; l: [string, string][]; def: string; si?: (op: Op) => boolean; }
/** En qué se mide la mejor marca. Con tiempo, movimientos o lo que queda, la mejor es la menor. */
export type Mide = 'seg' | 'movs' | 'quedan' | 'puntos' | 'fichas' | 'rondas';
export interface Juego { id: string; t: string; sub: string; ops: Opcion[]; mide?: Mide; como: string[]; }

const NIVEL: Opcion = { k: 'nivel', t: 'Nivel', l: [['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']], def: 'normal' };
const nivelSi: Opcion = { ...NIVEL, si: op => op.con !== 'dos' };
const CON: Opcion = { k: 'con', t: 'Contra quién', l: [['ia', 'La IA'], ['dos', 'Alguien aquí']], def: 'ia' };
const sale = (t = 'Quién empieza', yo = 'Yo', ia = 'La IA'): Opcion => ({ k: 'sale', t, l: [['yo', yo], ['ia', ia], ['azar', 'Al azar']], def: 'yo', si: op => op.con !== 'dos' });
const CONTRA = [CON, nivelSi, sale()];

const LISTA = {
  // Tableros
  ajedrez: { t: 'Ajedrez', sub: 'Jaque mate a la IA', ops: [CON, nivelSi, sale('Juegas con', 'Blancas', 'Negras')], como: ['Gana quien le da jaque mate al rey del otro: lo ataca y ya no tiene cómo salvarse.', 'Toca una pieza y se marca a dónde puede ir. Toca ahí y se mueve.', 'Están todas las reglas: enroque (mueve el rey dos casillas), peón al paso y coronar. Al llegar al final, escoges en qué se convierte tu peón.', 'Es empate si alguien no puede moverse y no está en jaque, si la posición se repite tres veces, o si pasan 50 jugadas sin comer ni mover un peón.'] },
  damas: { t: 'Damas', sub: 'Brinca y come en diagonal', ops: CONTRA, como: ['Las fichas avanzan una casilla en diagonal. Si junto hay una del otro y atrás está vacío, la brincas y te la comes.', 'Comer es obligatorio, y si puedes seguir comiendo, sigues. Entre varias, hay que comer la mayor cantidad.', 'La que llega al fondo se vuelve dama: se mueve y come a lo largo de toda la diagonal.', 'Gana quien deja al otro sin fichas o sin poder moverse.'] },
  chinas: { t: 'Damas chinas', sub: 'Cruza la estrella brincando', ops: [{ k: 'gente', t: 'Cuántos juegan', l: [['2', '2'], ['3', '3'], ['4', '4'], ['6', '6']], def: '2' }, { ...CON, t: 'Con quién', l: [['ia', 'La IA'], ['dos', 'Todos aquí']] }, nivelSi], como: ['Gana quien pasa primero sus 10 fichas a la punta de enfrente.', 'En tu turno mueves una ficha: un paso a un hoyo vecino, o brincas sobre otra, tuya o ajena, si atrás está vacío.', 'Después de un brinco puedes seguir brincando, y nadie come a nadie. Por eso conviene hacer caminos largos.', 'Por las puntas de los demás solo se pasa: no te puedes quedar ahí.'] },
  reversi: { t: 'Voltea', sub: 'Encierra fichas y hazlas tuyas', ops: CONTRA, como: ['Pon una ficha de modo que encierre una fila de fichas del otro entre la nueva y otra tuya. Las encerradas se voltean y son tuyas.', 'Vale en las ocho direcciones, y todas a la vez.', 'Si no puedes voltear ninguna, pierdes el turno. Cuando nadie puede, gana quien tiene más.', 'Las esquinas valen oro: ya nadie te las puede voltear.'] },
  cuatro: { t: 'Cuatro en línea', sub: 'Las fichas caen hasta abajo', ops: CONTRA, como: ['Escoge una columna: tu ficha cae hasta donde tope.', 'Gana quien junta cuatro seguidas: acostadas, paradas o en diagonal.', 'Si se llena el tablero, es empate.'] },
  gato: { t: 'Gato', sub: 'Tres en línea, el de siempre', ops: CONTRA, como: ['Pon tu marca en un cuadro vacío. Gana quien junta tres en línea.', 'En difícil la IA no se equivoca: lo mejor que se puede es empatar.'] },
  cinco: { t: 'Cinco en línea', sub: 'El gato en grande', ops: CONTRA, como: ['Pon una ficha en cualquier cruce vacío. Gana quien junta cinco seguidas, en cualquier dirección.', 'Una fila de tres con las dos puntas libres ya es peligrosa: tápala.'] },
  molino: { t: 'Molino', sub: 'Junta tres y quita una', ops: CONTRA, como: ['Primero cada quien pone sus 9 fichas, una por turno. Luego se mueven a un punto vecino siguiendo las líneas.', 'Cada vez que juntas tres en una línea haces molino y le quitas una ficha al otro. Las que están en un molino se salvan, si hay otras.', 'Con solo tres fichas puedes brincar a donde quieras.', 'Pierde quien se queda con dos fichas o sin poder moverse.'] },
  timbiriche: { t: 'Timbiriche', sub: 'Une puntos y cierra cuadros', ops: [CON, nivelSi, { k: 'tam', t: 'Tamaño', l: [['4', '4 × 4'], ['5', '5 × 5'], ['6', '6 × 6']], def: '5' }, sale()], como: ['En tu turno pones una raya entre dos puntos vecinos.', 'Quien pone la cuarta raya de un cuadro se lo queda y vuelve a tirar.', 'Gana quien cierra más cuadros. Cuidado con la tercera raya: le regala el cuadro al otro.'] },
  mancala: { t: 'Mancala', sub: 'Siembra y junta semillas', ops: CONTRA, como: ['Toca uno de tus hoyos, los de abajo: sus semillas se siembran de una en una hacia la derecha, contando tu casa y brincándose la del otro.', 'Si la última cae en tu casa, vuelves a tirar.', 'Si la última cae en un hoyo tuyo vacío, te llevas esa y las del hoyo de enfrente.', 'Cuando un lado se vacía, el otro recoge las suyas. Gana quien junta más en su casa.'] },
  naval: { t: 'Batalla naval', sub: 'Hunde la flota de la IA', ops: [NIVEL], como: ['Acomoda tus cinco barcos: toca uno para girarlo o arrástralo a otro lugar.', 'Luego tiren por turnos. Si le pegas, vuelves a tirar. Si cae al agua, le toca a la IA.', 'Un barco se hunde cuando le pegas en todas sus casillas. Gana quien hunde los cinco.', 'La IA no ve dónde están tus barcos.'] },
  backgammon: { t: 'Backgammon', sub: 'Tira los dados y saca tus fichas', ops: [CON, nivelSi], como: ['Tus fichas avanzan hacia tu casa, la esquina de abajo a la derecha, lo que digan los dos dados. Con dobles mueves cuatro veces.', 'No puedes caer donde el otro tiene dos o más. Si tiene una sola, la mandas a la barra.', 'Quien tiene fichas en la barra debe meterlas antes de mover otra cosa.', 'Con las 15 en tu casa, las vas sacando. Gana quien saca todas.'] },
  domino: { t: 'Dominó', sub: 'Uno contra uno o en parejas', ops: [{ k: 'gente', t: 'Cómo', l: [['uno', 'Contra la IA'], ['parejas', 'En parejas']], def: 'uno' }, NIVEL], como: ['Pon una ficha que tenga el número de alguna punta. Si no traes, robas del montón; si ya no hay, pasas.', 'Gana la mano quien se queda sin fichas, y se lleva los puntos que les quedaron a los demás. Si se tranca, gana quien trae menos puntos.', 'Uno contra uno se juega a 50 puntos. En parejas, a 100: tu compañero está enfrente y también es la IA.'] },
  // Cartas contra la IA
  ultima: { t: 'Última carta', sub: 'Quédate sin cartas primero', ops: [{ k: 'gente', t: 'Cuántos juegan', l: [['2', '2'], ['3', '3'], ['4', '4']], def: '3' }, NIVEL], como: ['Pon una carta del mismo color o del mismo número que la de arriba. Si no tienes, toma una.', 'Salta le quita el turno al que sigue, Voltea cambia la dirección y +2 le da dos. Las de cuatro colores van con todo y tú escoges el color; la que dice +3 además le da tres a quien quieras.', 'Cuando te vaya a quedar una sola, toca "¡Última carta!" antes de ponerla. Si se te olvida, tomas dos.'] },
  conquian: { t: 'Conquián', sub: 'Baja nueve cartas', ops: [NIVEL], como: ['Con baraja española. Gana quien baja primero 9 cartas.', 'Sale una carta al centro. Si con dos o más de tu mano hace juego, bájalas: tres o más del mismo número, o seguidas del mismo palo. También le puedes agregar a un juego que ya bajaste.', 'Después de bajar, tiras una de tu mano, y al otro le puede servir.', 'La carta del centro nunca se guarda en la mano: se usa ahí o pasa.'] },
  poker: { t: 'Póker', sub: 'Texas, con fichas de mentiras', ops: [{ k: 'gente', t: 'Cuántos juegan', l: [['2', '2'], ['3', '3'], ['4', '4']], def: '3' }, NIVEL], como: ['Cada quien tiene dos cartas y en la mesa salen hasta cinco. Gana la mejor mano de cinco cartas.', 'En cada vuelta puedes igualar, subir o irte. Si todos se van, el bote es tuyo sin enseñar.', 'De menor a mayor: carta alta, par, dos pares, tercia, escalera, color, full, póker y escalera de color.', 'Las fichas son de mentiras: gana quien deja a los demás sin nada.'] },
  veintiuna: { t: 'Veintiuna', sub: 'Diez manos contra la casa', ops: [], mide: 'fichas', como: ['Acércate a 21 sin pasarte y gánale a la casa. Las figuras valen 10 y el as, 1 u 11.', 'Apuestas antes de ver tus cartas. Puedes pedir, plantarte, doblar (una carta más por el doble) o separar un par.', 'Con 21 en las dos primeras cobras la apuesta y media. La casa pide hasta llegar a 17.', 'Empiezas con 100 fichas de mentiras y juegas diez manos: a ver con cuántas acabas.'] },
  brisca: { t: 'Brisca', sub: 'Baraja española y triunfo', ops: [NIVEL], como: ['Cada quien pone una carta. Se lleva las dos la más alta del palo que salió, o el triunfo: el palo de la carta que está debajo del montón.', 'Valen el as 11, el tres 10, el rey 4, el caballo 3 y la sota 2. Las demás, nada.', 'Quien gana toma carta primero y vuelve a salir. En total hay 120 puntos: gana quien junta más de 60.'] },
  escoba: { t: 'Escoba', sub: 'Junta quince con la mesa', ops: [NIVEL], como: ['Pon una carta que junto con una o más de la mesa sume 15 y te las llevas todas. La sota vale 8, el caballo 9 y el rey 10.', 'Si limpias la mesa es escoba: un punto.', 'Al acabar la mano hay puntos por tener más cartas, más oros, más sietes y el siete de oros.', 'Gana quien llega primero a 11.'] },
  // Solitarios
  solitario: { t: 'Solitario', sub: 'El clásico, en cuatro palos', ops: [{ k: 'cartas', t: 'Del mazo salen', l: [['1', 'De una en una'], ['3', 'De tres en tres']], def: '1' }], mide: 'seg', como: ['Sube cada palo a su casa, del as al rey.', 'En la mesa se acomodan de mayor a menor y alternando rojo y negro. A una columna vacía solo va un rey.', 'Toca una carta y se va sola a donde más conviene, o arrástrala.', 'Todos los repartos se pueden ganar.'] },
  spider: { t: 'Araña', sub: 'Diez columnas y dos barajas', ops: [{ k: 'palos', t: 'Palos', l: [['1', 'Uno'], ['2', 'Dos'], ['4', 'Cuatro']], def: '1' }], mide: 'seg', como: ['Arma filas del rey al as del mismo palo. Cada fila completa se va sola. Gana quien arma las ocho.', 'Puedes poner una carta sobre cualquiera que valga uno más, pero solo se mueven juntas las del mismo palo.', 'El montón da una carta a cada columna, y no puede haber columnas vacías al repartir.', 'Con uno y con dos palos, todos los repartos se pueden ganar.'] },
  blanca: { t: 'Carta Blanca', sub: 'Todo a la vista, pura cabeza', ops: [], mide: 'seg', como: ['Todas las cartas están destapadas. Sube cada palo a su casa, del as al rey.', 'Tienes cuatro celdas para dejar cartas un rato. En la mesa se acomodan de mayor a menor, alternando rojo y negro.', 'Mientras más celdas y columnas vacías tengas, más cartas puedes mover juntas.', 'Todos los repartos se pueden ganar.'] },
  trece: { t: 'Suma trece', sub: 'Desarma la pirámide', ops: [], mide: 'seg', como: ['Quita de dos en dos las cartas que sumen 13. La jota vale 11, la reina 12 y el rey, 13: se va solo.', 'Solo cuentan las que no tienen otra encima, la del montón y la del descarte.', 'Al montón le puedes dar tres vueltas.', 'Todos los repartos se pueden ganar.'] },
  picos: { t: 'Tres picos', sub: 'Una más o una menos', ops: [], mide: 'puntos', como: ['Quita las cartas destapadas que valgan una más o una menos que la de abajo. El as va con el dos y con el rey.', 'Si no hay, saca otra del montón.', 'Mientras más cartas quites seguidas, más puntos vale cada una.', 'Todos los repartos se pueden ganar.'] },
  // Números y lógica
  sudoku: { t: 'Sudoku', sub: 'Del 1 al 9, sin repetir', ops: [NIVEL], mide: 'seg', como: ['Llena cada renglón, cada columna y cada cuadro de 3 × 3 con los números del 1 al 9, sin repetir.', 'Con el lápiz apuntas los que podrían ir.', 'Cada sudoku tiene una sola solución.'] },
  minas: { t: 'Buscaminas', sub: 'Se resuelve pensando, sin adivinar', ops: [NIVEL], mide: 'seg', como: ['Destapa todo el campo sin tocar una mina. El número dice cuántas minas hay alrededor.', 'Déjalo apretado, o cambia a la bandera, para marcar dónde hay una.', 'Toca un número que ya tiene sus banderas y destapas lo que le falta alrededor.', 'La primera nunca truena, y siempre hay forma de saber cuál sigue.'] },
  dosmil: { t: '2048', sub: 'Junta iguales y duplica', ops: [], mide: 'puntos', como: ['Desliza el dedo: todas las fichas se van para ese lado.', 'Dos iguales que chocan se vuelven una del doble. Cada vez sale una nueva.', 'La meta es llegar a 2048, y de ahí, hasta donde aguantes.'] },
  nono: { t: 'Dibujo escondido', sub: 'Los números dicen qué pintar', ops: [{ k: 'tam', t: 'Tamaño', l: [['5', '5 × 5'], ['10', '10 × 10'], ['15', '15 × 15']], def: '10' }], mide: 'seg', como: ['Los números dicen cuántos cuadros seguidos van pintados en ese renglón o columna. Entre grupo y grupo hay por lo menos uno vacío.', 'Con la cruz marcas los que seguro van vacíos.', 'Al final aparece un dibujo.'] },
  quince: { t: 'Quince', sub: 'Ordena los números', ops: [{ k: 'tam', t: 'Tamaño', l: [['3', '3 × 3'], ['4', '4 × 4'], ['5', '5 × 5']], def: '4' }], mide: 'movs', como: ['Toca una ficha que esté en línea con el hueco y se recorre, junto con las de en medio.', 'Déjalas en orden, con el hueco al final.'] },
  hanoi: { t: 'Torres de Hanói', sub: 'De uno en uno', ops: [{ k: 'tam', t: 'Discos', l: [['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7']], def: '4' }], mide: 'movs', como: ['Pasa toda la torre al último poste.', 'Mueves un disco a la vez, y uno grande nunca va encima de uno chico.'] },
  // Palabras
  secreta: { t: 'Palabra secreta', sub: 'Cinco letras, seis intentos', ops: [{ k: 'modo', t: 'Cuál', l: [['dia', 'La de hoy'], ['libre', 'Otra al azar']], def: 'dia' }], como: ['Adivina la palabra de cinco letras en seis intentos.', 'Verde: la letra va ahí. Amarillo: está, pero en otro lugar. Gris: no está.', 'La de hoy es la misma para todos. Se escribe sin acentos, y la ñ cuenta como letra.'] },
  adivina: { t: 'Adivina la palabra', sub: 'Salva los globos letra por letra', ops: [NIVEL], como: ['Te decimos de qué tema es. Escoge letras hasta completar la palabra.', 'Cada letra que no está truena un globo. Si se acaban los seis, pierdes.'] },
  sopa: { t: 'Sopa de letras', sub: 'Encuentra las palabras', ops: [NIVEL], mide: 'seg', como: ['Desliza el dedo desde la primera letra hasta la última.', 'En fácil van derecho o para abajo. En normal también en diagonal. En difícil, hasta al revés.'] },
  // Vista y maña
  bloques: { t: 'Bloques', sub: 'Acomoda y llena filas', ops: [], mide: 'puntos', como: ['Arrastra las figuras al cuadro. Cuando se llena un renglón o una columna, se borra.', 'Si borras varias de un jalón, o turno tras turno, ganas más puntos.', 'Se acaba cuando ninguna de las que tienes cabe.'] },
  mahjong: { t: 'Mahjong', sub: 'Quita las fichas de dos en dos', ops: [{ ...NIVEL, t: 'Tamaño', l: [['facil', 'Chico'], ['normal', 'Mediano'], ['dificil', 'Grande']] }], mide: 'seg', como: ['Quita parejas iguales hasta que no quede ninguna.', 'Una ficha se puede quitar si no tiene nada encima y está libre de un lado, izquierdo o derecho.', 'Siempre hay forma de acabar. Si te atoras, revuélvelas.'] },
  memoria: { t: 'Memoria', sub: 'Encuentra las parejas', ops: [{ k: 'tam', t: 'Cartas', l: [['12', '12'], ['20', '20'], ['30', '30']], def: '20' }], mide: 'movs', como: ['Voltea dos cartas. Si son iguales, se quedan; si no, se tapan.', 'Encuentra todas las parejas en los menos intentos que puedas.'] },
  tubos: { t: 'Ordena los colores', sub: 'Un color en cada tubo', ops: [{ ...NIVEL, l: [['facil', '5 colores'], ['normal', '7 colores'], ['dificil', '10 colores']], t: 'Colores' }], mide: 'movs', como: ['Toca un tubo y luego otro: se pasa el color de arriba, si el otro está vacío o tiene el mismo color y cabe.', 'Ganas cuando cada tubo tiene un solo color.', 'Siempre hay forma de acabar.'] },
  senku: { t: 'Brinca y quita', sub: 'Deja una sola ficha', ops: [], mide: 'quedan', como: ['Brinca una ficha sobre otra hacia un hoyo vacío y quitas la que brincaste.', 'Solo se brinca derecho, no en diagonal.', 'La meta es que quede una. Si es la del centro, es perfecto.'] },
  repite: { t: 'Repite la melodía', sub: 'Escucha, mira y repite', ops: [], mide: 'rondas', como: ['Se prenden los colores en orden. Tócalos igual.', 'Cada ronda agrega uno y va un poco más rápido. ¿Hasta cuál llegas?'] },
} satisfies Record<string, Omit<Juego, 'id'>>;

export type Id = keyof typeof LISTA;
/** En la computadora no hay dedo: se dice con el ratón y el teclado. */
const EN_PC: [RegExp, string][] = [
  [/^Desliza el dedo: todas/, 'Usa las flechas del teclado o arrastra con el ratón: todas'], [/^Desliza el dedo desde/, 'Arrastra desde'], [/^Déjalo apretado, o cambia a la bandera,/, 'Haz clic derecho, o cambia a la bandera,'],
  [/^Toca una ficha que esté en línea con el hueco y se recorre/, 'Haz clic en una ficha que esté en línea con el hueco, o usa las flechas, y se recorre'], [/^Con el lápiz apuntas los que podrían ir\.$/, 'Con el lápiz apuntas los que podrían ir. Puedes usar las flechas y los números del teclado; la barra espaciadora prende el lápiz.'],
  [/^Te decimos de qué tema es\. Escoge letras/, 'Te decimos de qué tema es. Escoge letras, también con el teclado,'], [/^(Adivina la palabra de cinco letras en seis intentos)\.$/, '$1. Escríbela con el teclado y prueba con Enter.'],
  [/\bToca ahí y/, 'Haz clic ahí y'], [/\bToca /g, 'Haz clic en '], [/: toca uno/, ': haz clic en uno'], [/\btoca "/, 'haz clic en "'], [/\bTócalos igual/, 'Haz clic en ellos igual'],
];
const aqui = (t: string) => (lugar === 'pc' ? EN_PC.reduce((a, [de, por]) => a.replace(de, por), t) : t);
export const JUEGOS = Object.entries(LISTA).map(([id, j]) => ({ id, ...j, como: j.como.map(aqui) })) as (Juego & { id: Id })[];
export const juegoDe = (id: string | null) => JUEGOS.find(j => j.id === id) ?? null;
export const GRUPOS: { g: string; t: string; corto: string; l: Id[] }[] = [
  { g: 'tableros', t: 'Tableros contra la IA', corto: 'Tableros', l: ['ajedrez', 'damas', 'chinas', 'domino', 'cuatro', 'reversi', 'naval', 'timbiriche', 'gato', 'cinco', 'molino', 'mancala', 'backgammon'] },
  { g: 'cartas', t: 'Cartas contra la IA', corto: 'Cartas', l: ['ultima', 'conquian', 'poker', 'veintiuna', 'brisca', 'escoba'] },
  { g: 'solitarios', t: 'Solitarios', corto: 'Solitarios', l: ['solitario', 'spider', 'blanca', 'trece', 'picos'] },
  { g: 'pensar', t: 'Para pensar', corto: 'Pensar', l: ['sudoku', 'minas', 'dosmil', 'nono', 'quince', 'hanoi', 'senku'] },
  { g: 'palabras', t: 'Palabras', corto: 'Palabras', l: ['secreta', 'sopa', 'adivina'] },
  { g: 'mana', t: 'Vista y maña', corto: 'Maña', l: ['bloques', 'mahjong', 'tubos', 'memoria', 'repite'] },
];
export const grupoDe = (id: string) => GRUPOS.find(g => g.l.includes(id as Id))?.g ?? 'tableros';
/** Lo que se ve al abrir un juego: lo último que escogió o lo normal. */
export const opDe = (j: Juego, antes: Op): Op => Object.fromEntries(j.ops.map(o => [o.k, o.l.some(([v]) => v === antes[o.k]) ? antes[o.k] : o.def]));
/** Solo lo que cuenta con lo escogido: contra alguien de aquí no hay nivel. */
export const opLimpia = (j: Juego, op: Op): Op => Object.fromEntries(j.ops.filter(o => !o.si || o.si(op)).map(o => [o.k, op[o.k]]));
/** "Difícil · 5 × 5". */
export const dichoOp = (j: Juego, op: Op) => j.ops.filter(o => op[o.k] && o.k !== 'sale' && !(o.k === 'con' && op.con === 'ia')).map(o => { const v = o.l.find(([x]) => x === op[o.k])?.[1] ?? ''; return o.k === 'gente' && /^\d$/.test(v) ? `${v} jugadores` : o.t === 'Discos' ? `${v} discos` : o.k === 'palos' ? (v === 'Uno' ? 'Un palo' : `${v} palos`) : o.t === 'Cartas' ? `${v} cartas` : v; }).join(' · ');

const n = (x: number) => x.toLocaleString('es-MX');
export const reloj = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
const uno = (x: number, a: string, b: string) => `${n(x)} ${x === 1 ? a : b}`;
export const medida = (m: Mide, v: number) => (m === 'seg' ? reloj(v) : m === 'movs' ? uno(v, 'movimiento', 'movimientos') : m === 'quedan' ? `${v === 1 ? 'Quedó' : 'Quedaron'} ${v}` : m === 'puntos' ? uno(v, 'punto', 'puntos') : m === 'fichas' ? uno(v, 'ficha', 'fichas') : uno(v, 'ronda', 'rondas'));
export const menosEsMejor = (m?: Mide) => m === 'seg' || m === 'movs' || m === 'quedan';

/** Los textos de adentro de los juegos. */
export const S = {
  volver: 'Volver',
  siguen: 'Sigue donde ibas', hace: 'Empezado', jugar: 'Jugar', seguir: 'Seguir la partida', nueva: 'Empezar otra', otraVez: 'Otra vez', otroJuego: 'Otro juego', cambiar: 'Cambiar nivel', cambiarOp: 'Cambiar opciones',
  menu: 'Menú del juego', como: 'Cómo se juega', rendirse: 'Empezar de nuevo', seguroNueva: '¿Empiezas de nuevo?', seguroSub: 'Se pierde esta partida.', siNueva: 'Sí, empezar de nuevo', no: 'No, seguir jugando', marcas: 'Tus marcas',
  deshacer: 'Deshacer', pista: 'Pista', listo: 'Listo',
  jugadas: 'Jugadas', ganadas: 'Ganadas', racha: 'Racha', mejorRacha: 'Mejor racha', mejor: 'Mejor', nuevaMarca: '¡Tu mejor marca!', tiempo: (s: number) => `Tiempo: ${reloj(s)}`, pausado: 'Cargando…',
  tuTurno: 'Te toca', piensa: 'La IA está pensando…', turnoDe: (q: string) => `Le toca a ${q}`, ia: 'La IA', tu: 'Tú', yo: 'Yo', ia_n: (i: number) => `IA ${i}`,
  ganaste: '¡Ganaste!', perdiste: 'Ganó la IA', empate: 'Empate', ganaUno: (q: string) => `¡Ganó ${q}!`,
  noSePuede: 'Ahí no se puede.', sinPista: 'Desde aquí ya no hay salida. Deshaz unos pasos.',
  falla: 'No se pudo abrir este juego. Revisa tu internet y vuelve a intentar.', reintentar: 'Reintentar',
};
export const PORQUE: Record<string, string> = {
  mate: 'Jaque mate.', ahogado: 'Quien tocaba no está en jaque, pero no puede mover nada.', repeticion: 'La misma posición salió tres veces.', cincuenta: 'Pasaron 50 jugadas sin comer ni mover un peón.', material: 'Con esas piezas nadie puede dar mate.',
  encerrado: 'El otro ya no se puede mover.', sinFichas: 'El otro se quedó sin fichas.', vueltas: 'Llevan muchas jugadas sin que pase nada.', llego: 'Ya están las diez del otro lado.',
};
