// Mentirosa: se ponen cartas tapadas diciendo un número que va en orden, del as al rey. Quien no crea, lo dice.
import { numIngles } from '../baraja.ts';
import { azar, revuelve } from '../tipos.ts';

/** `dijo`: el número que tocaba, del 0 (as) al 12 (rey). */
export interface Puesta { j: number; cartas: number[]; dijo: number; }
/** En 'duda', `turno` es quien contesta si le cree. En 've' están destapadas: `cierre` dice quién se lleva el montón. */
export interface Mentirosa { manos: number[][]; monton: number[]; toca: number; turno: number; fase: 'pone' | 'duda' | 've'; puesta: Puesta | null; cierre: { duda: number; miente: boolean; lleva: number } | null; gana: number | null; n: number; /** Las que ya se vieron y quién se las llevó. */ vistas: Record<number, number>; }
/** El número de una carta, con el as primero. */
export const numMentirosa = (c: number) => (numIngles(c) + 1) % 13;
export const DE_MENTIROSA = ['ases', 'doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'reinas', 'reyes'];
const UNA = ['un as', 'un dos', 'un tres', 'un cuatro', 'un cinco', 'un seis', 'un siete', 'un ocho', 'un nueve', 'un diez', 'una jota', 'una reina', 'un rey'];
export const dichoMentirosa = (n: number, k: number) => (n === 1 ? UNA[k] : `${['', '', 'dos', 'tres', 'cuatro'][n]} ${DE_MENTIROSA[k]}`);
export const nuevaMentirosa = (gente: number, rnd = Math.random): Mentirosa => { const l = revuelve(Array.from({ length: 52 }, (_, i) => i), rnd); return { manos: Array.from({ length: gente }, (_, j) => l.slice(j * 13, j * 13 + 13)), monton: [], toca: 0, turno: 0, fase: 'pone', puesta: null, cierre: null, gana: null, n: 0, vistas: {} }; };
const sigue = (e: Mentirosa, j: number) => (j + 1) % e.manos.length;
export function poneMentirosa(e: Mentirosa, cartas: number[]): Mentirosa { const j = e.turno; return { ...e, manos: e.manos.map((m, i) => (i === j ? m.filter(c => !cartas.includes(c)) : m)), puesta: { j, cartas, dijo: e.toca }, monton: [...e.monton, ...cartas], turno: sigue(e, j), fase: 'duda', n: e.n + 1 }; }
const siguiente = (e: Mentirosa): Mentirosa => ({ ...e, turno: sigue(e, e.puesta!.j), toca: (e.toca + 1) % 13, fase: 'pone', puesta: null, cierre: null });
/** Le cree. Cuando ya contestaron todos, sigue el juego, y si era su última carta, ganó. */
export function creeMentirosa(e: Mentirosa): Mentirosa { const j = e.puesta!.j, q = sigue(e, e.turno); return q !== j ? { ...e, turno: q } : e.manos[j].length ? siguiente(e) : { ...e, gana: j }; }
export function dudaMentirosa(e: Mentirosa): Mentirosa { const p = e.puesta!, miente = p.cartas.some(c => numMentirosa(c) !== p.dijo); return { ...e, fase: 've', cierre: { duda: e.turno, miente, lleva: miente ? p.j : e.turno } }; }
/** Quien quedó mal se lleva todo el montón. */
export function llevaMentirosa(e: Mentirosa): Mentirosa {
  const { lleva } = e.cierre!, j = e.puesta!.j, vistas = { ...e.vistas }; for (const c of e.puesta!.cartas) vistas[c] = lleva;
  const s = { ...e, vistas, manos: e.manos.map((m, i) => (i === lleva ? [...m, ...e.monton] : m)), monton: [] };
  return s.manos[j].length ? siguiente(s) : { ...s, gana: j };
}
/** La IA: qué cartas pone, o si duda. Solo ve las suyas, cuántas trae cada quien y las que ya se destaparon. */
export function piensaMentirosa(e: Mentirosa, nivel: string, rnd = Math.random): number[] | boolean {
  const j = e.turno, mano = e.manos[j], g = e.manos.length;
  if (e.fase === 'duda') {
    const p = e.puesta!, n = p.cartas.length, mias = mano.filter(c => numMentirosa(c) === p.dijo).length, ultima = !e.manos[p.j].length;
    // Si con las mías pasan de cuatro, seguro miente.
    if (mias + n > 4) return nivel !== 'facil' || rnd() < 0.6;
    if (nivel === 'facil') return rnd() < (ultima ? 0.5 : 0.13);
    if (nivel === 'normal') return rnd() < (ultima ? 0.8 : 0.07 + mias * 0.12 + n * 0.03);
    // En difícil compara qué tan fácil es que las traiga de veras contra que no traiga ninguna y esté mintiendo.
    const sabe = Object.entries(e.vistas).filter(([c]) => numMentirosa(Number(c)) === p.dijo && !mano.includes(Number(c))), suyas = sabe.filter(([, q]) => q === p.j).length, ajenas = sabe.length - suyas;
    const faltan = Math.max(0, 4 - mias - sabe.length), fuera = Math.max(1, 52 - mano.length), trae = e.manos[p.j].length + n, t = Math.min(0.95, trae / fuera);
    const exacto = (k: number) => { const q = k - suyas; if (q < 0 || q > faltan) return 0; let c = 1; for (let i = 0; i < q; i++) c = (c * (faltan - i)) / (i + 1); return c * t ** q * (1 - t) ** (faltan - q); };
    const verdad = exacto(n) + 0.15 * exacto(n + 1), mentira = exacto(0) * [0, 0.72, 0.22, 0.05, 0.01][n] + (n > 1 ? exacto(n - 1) * 0.15 : 0), m = mentira / (verdad + mentira || 1) + ajenas * 0.05;
    return m > (ultima ? 0.35 : e.monton.length < 4 ? 0.8 : 0.88);
  }
  const de = mano.filter(c => numMentirosa(c) === e.toca), lejos = (c: number) => { let k = (e.toca + g) % 13, v = 1; while (k !== numMentirosa(c) && v < 14) { k = (k + g) % 13; v++; } return v; };
  const otras = mano.filter(c => !de.includes(c)), azarosas = revuelve(otras, rnd);
  if (nivel === 'facil') return de.length && rnd() < 0.85 ? de.slice(0, 1 + azar(de.length, rnd)) : (azarosas.length ? azarosas : de).slice(0, 1 + azar(3, rnd));
  if (nivel === 'normal') return de.length ? de : azarosas.slice(0, rnd() < 0.25 ? 2 : 1);
  // En difícil nunca agrega de más, y cuando no tiene suelta la que más va a tardar en tocarle.
  return de.length ? de : [otras.sort((a, b) => lejos(b) - lejos(a) || rnd() - 0.5)[0]];
}
