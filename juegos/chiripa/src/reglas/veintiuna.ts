// Veintiuna (blackjack) contra la casa: diez manos, empiezas con 100 fichas y hay que acabar con más.
import { revuelve } from '../tipos.ts';
import { numIngles, vale } from '../baraja.ts';

export interface ManoVeinte { cartas: number[]; apuesta: number; lista: boolean; gana: number | null; }
/** `manos` son las mías: una, o dos si separé un par. La primera de la casa va tapada hasta que acabo. */
/** En fácil la casa enseña sus dos cartas. En difícil se queda con los empates y el 21 de entrada paga parejo. */
export interface Veintiuna { nivel: string; mazo: number[]; fichas: number; manos: ManoVeinte[]; cual: number; casa: number[]; fase: 'apuesta' | 'juega' | 'casa' | 'cierre'; mano: number; max: number; ultima: number; }
export const MANOS = 10;
const V = (l: number[]) => vale(l);
export const natural = (m: ManoVeinte, manos = 1) => m.cartas.length === 2 && V(m.cartas) === 21 && manos === 1;
export const nuevaVeintiuna = (nivel = 'normal', rnd = Math.random): Veintiuna => ({ nivel, mazo: baraja(rnd), fichas: 100, manos: [], cual: 0, casa: [], fase: 'apuesta', mano: 1, max: 100, ultima: 10 });
const baraja = (rnd: () => number) => revuelve(Array.from({ length: 208 }, (_, i) => i), rnd);
export function apuesta(e: Veintiuna, n: number, rnd = Math.random): Veintiuna {
  const m = e.mazo.length < 60 ? baraja(rnd) : e.mazo, s: Veintiuna = { ...e, mazo: m.slice(4), fichas: e.fichas - n, ultima: n, manos: [{ cartas: [m[0], m[2]], apuesta: n, lista: false, gana: null }], casa: [m[1], m[3]], cual: 0, fase: 'juega' };
  return V(s.manos[0].cartas) === 21 || V(s.casa) === 21 ? { ...s, fase: 'casa' } : s;
}
const avanza = (e: Veintiuna): Veintiuna => { const i = e.manos.findIndex(m => !m.lista); return i < 0 ? { ...e, fase: 'casa' } : { ...e, cual: i }; };
const pon = (e: Veintiuna, m: Partial<ManoVeinte>) => ({ ...e, manos: e.manos.map((x, i) => (i === e.cual ? { ...x, ...m } : x)) });
export function otra(e: Veintiuna): Veintiuna { const cartas = [...e.manos[e.cual].cartas, e.mazo[0]]; return avanza({ ...pon(e, { cartas, lista: V(cartas) >= 21 }), mazo: e.mazo.slice(1) }); }
export const planto = (e: Veintiuna) => avanza(pon(e, { lista: true }));
export const puedeDoblar = (e: Veintiuna) => { const m = e.manos[e.cual]; return m?.cartas.length === 2 && e.fichas >= m.apuesta; };
export const puedeSeparar = (e: Veintiuna) => { const m = e.manos[e.cual], v = (c: number) => Math.min(numIngles(c) === 12 ? 11 : numIngles(c) + 2, numIngles(c) === 12 ? 11 : 10); return e.manos.length === 1 && puedeDoblar(e) && v(m.cartas[0]) === v(m.cartas[1]); };
export function dobla(e: Veintiuna): Veintiuna { const m = e.manos[e.cual]; return avanza({ ...pon(e, { cartas: [...m.cartas, e.mazo[0]], apuesta: m.apuesta * 2, lista: true }), fichas: e.fichas - m.apuesta, mazo: e.mazo.slice(1) }); }
export function separa(e: Veintiuna): Veintiuna { const { cartas: [a, b], apuesta: n } = e.manos[0], manos = [[a, e.mazo[0]], [b, e.mazo[1]]].map(cartas => ({ cartas, apuesta: n, lista: V(cartas) === 21, gana: null })); return avanza({ ...e, manos, cual: 0, fichas: e.fichas - n, mazo: e.mazo.slice(2) }); }
/** La casa pide hasta 17 y se paga. Con todas mis manos pasadas ya no pide. */
export function cierraCasa(e: Veintiuna): Veintiuna {
  const casa = [...e.casa], mazo = [...e.mazo], vivas = e.manos.some(m => V(m.cartas) <= 21), nat = natural(e.manos[0], e.manos.length);
  if (vivas && !nat) while (V(casa) < 17) casa.push(mazo.shift()!);
  const c = V(casa), casaNat = casa.length === 2 && c === 21, duro = e.nivel === 'dificil';
  const manos = e.manos.map(m => { const v = V(m.cartas), n = natural(m, e.manos.length); return { ...m, gana: v > 21 ? -m.apuesta : n ? (casaNat ? (duro ? -m.apuesta : 0) : duro ? m.apuesta : Math.ceil(m.apuesta * 1.5)) : casaNat ? -m.apuesta : c > 21 || v > c ? m.apuesta : v === c && !duro ? 0 : -m.apuesta }; });
  const fichas = e.fichas + manos.reduce((s, m) => s + (m.gana! >= 0 ? m.apuesta + m.gana! : 0), 0);
  return { ...e, casa, mazo, manos, fichas, max: Math.max(e.max, fichas), fase: 'cierre' };
}
export const seAcabo = (e: Veintiuna) => e.fase === 'cierre' && (e.mano >= MANOS || e.fichas < 5);
export const otraVeintiuna = (e: Veintiuna): Veintiuna => ({ ...e, manos: [], casa: [], cual: 0, fase: 'apuesta', mano: e.mano + 1 });
