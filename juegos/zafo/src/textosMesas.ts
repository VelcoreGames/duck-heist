import type { JuegoMesa, UltimoMesa } from './tipos';
import { nombreEspanol, nombreIngles, numIngles } from './baraja.ts';

/** "el siete de oros", "la sota de copas". */
const laCarta = (n: number) => { const t = nombreEspanol(n).toLowerCase(); return `${t.startsWith('sota') ? 'la' : 'el'} ${t}`; };

/** "el 7 de corazones", "la reina de picas". */
export const laInglesa = (n: number) => { const t = nombreIngles(n).toLowerCase(); return `${/^(jota|reina)/.test(t) ? 'la' : 'el'} ${t}`; };

/** Los juegos de mesa que llegaron después de los primeros nueve. */
export const MESAS_NUEVAS = ['piramide', 'autobus', 'pirinola', 'presidente', 'dudo', 'conquian', 'memorama', 'papelitos', 'rummy'] as const;
export type MesaNueva = typeof MESAS_NUEVAS[number];
export const esMesaNueva = (j: string): j is MesaNueva => (MESAS_NUEVAS as readonly string[]).includes(j);

/** Los castigos de La pirámide y El autobús. Con el modo tragos prendido se vuelven tragos. */
export const castigos = (n: number, tragos: boolean) => (tragos ? (n === 1 ? '1 trago' : `${n} tragos`) : n === 1 ? '1 castigo' : `${n} castigos`);
const VARIAS = ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'reinas', 'reyes', 'ases'], UNA = ['un dos', 'un tres', 'un cuatro', 'un cinco', 'un seis', 'un siete', 'un ocho', 'un nueve', 'un diez', 'una jota', 'una reina', 'un rey', 'un as'];
/** "un siete", "3 reinas". */
export const iguales = (n: number, carta: number) => (n === 1 ? UNA[numIngles(carta)] : `${n} ${VARIAS[numIngles(carta)]}`);
const DADOS = ['', 'unos', 'doses', 'treses', 'cuatros', 'cincos', 'seises'], DADO = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
export const dados = (n: number, cara: number) => `${n} ${n === 1 ? DADO[cara] : DADOS[cara]}`;
export const CARAS_PIRINOLA = [
  { t: 'Toma uno', d: 'Del centro.' }, { t: 'Toma dos', d: 'Del centro.' }, { t: '¡Toma todo!', d: 'El centro completo.' },
  { t: 'Pon uno', d: 'Al centro.' }, { t: 'Pon dos', d: 'Al centro.' }, { t: 'Todos ponen', d: 'Una ficha cada quien.' },
];
export const PALOS_EN = ['Picas', 'Corazones', 'Tréboles', 'Diamantes'];

/** Un número con su signo de menos, no con guion. */
export const conMenos = (n: number) => `${n}`.replace('-', '−');

