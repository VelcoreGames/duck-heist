import type { JuegoMesa, UltimoMesa } from './tipos';
import { NUMEROS, nombreEspanol, tantos, varios } from './baraja.ts';
import { J, REGLAS_MESAS, cronicaNueva, esMesaNueva } from './textosMesas.ts';

const fichas = (n: number) => (n === 1 ? '1 ficha' : `${n} fichas`);
const cartas = (n: number) => (n === 1 ? '1 carta' : `${n} cartas`);

/** El Rey manda: el reto de cada número. En los que no tienen `pierde`, alguien se equivoca o llega al último. */
export const RETOS: { t: string; d: string }[] = [
  { t: 'Estatuas', d: 'Todos se quedan quietos y callados. Pierde quien se mueva o se ría primero.' },
  { t: 'Tú mandas', d: 'Quien volteó escoge quién pierde.' },
  { t: 'Mala suerte', d: 'Pierde quien la volteó. Así es esto.' },
  { t: 'Al suelo', d: 'Todos tocan el suelo. Pierde quien llegue al último.' },
  { t: 'Digan…', d: 'Quien volteó dice un tema, como marcas de coches. Por turnos digan uno. Pierde quien se trabe o repita.' },
  { t: 'Rimas', d: 'Quien volteó dice una palabra. Por turnos digan una que rime. Pierde quien se trabe.' },
  { t: 'Al cielo', d: 'Todos levantan la mano. Pierde quien llegue al último.' },
  { t: 'Preguntas', d: 'Pregúntense cosas sin contestar, solo con otra pregunta. Pierde quien conteste.' },
  { t: 'Tráiganme', d: 'Quien volteó pide una cosa de la casa. Pierde quien la traiga al último.' },
  { t: 'Nueva regla', d: 'Quien volteó inventa una regla, y dura hasta que salga otro rey.' },
];
export const EJEMPLOS_REGLA = ['No se vale decir "no"', 'Hablen de usted', 'Prohibido decir nombres', 'Nadie señala con el dedo', 'Aplaudan antes de hablar'];

