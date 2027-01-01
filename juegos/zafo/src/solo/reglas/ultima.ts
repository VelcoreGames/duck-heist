// Última carta contra la IA: las mismas reglas que en sala, entre dos, tres o cuatro, a una mano.
import { azar, revuelve } from '../tipos.ts';
import { paloDe, valorDe } from '../../naipes.ts';

/** `sentido`: 1 o -1. `tomo`: la que acaba de tomar y todavía puede poner. `canto`: quiénes dijeron "¡Última carta!". */
export interface UltimaSolo { manos: number[][]; mazo: number[]; mesa: number[]; color: number; turno: number; sentido: number; tomo: number | null; canto: boolean[]; gana: number | null; n: number; ult: { j: number; que: 'pone' | 'toma' | 'pasa'; c?: number; a?: number; cuantas?: number; olvido?: boolean } | null; }
const sigue = (e: UltimaSolo, de: number, n = 1) => (de + e.sentido * n + e.manos.length * 2) % e.manos.length;
export function nuevaUltima(gente: number, rnd = Math.random): UltimaSolo {
  const l = revuelve(Array.from({ length: 104 }, (_, i) => i), rnd), manos = Array.from({ length: gente }, (_, j) => l.slice(j * 7, j * 7 + 7)), resto = l.slice(gente * 7), i = resto.findIndex(c => valorDe(c) < 10), [c] = resto.splice(i, 1);
  return { manos, mazo: resto, mesa: [c], color: paloDe(c)!, turno: 0, sentido: 1, tomo: null, canto: manos.map(() => false), gana: null, n: 0, ult: null };
}
export const arriba = (e: UltimaSolo) => e.mesa[e.mesa.length - 1];
export const puedePoner = (e: UltimaSolo, c: number) => paloDe(c) === null || paloDe(c) === e.color || valorDe(c) === valorDe(arriba(e));
function da(e: UltimaSolo, j: number, n: number, rnd: () => number): UltimaSolo {
  let mazo = [...e.mazo], mesa = e.mesa; const van: number[] = [];
  for (let i = 0; i < n; i++) { if (!mazo.length) { mazo = revuelve(mesa.slice(0, -1), rnd); mesa = mesa.slice(-1); } if (!mazo.length) break; van.push(mazo.shift()!); }
  return { ...e, mazo, mesa, manos: e.manos.map((m, i) => (i === j ? [...m, ...van] : m)), canto: e.canto.map((x, i) => (i === j ? false : x)) };
}
/** Pone una carta. `color` si la carta deja escogerlo; `a` es quién toma las 3 de "Me debes una"; `dijo`, si cantó. */
export function ponUltima(e: UltimaSolo, c: number, { color, a, dijo = false }: { color?: number; a?: number; dijo?: boolean } = {}, rnd = Math.random): UltimaSolo {
  const j = e.turno, v = valorDe(c), manos = e.manos.map((m, i) => (i === j ? m.filter(x => x !== c) : m));
  let s: UltimaSolo = { ...e, manos, mesa: [...e.mesa, c], color: paloDe(c) ?? color ?? 0, tomo: null, canto: e.canto.map((x, i) => (i === j ? dijo : x)), n: e.n + 1, ult: { j, que: 'pone', c } };
  if (!manos[j].length) return { ...s, gana: j };
  // Si se queda con una y no lo dijo, toma 2.
  if (manos[j].length === 1 && !dijo) { s = da(s, j, 2, rnd); s.ult = { ...s.ult!, olvido: true }; }
  if (v === 11) s = { ...s, sentido: -s.sentido };
  const otro = sigue(s, j);
  if (v === 12) { s = da(s, otro, 2, rnd); s.ult = { ...s.ult!, a: otro, cuantas: 2 }; }
  if (v === 14) { const q = a ?? otro; s = da(s, q, 3, rnd); s.ult = { ...s.ult!, a: q, cuantas: 3 }; }
  // Entre dos, la de dirección también le da otro turno a quien la puso. El +2 hace perder el turno.
  const brinca = v === 10 || v === 12 || (v === 11 && manos.length === 2) ? 2 : 1;
  return { ...s, turno: sigue(s, j, brinca) };
}
/** Toma una. Si le sirve, la puede poner ahí mismo; si no, pasa. */
export function tomaUltima(e: UltimaSolo, rnd = Math.random): UltimaSolo {
  const j = e.turno, s = da(e, j, 1, rnd), c = s.manos[j].length > e.manos[j].length ? s.manos[j].at(-1)! : null;
  return c !== null && puedePoner(s, c) ? { ...s, tomo: c, ult: { j, que: 'toma', cuantas: 1 } } : { ...s, tomo: null, turno: sigue(s, j), ult: { j, que: 'toma', cuantas: 1 } };
}
export const pasaUltima = (e: UltimaSolo): UltimaSolo => ({ ...e, tomo: null, turno: sigue(e, e.turno), ult: { j: e.turno, que: 'pasa' } });
export interface PoneUltima { c: number | null; color?: number; a?: number; dijo?: boolean; }
/** Qué pone la IA (c null: toma una, o pasa si ya tomó). Solo sabe cuántas cartas trae cada quien. */
export function piensaUltima(e: UltimaSolo, nivel: string, rnd = Math.random, ms = 450): PoneUltima {
  if (nivel === 'dificil') return imagina(e, rnd, ms);
  const j = e.turno, mano = e.manos[j], l = (e.tomo !== null ? [e.tomo] : mano).filter(c => puedePoner(e, c));
  if (!l.length) return { c: null };
  const cuantos = (k: number, sin: number) => mano.filter(c => c !== sin && paloDe(c) === k).length, color = (sin: number) => [0, 1, 2, 3].map(k => ({ k, n: cuantos(k, sin) + rnd() * 0.5 })).sort((a, b) => b.n - a.n)[0].k;
  const otros = e.manos.map((m, i) => ({ i, n: m.length })).filter(x => x.i !== j), menos = [...otros].sort((a, b) => a.n - b.n)[0], que = sigue(e, j), apura = e.manos[que].length <= 2;
  const dijo = mano.length === 2 && rnd() < (nivel === 'facil' ? 0.6 : nivel === 'normal' ? 0.9 : 1);
  if (rnd() < (nivel === 'facil' ? 0.55 : nivel === 'normal' ? 0.18 : 0)) { const c = l[azar(l.length, rnd)]; return { c, color: azar(4, rnd), a: otros[azar(otros.length, rnd)].i, dijo }; }
  const v = l.map(c => { const k = valorDe(c), p = paloDe(c); return { c, v: (p === null ? (apura ? 6 : mano.length < 3 ? 3 : -6) : cuantos(p, c)) + (k === 12 ? (apura ? 9 : 2) : k === 10 || k === 11 ? (apura ? 7 : 1.5) : k < 10 ? k * 0.05 : 0) + (k === 14 && menos.n <= 2 ? 8 : 0) + rnd() * 0.3 }; }).sort((a, b) => b.v - a.v)[0].c;
  return { c: v, color: color(v), a: menos.i, dijo };
}
/** En difícil reparte al azar lo que no ve y juega muchas veces hasta el final con cada carta que puede poner. */
function imagina(e: UltimaSolo, rnd: () => number, ms: number): PoneUltima {
  const j = e.turno, l = (e.tomo !== null ? [e.tomo] : e.manos[j]).filter(c => puedePoner(e, c)), dijo = e.manos[j].length === 2;
  if (!l.length) return { c: null };
  const otros = e.manos.map((m, i) => ({ i, n: m.length })).filter(x => x.i !== j).sort((a, b) => a.n - b.n), colores = [...new Set(e.manos[j].map(paloDe).filter(p => p !== null))];
  const ops: PoneUltima[] = l.flatMap(c => (paloDe(c) !== null ? [{ c, dijo }] : (colores.length ? colores : [0]).map(color => ({ c, color, a: otros[0].i, dijo }))));
  if (ops.length === 1) return ops[0];
  const ocultas = [...e.manos.flatMap((m, i) => (i === j ? [] : m)), ...e.mazo], v = ops.map(() => 0), hasta = performance.now() + ms;
  for (let n = 0; n < 120 && performance.now() < hasta; n++) {
    const r = revuelve(ocultas, rnd); let k = 0;
    const manos = e.manos.map((m, i) => (i === j ? m : r.slice(k, k += m.length))), x = { ...e, manos, mazo: r.slice(k) };
    ops.forEach((o, i) => {
      let s = ponUltima(x, o.c!, o, rnd);
      for (let t = 0; t < 60 && s.gana === null; t++) { const q = piensaUltima(s, 'sensata', rnd); s = q.c === null ? (s.tomo !== null ? pasaUltima(s) : tomaUltima(s, rnd)) : ponUltima(s, q.c, q, rnd); }
      v[i] += s.gana === null ? 0 : s.gana === j ? 1 : -1;
    });
  }
  return ops[v.indexOf(Math.max(...v))];
}