export const J = {
  quedoFuera: 'Quedó fuera', eraVerdad: '¡Era verdad!', eraMentira: '¡Era mentira!', meSirve: '¡Me sirve!', par: '¡Par!',
  // La pirámide.
  yaLasSabes: 'Ya te las sabes', aVoltear: '¡Empieza la pirámide!', aVoltearSub: 'Cualquiera puede voltear la primera.', memoriza: 'Apréndete tus cartas', memorizaSub: 'Luego se tapan y tienes que acordarte en qué lugar va cada una.', yaMemorice: 'Ya me las aprendí', memorizan: 'Los demás siguen aprendiéndose las suyas.', voltear: 'Voltear la que sigue', volteaPrimera: 'Voltear la primera', valeFila: (t: string) => `Vale ${t}`, tienes: (c: string) => `¿Tienes ${c}?`, tienesSub: 'Si la tienes, o quieres que lo crean, escoge a quién le das.', darA: '¿A quién le das?', teDa: (n: string, t: string) => `${n} te da ${t}`, teDaSub: (c: string) => `Dice que tiene ${c}. ¿Le crees?`, leCreo: 'Le creo', loDudo: 'Lo dudo', dobleSi: 'Si dudas, quien quede mal se lleva el doble.', enseña: '¡Dudan de ti!', enseñaSub: (c: string) => `Enseña ${c}. Toca la carta tapada donde crees que está.`, esperaA: (n: string) => `Falta que conteste ${n}.`, enseñando: (n: string) => `${n} va a enseñar su carta.`, llevas: (t: string) => `Llevas ${t}`, enLugar: (k: number) => `Tu carta ${k}, tapada`, terminarPir: 'Cerrar la mano', menosCastigos: (n: string) => (n === 'tú' ? 'Juntaste menos que nadie' : `${n} juntó menos que nadie`), parejos: 'Todos juntaron lo mismo',
  // El autobús.
  color: '¿Roja o negra?', mayorMenor: '¿Mayor o menor que la tuya?', dentroFuera: '¿Dentro o fuera de las dos?', quePalo: '¿De qué palo?', roja: 'Roja', negra: 'Negra', mayor: 'Mayor', menor: 'Menor', dentro: 'Dentro', fuera: 'Fuera', siFallas: (t: string) => `Si fallas, ${t}. Si sale igual, te salvas.`, siFallasSolo: (t: string) => `Si fallas, ${t}.`, dijiste: (t: string) => `Dijiste: ${t.toLowerCase()}. Puedes cambiarla mientras falta alguien.`, leAtino: 'Le atinó', atinaste: 'Le atinaste', fallaste: 'Fallaste', teSubes: '¡Te subiste al autobús!', seSube: (n: string) => `${n} se subió al autobús`, busSub: 'Para bajarte, atínale a 5 seguidas. Si fallas, empiezas otra vez.', busOtro: (n: string) => `Para bajarse, ${n} tiene que atinarle a 5 seguidas.`, van5: (n: number) => (n === 0 ? 'Van 0 de 5' : `Va${n === 1 ? '' : 'n'} ${n} de 5`), viaje: (n: number) => `Viaje ${n} de 6`, fallaBus: 'Falló: otra vez desde el principio.', seBajo: (n: string) => (n === 'tú' ? 'Te bajaste del autobús' : `${n} se bajó del autobús`), elAutobus: 'El autobús',
  // La pirinola.
  leSalio: (n: string) => (n === 'tú' ? 'Te salió a ti' : `Le salió a ${n}`), afuera: 'Quedaste fuera', tusFichas: 'Tus fichas', gira: 'Girarla', giraTu: 'Te toca girarla', enCentro: 'En el centro', seAcabaron: 'Te quedaste sin fichas. A ver quién gana.', girando: 'Girando…', fichasN: (n: number) => (n === 1 ? '1 ficha' : `${n} fichas`), giros: (n: number, de: number) => `Giro ${n} de ${de}`, quedoCon: (n: number) => (n === 0 ? 'Se quedó sin fichas' : n === 1 ? 'Acabó con 1 ficha' : `Acabó con ${n} fichas`), masFichas: (n: string) => (n === 'tú' ? 'Te llevaste más fichas' : `${n} se llevó más fichas`),
  // Presidente.
  abres: 'Abres tú. Tira una, o varias iguales.', tiraMas: (n: number, c: string) => (n === 1 ? `Tira una más alta que ${c}, o pasa.` : `Tira ${n} iguales más altas, o pasa.`), tirar: (n: number, c: string) => `Tirar ${iguales(n, Number(c))}`, escogeCartas: 'Escoge tus cartas', nadaMasAlta: 'No tienes con qué ganarle.', paso: 'Paso', mesaLimpia: 'Mesa limpia', limpio: (n: string) => (n === 'tú' ? 'Nadie te ganó. Abres con lo que quieras.' : `Nadie le ganó. Abre ${n}.`), pasaste: 'Pasaste. Regresas cuando se limpie la mesa.', saliste: '¡Te quedaste sin cartas!', puesto: (i: number, n: number) => (i === 0 ? 'Presidente' : i === n - 1 ? 'Último lugar' : i === 1 && n >= 4 ? 'Vicepresidente' : `Lugar ${i + 1}`), cambio: 'Antes de empezar', cambioTu: 'Recibiste', cambioDiste: 'Diste', cambioEntre: (a: string, b: string, n: number) => `${a} le dio ${n === 1 ? 'su mejor carta' : `sus ${n} mejores cartas`} a ${b}, y recibió ${n === 1 ? 'la peor' : 'las peores'}.`, eresPresidente: 'Eres Presidente', esPresidente: (n: string) => `${n} quedó de Presidente`, orden: 'Del 3, la más baja, al 2, la más alta.',
  // Dudo.
  tusDados: 'Tus dados', dadosN: (n: number) => (n === 1 ? '1 dado' : `${n} dados`), enTotal: (n: number) => `Hay ${n} dados en la mesa. Los unos valen por cualquiera.`, digo: (n: number, c: number) => `Digo ${dados(n, c)}`, dudo: '¡Dudo!', cuantos: '¿Cuántos?', deCual: '¿De cuál?', masN: 'Uno más', menosN: 'Uno menos', dijo: (n: string, t: string) => (n === 'tú' ? `Dijiste: hay ${t}` : `${n} dice: hay ${t}`), abreTu: 'Abres tú: di cuántos hay de una cara', abreOtro: (n: string) => `Abre ${n}`, subeODuda: 'Sube la cuenta o duda.', hubo: (n: number, c: number) => (n === 0 ? `No había ${DADOS[c]}` : `Había ${dados(n, c)}`), pierdeDado: (n: string) => (n === 'tú' ? 'Pierdes un dado' : `${n} pierde un dado`), otra: 'Otra vuelta', sinDados: 'Te quedaste sin dados. A ver quién gana.', ultimoEnPie: (n: string) => (n === 'tú' ? 'Te quedaste con los últimos dados' : `${n} se quedó con los últimos dados`), salioEn: (i: number, n: number) => (i === n - 1 ? 'Salió primero' : `Salió en el ${n - i}.º`), quedaron: (n: number, tu: boolean) => `${tu ? 'Te' : 'Le'} ${n === 1 ? 'quedó 1 dado' : `quedaron ${n} dados`}`, cara: (c: number) => `Cara de ${DADOS[c]}`, dadoDe: (c: number) => `Dado: ${DADO[c]}`,
  // Conquián.
  destapa: 'Destapa tu carta', destapaSub: 'Toca el montón para voltearla.', vaADestapar: (n: string) => `${n} va a destapar`, sirveSolo: 'Si te sirve, escoge las tuyas que van con ella. Si no, déjala pasar.',
  sirve: '¿Te sirve esta carta?', sirveSub: 'Escoge las tuyas que hacen juego con ella: 3 o más del mismo número, o seguidas del mismo palo.', noEntra: 'No se queda en tu mano: se baja con ella o se deja pasar.', bajar: (n: number) => `Bajar ${n + 1} cartas`, bajarA: 'Agregarla a un juego', escogeJuego: 'Escoge tus cartas', noSirve: 'No me sirve', tiraUna: 'Bajaste juego. Ahora tira una.', tiraOtro: (n: string) => `${n} va a tirar una`, sinJuego: 'Con las que traes no sale ningún juego.',  leSirve: (n: string) => `A ver si le sirve a ${n}`, tusJuegos: 'Tus juegos', susJuegos: (n: string) => `Los de ${n}`, faltanBajar: (n: number) => (n === 1 ? 'Te falta bajar 1' : `Te faltan ${n} por bajar`), llevaBajadas: (n: number) => (n === 1 ? 'Bajó 1' : `Bajó ${n}`), delMonton: 'Del montón', laTiro: (n: string) => (n === 'tú' ? 'La tiraste tú' : `La tiró ${n}`), tablas: 'Se acabaron las cartas: tablas', conquian: '¡Conquián!', ganoConquian: (n: string) => (n === 'tú' ? '¡Conquián! Bajaste 9' : `¡Conquián de ${n}!`), agregar: 'Agregar aquí', agregarA: (t: string) => `Agregar a: ${t}`, quedanMonton: (n: number) => (n === 1 ? 'Queda 1 carta' : `Quedan ${n} cartas`),
  // Rummy 500.
  toma: 'Toma una carta', tomaSub: 'Saca del mazo, o toca una del pozo.', teLlevas: (c: string) => `Te llevas ${c}.`, teLlevasVarias: (k: number, c: string) => `Te llevas ${k} y en este turno usas ${c}.`, delMazo: 'Sacar del mazo', laDeArriba: 'Tomar la de arriba', delPozo: (k: number) => `Tomar ${k} del pozo`, usa: (c: string) => `Baja ${c}`, usaSub: 'Por esa tomaste del pozo. Después puedes tirar.', juega: 'Baja juegos o tira una', teSalio: (c: string) => `Te salió ${c}.`, tomaste: (k: number) => `Tomaste ${k} del pozo.`, juegaSub: 'Tirar una acaba tu turno.',
  tirarla: 'Tirar', bajarlas: 'Bajar', aquiSeBajan: 'Aquí se bajan los juegos', pozo: 'El pozo', pozoVacio: 'El pozo está vacío', enElPozo: (c: string, k: number) => `${c}, en el pozo. ${k === 1 ? 'Es la de arriba.' : `Te llevas ${k}.`}`, mazoCon: (n: number) => `El mazo. ${n === 1 ? 'Queda 1 carta' : `Quedan ${n} cartas`}`, porPalo: 'Juntar por palo', numeroCorto: 'Por número', paloCorto: 'Por palo', porNumero: 'Juntar por número', deMeta: (n: number) => `de ${n}`, llevas_: 'Llevas', tomo: (n: number) => `Tomo ${n}`,
  llevaPts: (t: number, b: number) => `Lleva ${conMenos(t)} puntos${b ? ` y bajó ${b}` : ''}`, cerro: (n: string) => (n === 'tú' ? '¡Cerraste!' : `Cerró ${n}`), sinMazo: 'Se acabó el mazo', hastaMeta: (n: number) => `Gana quien llegue a ${n}.`, ganoRummy: (n: string) => (n === 'tú' ? '¡Ganaste el Rummy!' : `${n} ganó el Rummy`), bajoQuedo: (b: number, r: number, tu: boolean) => (r ? `${tu ? 'Bajaste' : 'Bajó'} ${b} y ${tu ? 'te' : 'le'} quedaron ${r}` : `${tu ? 'Bajaste' : 'Bajó'} ${b}, sin cartas en la mano`),
  // Lotería.
  falsa: '¡En falso!',
  // Memorama.
  volteaDos: 'Voltea dos', volteaDosSub: 'Si son iguales, te ganas ese favor y sigues tú.', volteaOtra: 'Voltea otra', noEran: 'No eran iguales', encontrados: (n: number) => `Pares encontrados: ${n} de 10`, tapada: (i: number) => `Carta ${i}, tapada`, pares: (n: number) => (n === 1 ? '1 par' : `${n} pares`), esPar: (n: string) => (n === 'tú' ? '¡Par! Sigues tú' : `¡Par! Sigue ${n}`), favores: 'Favores que se deben', leDebe: (a: string, b: string) => (a === 'tú' ? `Se lo debes a ${b}` : b === 'tú' ? `Te lo debe ${a}` : `${a} se lo debe a ${b}`), masPares: (n: string) => (n === 'tú' ? 'Encontraste más pares' : `${n} encontró más pares`), empatePares: 'Empataron en pares', verFavor: 'Ver el favor',
  // Papelitos.
  leyeron: 'Los que salieron', enSombrero: 'En el sombrero', escribe: (n: number) => `Escribe ${n} papelitos`, escribeSub: 'Personas, cosas, películas, lo que sea que todos conozcan. Se usan en las tres vueltas.', papel: (i: number) => `Papelito ${i}`, papelEj: ['Un personaje', 'Una película o serie', 'Algo de la casa', 'Un lugar'], echar: 'Echarlos al sombrero', echaste: 'Tus papelitos ya están en el sombrero.', equipo: (i: number) => (i === 0 ? 'Equipo Sol' : 'Equipo Luna'), equipoCorto: (i: number) => (i === 0 ? 'Sol' : 'Luna'), tuEquipo: 'Tu equipo', vueltas: [{ t: 'Explica', d: 'Di lo que quieras, menos lo que dice el papelito.' }, { t: 'Actúa', d: 'Sin hablar y sin hacer sonidos.' }, { t: 'Una palabra', d: 'Solo puedes decir una palabra por papelito.' }], teTocaA: 'Te toca', leTocaA: (n: string) => `Le toca a ${n}`, tienen: (s: number) => `Tienes ${s} segundos para que tu equipo le atine a los que pueda.`, suTurno: 'Su equipo le adivina. Los demás, callados.', tuAdivinas: '¡Adivinen! Es de tu equipo.', ellosAdivinan: 'Le toca al otro equipo. No ayudes.', empezar: 'Sacar papelitos', quedanP: (n: number) => (n === 1 ? 'Queda 1 papelito' : `Quedan ${n} papelitos`), leAtinaron: '¡Le atinaron!', pasar: 'Pasar este', seAcabo: 'Se acabó el tiempo', yaNoHay: '¡Se acabaron los papelitos!', van: (n: number) => (n === 1 ? 'Va 1' : `Van ${n}`), mandar: 'Terminar mi turno', sumaron: (n: number) => (n === 0 ? 'No le atinaron a ninguno' : n === 1 ? 'Le atinaron a 1' : `Le atinaron a ${n}`), finVuelta: (i: number) => `Se acabó la vuelta ${i}`, sigueVuelta: (t: string) => `Sigue: ${t}`, ganoEquipo: (e: string) => `Ganó el ${e}`, empate: 'Empataron los equipos', deUltima: '¿Alcanzaron a decir el último?', siUltima: 'Sí, cuenta', noUltima: 'No alcanzaron',
  va: { rummy: (a: number) => `Mano ${a}`, papelitos: (a: number, b: number) => `Vuelta ${a} de ${b}`, memorama: (a: number, b: number) => `Juego ${a} de ${b}`, pirinola: () => 'Una sola ronda', dudo: () => 'Hasta que quede uno' } as Partial<Record<JuegoMesa, (a: number, b: number) => string>>,
  sigue: { papelitos: 'Siguiente vuelta', memorama: 'Otro juego' } as Partial<Record<JuegoMesa, string>>,
};