/** Textos de los juegos de baraja. */
export const B = {
  fichas, cartas, mazo: (n: number) => `Quedan ${cartas(n)}`, mesa: 'La mesa', tusCartas: 'Tus cartas', entras: 'Entras en la siguiente mano.',
  mas: (n: number) => (n > 0 ? `+${n}` : `${n}`).replace('-', '−'), siguiente: 'Siguiente mano', otraCarrera: 'Otra carrera', otraTabla: 'Otra tabla', bote: 'Al centro', listo: 'Listo', salvado: 'Salió', todoGlobo: 'Todo', apuesta_: (n: number) => `Apostó ${fichas(n)}`,
  // Apostar.
  apuesta: '¿Cuánto apuestas?', apostar: (n: number) => `Apostar ${n}`, apostaste: (n: number) => `Apostaste ${fichas(n)}`, cambiar: 'Cambiar mi apuesta', todo: 'Todo', quitar: 'Quitar', deMentiras: 'Las fichas son de mentiras.',
  ficha: (n: number) => `Sumar ${n}`, tuApuesta: (n: number) => `Tu apuesta: ${fichas(n)}`,
  // Contra la casa.
  casa: 'La casa', tuMano: 'Tu mano', pedir: 'Otra carta', plantarse: 'Me planto', doblar: 'Doblar', veintiuna: '¡Veintiuna!', sieteYMedia: '¡Siete y media!', tePasaste: 'Te pasaste', sePaso: 'Se pasó', plantado: 'Te plantaste', vale: (t: string) => `Vale ${t}`,
  pidesOPlantas: '¿Otra o te plantas?', casaPaso: (t: string) => `La casa se pasó con ${t}`, casaTiene: (t: string) => `La casa se quedó con ${t}`, casaVeintiuna: 'La casa hizo veintiuna', nadieAposto: 'Nadie apostó en esta mano.', noJugo: 'No jugó', gano: 'Ganó', perdio: 'Perdió', empato: 'Empató',
  // Mayor o menor.
  mayor: 'Mayor', menor: 'Menor', cobro: (n: number) => `Me planto con ${n}`, cobraste: (n: number) => `Te plantaste con ${n}`, laSiguiente: '¿La que sigue es mayor o menor?', sigueViva: 'A ver qué sale…', yaPerdiste: 'Fallaste. A ver quién aguanta.', sePlanto: (n: number) => `Se plantó con ${n}`, fallo: 'Falló', veces: (n: number) => `×${n}`, aciertos: (n: number) => (n === 1 ? '1 acierto' : `${n} aciertos`),
  escaleraLlena: '¡Hasta arriba!', mePase: '¡Me pasé!', conTodo_: '¡Con todo!', igualo: 'Igualo', subo: (n: number) => `Subo a ${n}`, meSalve: '¡Me salvé!', ouch: '¡Perdió!',
  // Caballos.
  caballo: '¿Cuál va a ganar?', elCaballo: (p: string) => `Caballo de ${p}`, leVas: (p: string) => `Le vas al de ${p}`, arrancan: 'En sus marcas…', corren: '¡Arrancan!', ganoCaballo: (p: string) => `Ganó el caballo de ${p}`, seRegresa: (p: string) => `Se regresa el de ${p}`, avanza: (p: string) => `Avanza el de ${p}`, pagoTriple: 'Si gana, te llevas 3 veces lo que apostaste.', iba: (p: string) => `Le iba a ${p}`, pista: 'La pista',
  // Póker.
  retirarse: 'Me voy', pasar: 'Paso', igualar: (n: number) => `Igualar ${n}`, todoIgualar: (n: number) => `Voy con todo (${n})`, subir: 'Subir', subirA: '¿Hasta cuánto subes?', subirCon: (n: number, todo: boolean) => (todo ? `Voy con todo (${n})` : `Subir a ${n}`), minimo: 'Mínimo', medio: 'Medio bote', bote_: 'Bote', boton: 'Reparte', traes: (t: string) => `Traes: ${t}`,
  teToca: 'Te toca', leToca: (n: string) => `Le toca a ${n}`, vanA: (n: number) => (n ? `La apuesta va en ${n}` : 'Nadie ha apostado en esta vuelta'), teFuiste: 'Te fuiste. A ver quién gana.', conTodo: 'Vas con todo. A ver qué sale.', seFue: 'Se fue', nadieMas: 'Nadie quiso igualar', quePoker: 'Qué le gana a qué',
  juegos: [['Escalera de color', 'Cinco seguidas del mismo palo'], ['Póker', 'Cuatro iguales'], ['Full', 'Tres iguales y un par'], ['Color', 'Cinco del mismo palo'], ['Escalera', 'Cinco seguidas'], ['Tercia', 'Tres iguales'], ['Dos pares', 'Dos y dos'], ['Par', 'Dos iguales'], ['Carta alta', 'Gana la más grande']] as [string, string][],
  // Mentirosa.
  tocan: (i: number) => `Tocan ${varios(i)}`, poneTu: (i: number) => `Pon de 1 a 4 cartas y di que son ${varios(i)}`, poner: (n: number, i: number) => `Poner ${n} y decir "${tantos(n, i)}"`, escoge: 'Escoge tus cartas', mentirosa: '¡Mentirosa!', leCreo: 'Le creo', dijo: (n: string, t: string) => `${n} dijo: ${t}`, dijiste: (t: string) => `Dijiste: ${t}`, eraMentira: '¡Mentira!', eraVerdad: '¡Era verdad!', enMonton: (n: number) => `${cartas(n)} en el montón`, ultimaCarta: (n: string) => `Es la última carta de ${n}. ¿Le crees?`, tuUltima: 'Era tu última carta. A ver si te creen.', espera: 'Dales chance de reclamar…', seLleva: (n: string, k: number) => (n === 'tú' ? `Te llevas ${cartas(k)}` : `${n} se lleva ${cartas(k)}`),
  // Burro.
  abres: 'Abres tú. Tira la que quieras.', siguePalo: (p: string) => `Tira una de ${p}`, noTienes: (p: string) => `No tienes ${p}. Toma del montón.`, sigueOToma: (p: string, hay: boolean) => `Tira una de ${p}. Si no tienes, ${hay ? 'toma del montón' : 'pasas'}.`, seAcabo: 'Ya no hay montón. Tienes que pasar.', tomar: 'Tomar', pasas: 'Pasar', van: (p: string) => `Van ${p}`, abre: (n: string) => (n === 'tú' ? 'Tú abres' : `Abre ${n}`), seLlevo: (n: string) => (n === 'tú' ? 'La más alta fue tuya. Abres tú.' : `La más alta fue de ${n}. Abre la que sigue.`), saliste: '¡Te salvaste! A ver quién se queda de burro.', burro: (n: string) => (n === 'tú' ? 'Te tocó ser el burro' : `El burro es ${n}`), salio: (i: number) => (i === 0 ? 'Salió primero' : `Salió en el ${i + 1}.º`), seQuedo: (n: number) => `Se quedó con ${cartas(n)}`,
  // Lotería.
  preparate: 'Corre y se va corriendo…', corre: '¡Corre!', loteria: '¡Lotería!', tuTabla: 'Tu tabla', pon: 'Toca tu tabla cuando salga una de tus cartas.', yaSalieron: 'Las que ya salieron', van_: (n: number, de: number) => `Van ${n} de ${de}`, noHaSalido: 'Esa no ha salido.', loteriaDe: (n: string) => (n === 'tú' ? '¡Lotería! Ganaste' : `¡Lotería de ${n}!`), nadieLoteria: 'Nadie gritó lotería', seAcabaron: 'Ya salieron todas. ¿Nadie tiene lotería?', cantarSi: 'Que las cante este celular', cantarNo: 'Que ya no las cante', ganoCon: 'Con estas cuatro:', faltaMarcar: 'Junta 4 en línea, en esquinas o en el centro.', cerrar: 'Terminar sin ganador', cantoFalso: (n: string) => (n === 'tú' ? 'Cantaste en falso' : `${n} cantó en falso`), esperaCartas: (n: number) => (n === 1 ? 'Espera 1 carta' : `Espera ${n} cartas`), grita: 'Cuando juntes 4 en línea, en esquinas o en el centro, grita. En falso cuesta tres cartas.',
  // El Rey manda.
  volteaTu: 'Te toca voltear', volteaOtro: (n: string) => `${n} va a voltear`, tocaVoltear: 'Toca la carta', quienPerdio: '¿Quién perdió?', aQuien: '¿A quién escoges?', nadie: 'Nadie', diceQuien: (n: string) => `${n} dice quién perdió.`, ponRegla: (n: string) => `${n} va a poner una regla.`, pierdesTu: 'Ni modo, pierdo yo', escribeRegla: 'Tu regla', ejRegla: 'Ej. No se vale decir "no"', poner_: 'Poner la regla', laRegla: 'La regla', pusoRegla: (n: string) => (n === 'tú' ? 'La pusiste tú' : `La puso ${n}`), rompio: '¡La rompió!', quienRompio: '¿Quién rompió la regla?', rompioSub: 'Pierde 1 punto.', haPerdido: (n: number) => (n === 0 ? 'No ha perdido' : n === 1 ? 'Perdió 1 vez' : `Perdió ${n} veces`), masPerdio: (n: string) => (n === 'tú' ? 'Tú perdiste más veces' : `${n} perdió más veces`), nadiePerdio: 'Quedaron igual', carta: (va: number, de: number) => `Carta ${va} de ${de}`,
  // Resultado.
  fin: 'Se acabó la mano', ganaste: (n: number) => `¡Ganaste ${n}!`, perdiste: (n: number) => `Perdiste ${n}`, igual: 'Quedaste igual', ganasteMano: 'Ganaste la mano', ganoMano: (n: string) => `${n} ganó la mano`, sinCartas: 'Se quedó sin cartas', acabo: 'Así acabaron las fichas',
  va: { ...J.va, loteria: (a: number, b: number) => `Juego ${a} de ${b}`, caballos: (a: number, b: number) => `Carrera ${a} de ${b}`, rey: (a: number, b: number) => `Carta ${a} de ${b}` } as Partial<Record<JuegoMesa, (a: number, b: number) => string>>,
  ganoMesa: (n: string) => (n === 'tú' ? '¡Te llevaste la mesa!' : `${n} se llevó la mesa`), ganaMesa: (n: string) => (n === 'tú' ? '¡Ganas tú!' : `Gana ${n}.`), leDebe: (a: string, b: string) => (a === 'tú' ? `Le debes una a ${b}:` : b === 'tú' ? `${a} te debe una:` : `${a} le debe una a ${b}:`), empatados: 'Quedaron empatados',
  sinFichas: (n: string, varios: boolean) => (varios ? `${n} se quedaron sin fichas.` : n === 'tú' ? 'Te quedaste sin fichas.' : `${n} se quedó sin fichas.`),
  fichasPuntos: 'Al final las fichas se vuelven puntos: 5, 3 y 1. Si alguien se queda sin fichas, ahí se acaba.', yaCasi: 'La última mano reparte los puntos: 5, 3 y 1.',
};

