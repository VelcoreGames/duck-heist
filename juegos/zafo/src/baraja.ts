import type { DatoCaballos, JuegoMesa } from './tipos';

// La baraja inglesa y la española, con los mismos números que la base (20270104_me_debes_una_baraja.sql).

/** Inglesa: de 52 en 52. Primero el palo (picas, corazones, tréboles, diamantes) y luego del 2 al as. */
export const paloIngles = (n: number) => Math.floor((n % 52) / 13);
export const numIngles = (n: number) => n % 13;
const LETRAS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const letraInglesa = (n: number) => LETRAS[numIngles(n)];
const DICHO = [...LETRAS.slice(0, 9), 'Jota', 'Reina', 'Rey', 'As'];
export const nombreIngles = (n: number) => `${DICHO[numIngles(n)]} de ${['picas', 'corazones', 'tréboles', 'diamantes'][paloIngles(n)]}`;

/** Española: 40 cartas. Oros, copas, espadas y bastos; del as al 7, sota, caballo y rey. */
export const paloEspanol = (n: number) => Math.floor((n % 40) / 10);
export const numEspanol = (n: number) => n % 10;
export const PALOS_ES = [{ t: 'Oros', color: 'oros' }, { t: 'Copas', color: 'copas' }, { t: 'Espadas', color: 'espadas' }, { t: 'Bastos', color: 'bastos' }] as const;
/** Lo que trae la carta en la esquina: la sota es 10, el caballo 11 y el rey 12. */
export const cifra = (i: number) => (i < 7 ? i + 1 : i + 3);
export const NUMEROS = ['As', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Sota', 'Caballo', 'Rey'];
const VARIOS = ['ases', 'doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'sotas', 'caballos', 'reyes'];
/** "2 sietes", "1 rey". */
export const tantos = (n: number, i: number) => `${n} ${n === 1 ? NUMEROS[i].toLowerCase() : VARIOS[i]}`;
export const varios = (i: number) => VARIOS[i];
export const nombreEspanol = (n: number) => `${NUMEROS[numEspanol(n)]} de ${PALOS_ES[paloEspanol(n)].t.toLowerCase()}`;

export const conFichas = (j: string) => ['veintiuna', 'siete', 'poker', 'mayor', 'caballos'].includes(j);
export const deEspanola = (j: string) => ['siete', 'caballos', 'mentirosa', 'burro', 'rey', 'conquian'].includes(j);

/** Cuánto vale una mano. En Siete y media se cuenta en medios: 15 es siete y media. Las tapadas (-1) no cuentan. */
export function vale(juego: JuegoMesa, cartas: number[]): number {
  const l = cartas.filter(c => c >= 0);
  if (juego === 'siete') return l.reduce((s, c) => s + (numEspanol(c) < 7 ? (numEspanol(c) + 1) * 2 : 1), 0);
  let ases = 0, s = 0;
  for (const c of l) { const i = numIngles(c); if (i === 12) { ases++; s += 11; } else s += Math.min(i + 2, 10); }
  while (s > 21 && ases-- > 0) s -= 10;
  return s;
}
export const cuanto = (juego: JuegoMesa, v: number) => (juego !== 'siete' ? `${v}` : v === 1 ? '½' : `${Math.floor(v / 2)}${v % 2 ? '½' : ''}`);

/** Los escalones de Mayor o menor: cuántas veces lo apostado paga cada uno. */
export const ESCALONES = [1.5, 2, 3, 5, 8];
export const cobraria = (apuesta: number, va: number) => (va ? Math.ceil(apuesta * ESCALONES[va - 1]) : 0);

const POKER = ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'reinas', 'reyes', 'ases'], UNO = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'jota', 'reina', 'rey', 'as'];
/** Lo que traigo en Póker, dicho en palabras. La base lo manda como lista: el juego y sus números (del 2 al 14). */
export function manoDePoker([que, a, b]: number[]): string {
  const p = (n: number) => POKER[n - 2];
  switch (que) {
    case 8: return a === 14 ? 'Escalera real' : 'Escalera de color';
    case 7: return `Póker de ${p(a)}`;
    case 6: return `Full de ${p(a)} y ${p(b)}`;
    case 5: return 'Color';
    case 4: return `Escalera al ${UNO[a - 2]}`;
    case 3: return `Tercia de ${p(a)}`;
    case 2: return `Dos pares: ${p(a)} y ${p(b)}`;
    case 1: return `Par de ${p(a)}`;
    default: return `Carta alta: ${UNO[a - 2]}`;
  }
}

