// Escoba del 15: con una carta tuya te llevas las de la mesa que junten 15 con ella. Si te llevas todas, es escoba.
import { azar, revuelve } from '../tipos.ts';
import { numEspanol, paloEspanol } from '../../baraja.ts';

/** La sota vale 8, el caballo 9 y el rey 10. */
export const valeEscoba = (c: number) => numEspanol(c) + 1;
const ORO7 = 6, META = 11;
export interface Conteo { cartas: number; oros: number; sietes: number; velo: boolean; escobas: number; gana: number; }
export interface Escoba { mazo: number[]; manos: number[][]; mesa: number[]; turno: number; juntas: number[][]; escobas: number[]; puntos: number[]; ultimo: number; empieza: number; ult: { j: number; c: number; lleva: number[]; escoba: boolean } | null; cierre: Conteo[] | null; mano: number; }
export const metaEscoba = META;
export function repartoEscoba(puntos: number[], empieza: number, mano: number, rnd = Math.random): Escoba {
  const l = revuelve(Array.from({ length: 40 }, (_, i) => i), rnd);
  return { manos: [l.slice(0, 3), l.slice(3, 6)], mesa: l.slice(6, 10), mazo: l.slice(10), turno: empieza, juntas: [[], []], escobas: [0, 0], puntos, ultimo: empieza, empieza, ult: null, cierre: null, mano };
}
export const nuevaEscoba = (rnd = Math.random) => repartoEscoba([0, 0], azar(2, rnd), 1, rnd);
/** Todas las formas de juntar 15 con esa carta. */
export function juntan(mesa: number[], c: number): number[][] {
  const l: number[][] = [], falta = 15 - valeEscoba(c);
  const ve = (i: number, n: number, van: number[]) => { if (n === 0) { l.push(van); return; } for (let k = i; k < mesa.length; k++) if (valeEscoba(mesa[k]) <= n) ve(k + 1, n - valeEscoba(mesa[k]), [...van, mesa[k]]); };
  ve(0, falta, []);
  return l.filter(x => x.length);
}
export const cuentaEscoba = (e: Escoba): Conteo[] => {
  const d = e.juntas.map((l, j) => ({ cartas: l.length, oros: l.filter(c => paloEspanol(c) === 0).length, sietes: l.filter(c => numEspanol(c) === 6).length, velo: l.includes(ORO7), escobas: e.escobas[j], gana: 0 }));
  for (const j of [0, 1]) { const a = d[j], b = d[1 - j]; a.gana = a.escobas + (a.cartas > b.cartas ? 1 : 0) + (a.oros > b.oros ? 1 : 0) + (a.sietes > b.sietes ? 1 : 0) + (a.velo ? 1 : 0); }
  return d;
};
/** Juega una carta. `lleva` son las de la mesa que recoge; vacío es dejarla ahí. */
export function juegaEscoba(e: Escoba, c: number, lleva: number[]): Escoba {
  const j = e.turno, mesa = lleva.length ? e.mesa.filter(x => !lleva.includes(x)) : [...e.mesa, c], escoba = lleva.length > 0 && !mesa.length;
  let s: Escoba = { ...e, manos: e.manos.map((m, i) => (i === j ? m.filter(x => x !== c) : m)), mesa, turno: 1 - j, ultimo: lleva.length ? j : e.ultimo, juntas: e.juntas.map((l, i) => (i === j && lleva.length ? [...l, c, ...lleva] : l)), escobas: e.escobas.map((n, i) => n + (i === j && escoba ? 1 : 0)), ult: { j, c, lleva, escoba } };
  if (!s.manos[0].length && !s.manos[1].length) {
    if (s.mazo.length) s = { ...s, manos: [s.mazo.slice(0, 3), s.mazo.slice(3, 6)], mazo: s.mazo.slice(6) };
    else { s = { ...s, juntas: s.juntas.map((l, i) => (i === s.ultimo ? [...l, ...s.mesa] : l)), mesa: [] }; const cierre = cuentaEscoba(s); s = { ...s, cierre, puntos: s.puntos.map((p, i) => p + cierre[i].gana) }; }
  }
  return s;
}
export const ganoEscoba = (e: Escoba) => { const [a, b] = e.puntos; return Math.max(a, b) >= META && a !== b ? (a > b ? 0 : 1) : null; };
const gusta = (c: number) => 1 + (paloEspanol(c) === 0 ? 1.2 : 0) + (numEspanol(c) === 6 ? 2.4 : 0) + (c === ORO7 ? 6 : 0);
export function piensaEscoba(e: Escoba, nivel: string, rnd = Math.random): { c: number; lleva: number[] } {
  const m = e.manos[e.turno], ops = m.flatMap(c => { const l = juntan(e.mesa, c); return l.length ? l.map(lleva => ({ c, lleva })) : [{ c, lleva: [] as number[] }]; });
  if (nivel === 'facil' && rnd() < 0.5) return ops[azar(ops.length, rnd)];
  const vistas = new Set([...e.juntas.flat(), ...e.mesa, ...m]), ocultas = Array.from({ length: 40 }, (_, i) => i).filter(c => !vistas.has(c));
  const v = ops.map(o => {
    const s = juegaEscoba({ ...e, mazo: [0, 0] }, o.c, o.lleva);
    let p = o.lleva.length ? gusta(o.c) + o.lleva.reduce((a, c) => a + gusta(c), 0) + (s.mesa.length ? 0 : 9) : -gusta(o.c) * 0.5;
    // ¿Qué tan probable es que lo que queda en la mesa le sirva al otro, y que haga escoba?
    if (nivel === 'dificil' && s.mesa.length && ocultas.length) { const n = Math.min(3, e.manos[1 - e.turno].length || 3); let r = 0; for (const c of ocultas) { const j = juntan(s.mesa, c); if (j.length) r += Math.max(...j.map(x => x.reduce((a, y) => a + gusta(y), gusta(c)) + (x.length === s.mesa.length ? 9 : 0))); } p -= (r / ocultas.length) * n * 0.55; }
    return { o, p: p + rnd() * 0.1 };
  });
  return v.sort((a, b) => b.p - a.p)[0].o;
}