const deTi = (yo: string, nombre: (id: string) => string) => ({
  q: (id?: string | null) => (id === yo ? 'Tú' : nombre(id ?? '')), a: (id?: string | null) => (id === yo ? 'tú' : nombre(id ?? '')), v: (id: string | null | undefined, tu: string, otro: string) => (id === yo ? tu : otro),
});
/** Lo último que pasó en la mesa, en una frase. */
export function cronicaMesa(juego: JuegoMesa, x: UltimoMesa | null, yo: string, nombre: (id: string) => string, tragos = false): string {
  if (!x) return '';
  if (esMesaNueva(juego)) return cronicaNueva(juego, x, yo, nombre, tragos);
  const { q, a, v } = deTi(yo, nombre), s = x.quien;
  switch (x.que) {
    case 'pasar': return `${q(s)} ${v(s, 'pasaste', 'pasó')}.`;
    case 'igualar': return `${q(s)} ${v(s, x.todo ? 'fuiste con todo' : 'igualaste', x.todo ? 'fue con todo' : 'igualó')}.`;
    case 'subir': return x.todo ? `${q(s)} ${v(s, 'fuiste', 'fue')} con todo: va en ${x.n}.` : `${q(s)} ${v(s, 'subiste', 'subió')} a ${x.n}.`;
    case 'retirarse': return `${q(s)} ${v(s, 'te fuiste', 'se fue')}.`;
    case 'puso': return `${q(s)} ${v(s, 'dijiste', 'dijo')}: ${tantos(x.n!, x.dijo!)}.`;
    case 'mentira': {
      const pierde = x.era ? s : x.a;
      return `${x.era ? 'Era verdad' : 'Era mentira'}: ${pierde === yo ? 'te llevas' : `${nombre(pierde!)} se lleva`} ${cartas(x.n!)}.`;
    }
    case 'salto': return juego === 'rey' ? `${q(s)} ${v(s, 'te distrajiste', 'se distrajo')}. Sigue la que sigue.` : `Se siguió sin ${a(s) === 'tú' ? 'ti' : a(s)}.`;
    case 'tiro': return `${q(s)} ${v(s, 'tiraste', 'tiró')} ${nombreEspanol(x.naipe!)}${x.salio ? ` y ${v(s, 'saliste', 'salió')}` : ''}.`;
    case 'tomo': return `${q(s)} ${v(s, 'llevas', 'lleva')} ${cartas(x.n!)} del montón.`;
    case 'paso': return `${q(s)} no ${v(s, 'tenías', 'tenía')} y ya no hay montón.`;
    case 'volteo': return x.naipe === undefined ? '' : `${q(s)} ${v(s, 'volteaste', 'volteó')}: ${NUMEROS[x.naipe % 10]}.`;
    case 'perdio': return x.carta === 9 ? `${q(s)} ${v(s, 'pusiste', 'puso')} una regla nueva.` : x.a ? `${q(x.a)} ${v(x.a, 'perdiste', 'perdió')}. Los demás ganan 1 punto.` : 'Nadie perdió esta vez.';
    case 'rompio': return `${q(x.a)} ${v(x.a, 'rompiste', 'rompió')} la regla: −1 punto.`;
    default: return '';
  }
}