/** Cómo va la carrera a los `seg` segundos de empezar. */
export function carrera(d: DatoCaballos, seg: number) {
  const van = Math.max(0, Math.min(d.pasos.length, Math.floor((seg - d.antes) / d.cada) + 1)), donde = [0, 0, 0, 0];
  let lados = 0;
  for (const [c, k] of d.pasos.slice(0, van)) { donde[paloEspanol(c)] += k; if (k < 0) lados++; }
  return { van, donde, lados, ultima: van ? d.pasos[van - 1] : null, acabo: seg >= d.antes + d.pasos.length * d.cada };
}

/** Lotería: con qué se gana, igual que mdu_linea. Posiciones del 1 al 16. */
export const LINEAS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [4, 8, 12, 16], [1, 6, 11, 16], [4, 7, 10, 13], [1, 4, 13, 16], [6, 7, 10, 11]];
export const linea = (tabla: number[], tiene: (c: number) => boolean) => LINEAS.find(l => l.every(i => tiene(tabla[i - 1]))) ?? null;
export const cantadas = (total: number, seg: number, d: { cada: number; antes: number }) => Math.max(0, Math.min(total, Math.floor((seg - d.antes) / d.cada) + 1));

/** En Presidente el 3 es la más baja y el 2 la más alta. */
export const rango = (n: number) => (numIngles(n) + 12) % 13;
/** Conquián: 3 o más del mismo número, o seguidas del mismo palo. Es lo mismo que revisa la base (mdu_juego_valido). */
export const esJuego = (l: number[]) => l.length > 2 && new Set(l).size === l.length && (new Set(l.map(numEspanol)).size === 1 || (new Set(l.map(paloEspanol)).size === 1 && Math.max(...l) - Math.min(...l) === l.length - 1));

/** Conquián: cuáles de mi mano hacen juego con la carta que salió, junto con lo que ya bajé si se le puede agregar. */
export function hacenJuego(carta: number, mano: number[], bajadas: number[][] = []): number[] {
  const van = new Set<number>(), pone = (l: number[]) => l.forEach(c => { if (mano.includes(c)) van.add(c); });
  const corrida = (l: number[]) => { const hay = new Set(l), r = [carta]; for (const paso of [1, -1]) for (let c = carta + paso; hay.has(c) && paloEspanol(c) === paloEspanol(carta); c += paso) r.push(c); return r; };
  const pares = mano.filter(c => numEspanol(c) === numEspanol(carta)), seguidas = corrida(mano);
  if (pares.length > 1) pone(pares);
  if (seguidas.length > 2) pone(seguidas);
  for (const b of bajadas) { const l = corrida([...mano, ...b]); if (b.every(c => l.includes(c))) pone(l); else if (new Set([...b, carta].map(numEspanol)).size === 1) pone(pares); }
  return [...van];
}

/** Mi mano por palo y luego por número, para encontrar las cartas rápido. En Mentirosa y en Presidente importa más el número. */
export const acomodar = (juego: string, l: number[]) => [...l].sort((a, b) => (juego === 'mentirosa' ? numEspanol(a) - numEspanol(b) || a - b : juego === 'presidente' ? rango(a) - rango(b) || a - b : juego === 'rummy' ? paloIngles(a) - paloIngles(b) || numIngles(a) - numIngles(b) || a - b : paloEspanol(a) - paloEspanol(b) || numEspanol(a) - numEspanol(b) || a - b));