/** De qué se trata cada uno, en una o dos frases. */
export const COMO_MESAS: Record<MesaNueva, string> = {
  piramide: 'Apréndete tus cartas. Cuando salga una igual, repartes castigos, la tengas o no. Quien no te crea, que lo diga.',
  autobus: 'Adivina de qué color sale tu carta, luego si es mayor, dentro o fuera, y el palo. Quien más falle se sube al autobús.',
  pirinola: 'La de siempre: toma, pon o toma todo. Gana quien se queda con más fichas.',
  presidente: 'Tira cartas cada vez más altas hasta quedarte sin nada. Quien sale primero manda en la siguiente mano.',
  dudo: 'Cada quien ve solo sus dados y dice cuántos hay entre todos. Sube la cuenta o duda.',
  conquian: 'Baja 9 cartas en juegos de números iguales o seguidas del mismo palo. Con baraja española.',
  rummy: 'Toma una carta, baja juegos de tres o más y tira una. Cada carta bajada suma; la que te quede, resta.',
  memorama: 'Encuentra los pares. Cada par es un favor que te deben.',
  papelitos: 'Escriben papelitos y juegan en equipos: primero explicando, luego con mímica y al final con una sola palabra.',
};

export const REGLAS_MESAS: Record<MesaNueva, string[]> = {
  piramide: ['Cada quien ve sus cartas una vez y se las aprende. Luego se tapan.', 'Se voltean 15 cartas, de la fila de abajo a la punta. Cada fila vale más: de 1 a 5 castigos.', 'Si tienes una del mismo número, le das esos castigos a quien quieras. También puedes mentir.', 'Quien los recibe te cree y se los queda, o duda. Si duda, enseñas la carta: el doble es para quien quede mal.', 'Quien junta menos gana 3 puntos y el segundo lugar 1.', 'Quien junta más le debe a quien juntó menos el favor que salga.'],
  autobus: ['Adivinas cuatro veces: roja o negra, mayor o menor, dentro o fuera de tus dos cartas, y el palo.', 'Fallar vale 1, 2, 3 y 4 castigos. Si sale igual a la que tenías, te salvas.', 'Quien junta más se sube al autobús. Para bajarse tiene que atinarle a 5 seguidas; si falla suma 1 y empieza otra vez.', 'A la sexta falla se baja, para que no se haga eterno.', 'Quien junta menos gana 3 puntos y el segundo lugar 1.', 'Quien se subió le debe a quien juntó menos el favor que salga.'],
  pirinola: ['Todos empiezan con 9 fichas de mentiras y ponen 1 al centro.', 'Por turnos giran la pirinola: toma uno, toma dos, toma todo, pon uno, pon dos o todos ponen.', 'Si el centro se vacía, cada quien pone una.', 'Si te toca poner y ya no tienes, quedas fuera.', 'Se acaba cuando queda una persona o se completan los giros. Más fichas gana 5 puntos, luego 3 y 1.', 'Quien acaba con menos le debe un favor a quien ganó.'],
  presidente: ['Se reparten las cartas. El 3 es la más baja; luego suben hasta el as, y el 2 es la más alta.', 'Quien abre tira una carta, o hasta cuatro del mismo número. Quien sigue tira la misma cantidad, pero más alta, o pasa.', 'Si pasas, esperas a que se limpie la mesa. Se limpia cuando nadie puede más, o cuando cae un 2.', 'Quien sale primero es Presidente: 3 puntos. Desde 4 personas, salir segundo da 1.', 'En la siguiente mano, quien quedó al último le da sus mejores cartas al Presidente y recibe las peores.', 'Quien queda al último le debe al Presidente el favor que salga.'],
  dudo: ['Cada quien tira sus dados y solo ve los suyos.', 'Por turnos dicen cuántos hay de una cara entre todos, como "4 cincos". Los unos valen por cualquiera.', 'Quien sigue tiene que subir la cuenta, o decir ¡Dudo!', 'Al dudar se destapan todos. Si sí los había, pierde un dado quien dudó. Si no, quien lo dijo.', 'Quien se queda sin dados sale. La última persona gana 5 puntos, luego 3 y 1.', 'Quien sale primero le debe un favor a quien ganó.'],
  conquian: ['Cada quien recibe 8 cartas de baraja española. Gana quien baja 9.', 'Los juegos son de 3 o más: el mismo número, o seguidas del mismo palo. Del 7 se pasa a la sota.', 'En tu turno destapas una carta del montón. La usas para bajar un juego, o la dejas pasar a quien sigue. No se queda en la mano.', 'Nadie te avisa si te sirve: si la dejas pasar, ya se fue.', 'Cuando bajas, tiras una de las tuyas, y a quien sigue le puede servir.', 'También puedes agregar la que salió a un juego que ya bajaste.', 'Ganar da 3 puntos. Si se acaba el montón, nadie gana.', 'Quien bajó menos le debe un favor a quien ganó.'],
  rummy: ['Se reparten 13 cartas si son dos personas y 7 si son más. De 5 a 8 personas se juega con dos barajas.', 'En tu turno tomas una carta del mazo o del pozo, bajas lo que quieras y tiras una.', 'Un juego son tres o cuatro del mismo número, o tres o más seguidas del mismo palo. El as va antes del 2 o después del rey.', 'También puedes agregar cartas a los juegos de los demás. Los puntos son para quien las pone.', 'El pozo está a la vista. La de arriba se toma sin más; si quieres una de en medio, te llevas todas las de encima y esa la tienes que bajar en ese turno.', 'Del 2 al 9 valen 5, del 10 al rey valen 10 y el as vale 15. Lo que te quede en la mano se te resta.', 'La mano se acaba cuando alguien se queda sin cartas, o cuando ya no hay mazo.', 'Gana quien llegue primero a la meta. Si empatan arriba, se juega otra mano.', 'Quien quede al último le debe a quien ganó el favor que salga.'],
  memorama: ['Hay 20 cartas tapadas: 10 favores, cada uno dos veces.', 'En tu turno volteas dos. Si son iguales, te las quedas y sigues tú.', 'Cada par es un favor que te deben: en pareja, la otra persona; en grupo, quien iba después de ti.', 'Cada par da 1 punto, y quien encuentra más gana 2 extra.'],
  papelitos: ['Cada quien escribe sus papelitos y se hacen dos equipos.', 'En tu turno sacas papelitos y tu equipo adivina. Cuando le atinen, toca "¡Le atinaron!" y sale otro.', 'Vuelta 1: explica con lo que quieras. Vuelta 2: con mímica. Vuelta 3: con una sola palabra.', 'Los papelitos son los mismos en las tres vueltas, así que pon atención.', 'Cada papelito es un punto para el equipo. Al final, el equipo que ganó recibe 5 puntos por persona y el otro 1.'],
};