export const REGLAS_BARAJA: Record<JuegoMesa | 'piedad', string[]> = {
  ...REGLAS_MESAS,
  piedad: ['Se juega como Última carta: pones una del mismo color o número. Pero si no tienes, tomas hasta que te salga una y la juegas.', 'Las de tomar (+2, +4, +6 y +10) se van juntando. Contesta con una que sume lo mismo o más, o tómalas todas.', 'El 7 cambia tu mano por la de quien escojas. El 0 pasa todas las manos a quien sigue.', '"Tira tu color" se lleva de una vez todas tus cartas de ese color. "Salta a todos" te da otro turno.', 'Si juntas 25 cartas quedas fuera de la mano.', 'Cuando te quede una, toca "¡Última carta!". Si se te olvida y te cachan, tomas 2.', 'Ganar la mano da 3 puntos. Desde 3 personas, quien queda con menos gana 1.', 'Quien acaba con más cartas, o queda fuera, le debe a quien ganó el favor que salga.'],
  mentirosa: ['Por turnos se ponen de 1 a 4 cartas tapadas. Los números van en orden: ases, doses, treses… hasta reyes.', 'Tienes que decir el número que toca, aunque no lo tengas. O sea: miente.', 'Si no le crees a alguien, toca "¡Mentirosa!" antes de que ponga quien sigue. Se destapan sus cartas.', 'Si mentía, se lleva todo el montón. Si era verdad, te lo llevas tú.', 'Gana quien se queda sin cartas: 3 puntos. Quien queda con menos gana 1.', 'Quien acaba con más cartas le debe a quien ganó el favor que salga.'],
  burro: ['Quien abre tira la carta que quiera, y los demás tiran una del mismo palo.', 'Si no tienes de ese palo, tomas del montón hasta que te salga.', 'La carta más alta gana la vuelta y abre la siguiente. El rey es la más alta y el as la más baja.', 'Quien se queda sin cartas se salva. La última persona con cartas es el burro.', 'Salir primero da 3 puntos y salir segundo 1.', 'El burro le debe a quien salió primero el favor que salga.'],
  veintiuna: ['Es el blackjack de siempre: junta cartas que sumen 21 sin pasarte. Todos juegan contra la casa.', 'J, Q y K valen 10. El as vale 11, o 1 si te pasas.', 'En cada mano apuestas fichas y luego pides carta o te plantas. Doblar dobla tu apuesta y te da una sola carta.', 'La casa pide hasta llegar a 17. Si le ganas, te llevas otro tanto; con 21 en dos cartas, una vez y media.', 'Todos empiezan con 100 fichas de mentiras. Si alguien se queda sin fichas, ahí se acaba y gana quien tenga más.', 'Al final quien tiene más fichas gana 5 puntos, el segundo 3 y el tercero 1. Quien acaba con menos le debe un favor a quien ganó.'],
  siete: ['Junta cartas que sumen 7½ sin pasarte. Se juega con baraja española contra la casa.', 'Del as al 7 valen su número. Sota, caballo y rey valen medio.', 'Tu primera carta solo la ves tú. Pide otra o plántate.', 'La casa pide hasta llegar a 5. Si le ganas, te llevas otro tanto; con siete y media, el doble. Si empatan, te regresan lo tuyo.', 'Todos empiezan con 100 fichas de mentiras. Si alguien se queda sin fichas, ahí se acaba y gana quien tenga más.', 'Al final quien tiene más fichas gana 5 puntos, el segundo 3 y el tercero 1. Quien acaba con menos le debe un favor a quien ganó.'],
  poker: ['Es Texas Hold\'em: 2 cartas tuyas y 5 al centro para todos. Gana la mejor mano de 5.', 'Dos personas ponen las ciegas y luego, por turnos, pasas, igualas, subes o te vas.', 'Se apuesta 4 veces: con tus 2 cartas, con 3 al centro, con 4 y con 5.', 'Si todos se van, quien queda se lleva el centro sin enseñar.', 'De menos a más: carta alta, par, dos pares, tercia, escalera, color, full, póker y escalera de color.', 'Todos empiezan con 100 fichas de mentiras. Las ciegas van subiendo. Si alguien se queda sin fichas, ahí se acaba. Al final quien tiene más gana 5 puntos, el segundo 3 y el tercero 1.', 'Quien acaba con menos fichas le debe un favor a quien ganó.'],
  mayor: ['Apuestas y sale una carta. Di si la que sigue es mayor o menor. El 2 es la más baja y el as la más alta.', 'Cada vez que le atinas sube lo que ganas: 1.5, 2, 3, 5 y 8 veces tu apuesta.', 'Puedes plantarte y cobrar cuando quieras. Si fallas, pierdes lo apostado. Si sale igual, todos se salvan.', 'Todos ven la misma carta y contestan en secreto.', 'Todos empiezan con 100 fichas de mentiras. Si alguien se queda sin fichas, ahí se acaba.', 'Al final quien tiene más fichas gana 5 puntos, el segundo 3 y el tercero 1. Quien acaba con menos le debe un favor a quien ganó.'],
  caballos: ['Cada palo de la baraja española es un caballo. Escoge uno y apuesta.', 'Sale una carta tras otra: el caballo de ese palo avanza un lugar. Gana el primero que llega a la meta.', 'Cuando los cuatro caballos pasan una marca se voltea la carta de esa marca, y el caballo de ese palo se regresa un lugar.', 'Si gana el tuyo te llevas 3 veces lo que apostaste.', 'Todos empiezan con 100 fichas de mentiras. Si alguien se queda sin fichas, ahí se acaba.', 'Al final quien tiene más fichas gana 5 puntos, el segundo 3 y el tercero 1. Quien acaba con menos le debe un favor a quien ganó.'],
  loteria: ['Cada quien tiene su tabla con 16 cartas. Van saliendo solas, una cada 4 segundos y medio.', 'Si sale una de las tuyas, tócala para ponerle su frijolito.', 'Ganas con 4 en fila, en columna, en diagonal, en las esquinas o en el cuadro del centro.', 'La primera persona que toca "¡Lotería!" gana 3 puntos.'],
  rey: ['Por turnos se voltea una carta, y cada número es un reto para todos.', 'Quien volteó dice quién perdió. Los demás ganan 1 punto.', ...RETOS.map((r, i) => `${NUMEROS[i]}, ${r.t.replace('…', '')}: ${r.d}`), 'Si alguien rompe la regla del rey, toca "¡La rompió!": pierde 1 punto.', 'Quien pierde más veces le debe un favor a quien perdió menos.'],
};
