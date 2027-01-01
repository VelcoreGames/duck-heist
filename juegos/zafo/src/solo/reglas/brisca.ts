// Brisca para dos, con baraja española de 40. Tres cartas en la mano y una que manda. Gana quien junte más de 60 puntos.
import { azar, revuelve } from '../tipos.ts';
import { numEspanol, paloEspanol } from '../../baraja.ts';

/** Del as al rey: cuánto vale cada una. El orden de fuerza es as, tres, rey, caballo, sota, 7, 6, 5, 4, 2. */
const VALE = [11, 0, 10, 0, 0, 0, 0, 2, 3, 4], FUERZA = [9, 0, 8, 1, 2, 3, 4, 5, 6, 7];
export const valeBrisca = (c: number) => VALE[numEspanol(c)];
export interface Brisca { mazo: number[]; manda: number; manos: number[][]; mesa: { j: number; c: number }[]; turno: number; puntos: number[]; ganadas: number[]; ult: { gano: number; cartas: number[]; lleva: number } | null; }
export function nuevaBrisca(rnd = Math.random): Brisca { const l = revuelve(Array.from({ length: 40 }, (_, i) => i), rnd), manda = l[6]; return { manos: [l.slice(0, 3), l.slice(3, 6)], manda, mazo: [...l.slice(7), manda], mesa: [], turno: azar(2, rnd), puntos: [0, 0], ganadas: [0, 0], ult: null }; }
/** ¿La segunda carta le gana a la primera? */
export const leGana = (manda: number, a: number, b: number) => (paloEspanol(a) === paloEspanol(b) ? FUERZA[numEspanol(b)] > FUERZA[numEspanol(a)] : paloEspanol(b) === paloEspanol(manda));
export const ponBrisca = (e: Brisca, c: number): Brisca => ({ ...e, manos: e.manos.map((m, j) => (j === e.turno ? m.filter(x => x !== c) : m)), mesa: [...e.mesa, { j: e.turno, c }], turno: 1 - e.turno, ult: null });
/** Con las dos en la mesa: se ve quién se las lleva y cada quien toma una, primero quien ganó. */
export function recogeBrisca(e: Brisca): Brisca {
  const [a, b] = e.mesa, gano = leGana(e.manda, a.c, b.c) ? b.j : a.j, lleva = valeBrisca(a.c) + valeBrisca(b.c), manos = e.manos.map(m => [...m]), mazo = [...e.mazo];
  if (mazo.length) { manos[gano].push(mazo.shift()!); manos[1 - gano].push(mazo.shift()!); }
  return { ...e, manos, mazo, mesa: [], turno: gano, puntos: e.puntos.map((p, j) => p + (j === gano ? lleva : 0)), ganadas: e.ganadas.map((p, j) => p + (j === gano ? 2 : 0)), ult: { gano, cartas: [a.c, b.c], lleva } };
}
export const finBrisca = (e: Brisca) => !e.manos[0].length && !e.manos[1].length && !e.mesa.length;
const esManda = (e: Brisca, c: number) => paloEspanol(c) === paloEspanol(e.manda);
/** Lo que cuesta soltar una carta: sus puntos y, si manda, su fuerza. */
const cuesta = (e: Brisca, c: number) => valeBrisca(c) * 1.5 + FUERZA[numEspanol(c)] * 0.2 + (esManda(e, c) ? 5 + FUERZA[numEspanol(c)] * 0.5 : 0);
function sensata(e: Brisca): number {
  const m = e.manos[e.turno], barata = (l: number[]) => l.reduce((a, c) => (cuesta(e, c) < cuesta(e, a) ? c : a));
  if (!e.mesa.length) return barata(m);
  const a = e.mesa[0].c, ganan = m.filter(c => leGana(e.manda, a, c)), sinTriunfo = ganan.filter(c => !esManda(e, c));
  // Del mismo palo se gana con la que más puntos lleve; con triunfo solo si vale la pena.
  if (sinTriunfo.length) return sinTriunfo.reduce((x, c) => (valeBrisca(c) > valeBrisca(x) ? c : x));
  const t = ganan.filter(c => esManda(e, c)), pierde = barata(m);
  return t.length && valeBrisca(a) + valeBrisca(pierde) >= (valeBrisca(barata(t)) > 3 ? 11 : 4) ? barata(t) : pierde;
}
const hasta = (e: Brisca, escoge: (x: Brisca) => number) => { let x = e; while (!finBrisca(x)) x = x.mesa.length === 2 ? recogeBrisca(x) : ponBrisca(x, escoge(x)); return x; };
export function piensaBrisca(e: Brisca, nivel: string, rnd = Math.random, ms = 500): number {
  const j = e.turno, m = e.manos[j];
  if (m.length === 1) return m[0];
  if (nivel === 'facil') return rnd() < 0.45 ? m[azar(m.length, rnd)] : sensata(e);
  if (nivel === 'normal') return rnd() < 0.12 ? m[azar(m.length, rnd)] : sensata(e);
  const saca = e.mazo.length ? e.mazo.slice(0, -1) : [], ocultas = [...e.manos[1 - j], ...saca], va = new Map(m.map(c => [c, 0])), fin = performance.now() + ms;
  for (let n = 0; n < (e.mazo.length ? 220 : 1) && performance.now() < fin; n++) {
    const r = e.mazo.length ? revuelve(ocultas, rnd) : ocultas, k = e.manos[1 - j].length;
    const x = { ...e, manos: e.manos.map((y, i) => (i === j ? y : r.slice(0, k))), mazo: e.mazo.length ? [...r.slice(k), e.manda] : [] };
    for (const c of m) { const s = ponBrisca(x, c), f = e.mazo.length ? hasta(s, y => (rnd() < 0.12 ? y.manos[y.turno][azar(y.manos[y.turno].length, rnd)] : sensata(y))) : null; va.set(c, va.get(c)! + (f ? f.puntos[j] - f.puntos[1 - j] : exacto(s, j))); }
  }
  return [...va].sort((a, b) => b[1] - a[1])[0][0];
}
/** Sin mazo ya se sabe todo: se revisa cada posibilidad. */
function exacto(e: Brisca, j: number): number {
  if (finBrisca(e)) return e.puntos[j] - e.puntos[1 - j];
  if (e.mesa.length === 2) return exacto(recogeBrisca(e), j);
  const v = e.manos[e.turno].map(c => exacto(ponBrisca(e, c), j));
  return e.turno === j ? Math.max(...v) : Math.min(...v);
}