// ---- Rummy 500, con las mismas reglas que la base (20270112_me_debes_una_rummy.sql). Con más de cuatro personas son dos barajas.

/** Un juego en la mesa: sus cartas en orden y de quién es cada una, porque quien pega se lleva los puntos. */
export interface Juntas { c: number[]; de: string[]; }
/** Bajar: las cartas de mi mano, en un juego nuevo o en uno de la mesa (`en`). */
export interface Bajada { c: number[]; en: number | null; }

/** Del 2 al 9 valen 5; del 10 al rey, 10; el as, 15. */
export const valor = (c: number) => (numIngles(c) === 12 ? 15 : numIngles(c) >= 8 ? 10 : 5);
export const suma = (l: number[]) => l.reduce((a, c) => a + valor(c), 0);
/** Las cartas en orden si hacen juego: tres o cuatro del mismo número, o tres o más seguidas del mismo palo. El as va antes del 2 o después del rey. */
export function hacen(l: number[]): number[] | null {
  if (l.length < 3) return null;
  if (l.every(c => numIngles(c) === numIngles(l[0]))) return l.length < 5 ? [...l].sort((a, b) => (a % 52) - (b % 52) || a - b) : null;
  if (l.some(c => paloIngles(c) !== paloIngles(l[0]))) return null;
  for (const as of [12, -1]) {
    const n = (c: number) => (numIngles(c) === 12 ? as : numIngles(c)), o = [...l].sort((a, b) => n(a) - n(b));
    if (o.every((c, i) => !i || n(c) === n(o[i - 1]) + 1)) return o;
  }
  return null;
}
export const pega = (m: Juntas, l: number[]) => hacen([...m.c, ...l]);
/** Las bajadas que llevan la carta `c` con las de `l` (que ya la incluye): un juego nuevo, o pegarla en uno de la mesa con las que hagan falta para llegar a la punta. */
export function bajadasCon(l: number[], mesa: Juntas[], c: number): Bajada[] {
  const s: Bajada[] = [], mano = l.filter(x => x !== c), pon = (x: number[], en: number | null) => { if (!s.some(b => b.en === en && b.c.length === x.length && b.c.every(k => x.includes(k)))) s.push({ c: x, en }); };
  const seguida = (n: number) => mano.find(x => paloIngles(x) === paloIngles(c) && numIngles(x) === (numIngles(c) + n + 26) % 13), iguales = mano.filter(x => numIngles(x) === numIngles(c));
  for (let i = 0; i < iguales.length; i++) for (let k = i + 1; k < iguales.length; k++) { pon([c, iguales[i], iguales[k]], null); for (let z = k + 1; z < iguales.length; z++) pon([c, iguales[i], iguales[k], iguales[z]], null); }
  for (let a = 0; a > -13 && (a === 0 || seguida(a) !== undefined); a--) for (let b = 0; b < 13 && b - a < 13 && (b === 0 || seguida(b) !== undefined); b++) { const x = Array.from({ length: b - a + 1 }, (_, i) => (a + i ? seguida(a + i)! : c)); if (hacen(x)) pon(x, null); }
  mesa.forEach((m, en) => { for (const paso of [1, -1]) { const x = [c]; for (let k = 1; k < 13; k++) { if (pega(m, x)) pon([...x], en); const y = seguida(k * paso); if (y === undefined) break; x.push(y); } } });
  return s;
}
/** Cuáles de mi mano hacen juego ahorita, entre ellas o con lo que ya está en la mesa. Con `debe`, solo las que van con esa. */
export const sirvenRummy = (mano: number[], mesa: Juntas[], debe: number | null = null) => new Set((debe === null ? mano : [debe]).flatMap(c => bajadasCon(mano, mesa, c)).flatMap(b => b.c));