/** Lo último que pasó en una de estas mesas, en una frase. */
export function cronicaNueva(juego: MesaNueva, x: UltimoMesa, yo: string, nombre: (id: string) => string, tragos = false): string {
  const s = x.quien, q = (id?: string | null) => (id === yo ? 'Tú' : nombre(id ?? '')), a = (id?: string | null) => (id === yo ? 'ti' : nombre(id ?? '')), v = (tu: string, otro: string) => (s === yo ? tu : otro), c = (n: number) => castigos(n, tragos);
  switch (`${juego} ${x.que}`) {
    case 'piramide volteo': return `Salió ${nombreIngles(x.naipe!)}.`;
    case 'piramide dio': return x.a === yo ? `${q(s)} te da ${c(x.n!)}.` : `${q(s)} le ${v('das', 'da')} ${c(x.n!)} a ${a(x.a)}.`;
    case 'piramide si': return `${q(x.a)} ${x.a === yo ? 'le creíste y te llevas' : 'le creyó y se lleva'} ${c(x.n!)}.`;
    case 'piramide duda': return s === yo ? `${q(x.a)} no te cree.` : `${q(x.a)} no le ${x.a === yo ? 'crees' : 'cree'} a ${a(s)}.`;
    case 'piramide verdad': return `Era verdad: ${q(x.a) === 'Tú' ? 'te llevas' : `${nombre(x.a!)} se lleva`} ${c(x.n!)}.`;
    case 'piramide mentira': return `Era mentira: ${v('te llevas', `${nombre(s!)} se lleva`)} ${c(x.n!)}.`;
    case 'autobus subio': return v('Juntaste más, así que te subes.', `${nombre(s!)} juntó más y se sube.`);
    case 'autobus bus': return `${q(s)} ${v('dijiste', 'dijo')} ${x.dijo_} y salió ${nombreIngles(x.naipe!)}: ${x.era ? 'bien' : 'falló'}.`.replace('falló', v('fallaste', 'falló'));
    case 'pirinola giro': return `A ${a(s)} ${v('te', 'le')} salió: ${CARAS_PIRINOLA[x.carta!].t.replace(/[¡!]/g, '')}.`;
    case 'presidente pasar': case 'conquian pasar': return `${q(s)} ${v('pasaste', 'pasó')}.`;
    case 'presidente tiro': return `${q(s)} ${v('tiraste', 'tiró')} ${iguales(x.cartas!.length, x.cartas![0])}${x.salio ? ` y ${v('saliste', 'salió')}` : ''}.`;
    case 'dudo pujo': return `${q(s)} ${v('dijiste', 'dijo')}: ${dados(x.n!, x.carta!)}.`;
    case 'dudo dudo': return `${q(s)} ${v('dudaste', 'dudó')} de ${a(x.a)}.`;
    case 'conquian tiro': return `${q(s)} ${v('tiraste', 'tiró')} ${laCarta(x.naipe!)}.`;
    case 'conquian muerta': return `Nadie quiso ${laCarta(x.naipe!)}.`;
    case 'conquian bajo': return `${q(s)} ${v('bajaste', 'bajó')} juego con ${laCarta(x.naipe!)}.`;
    case 'conquian destapo': return `${q(s)} ${v('destapaste', 'destapó')} ${laCarta(x.naipe!)}.`;
    case 'rummy robo': return `${q(s)} ${v('sacaste', 'sacó')} del mazo.`;
    case 'rummy levanto': return x.n! > 1 ? `${q(s)} ${v('te llevaste', 'se llevó')} ${x.n} del pozo por ${laInglesa(x.cartas![0])}.` : `${q(s)} ${v('tomaste', 'tomó')} ${laInglesa(x.cartas![0])} del pozo.`;
    case 'rummy bajo': return `${q(s)} ${v('bajaste', 'bajó')} ${x.cartas!.length} cartas: +${x.n}.`;
    case 'rummy pego': return `${q(s)} ${v('agregaste', 'agregó')} ${x.cartas!.length === 1 ? laInglesa(x.cartas![0]) : `${x.cartas!.length} cartas`}: +${x.n}.`;
    case 'rummy tiro': return `${q(s)} ${v('tiraste', 'tiró')} ${laInglesa(x.naipe!)}.`;
    case 'memorama par': return `${q(s)} ${v('encontraste', 'encontró')} un par.`;
    case 'memorama fallo': return `${q(s)} no ${v('le atinaste', 'le atinó')}.`;
    case 'papelitos leyo': return `${v('Tu equipo le atinó', `Con ${nombre(s!)} le atinaron`)} a ${x.n}.`;
    case 'papelitos salto': return `Se siguió sin ${a(s)}.`;
    default: return '';
  }
}
