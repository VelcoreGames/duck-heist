// Sin piedad: Última carta en su versión dura. Las de tomar se van juntando, el 7 cambia manos, el 0 las pasa, y con 25 cartas quedas fuera.
import { daDe, paloDe, valorDe } from '../naipes.ts';
import { azar, revuelve } from '../tipos.ts';

export const LIMITE = 25;
/** `junto`: cuántas van para quien no conteste. `tomo`: la que le salió al tomar, que tiene que poner. `fuera`: a quiénes sacaron por juntar 25. */
export interface Piedad { manos: number[][]; mazo: number[]; mesa: number[]; color: number; turno: number; sentido: number; junto: number; tomo: number | null; canto: boolean[]; fuera: boolean[]; gana: number | null; n: number; ult: { j: number; que: 'pone' | 'toma' | 'traga'; c?: number; cuantas?: number; olvido?: boolean; con?: number; tiro?: number; saca?: number[] } | null; }
export const MAZO = Array.from({ length: 144 }, (_, i) => i).filter(c => valorDe(c) !== 14);
const sigue = (e: Piedad, de: number) => { const n = e.manos.length; let j = de; do j = (j + e.sentido + n) % n; while (e.fuera[j] && j !== de); return j; };
export const quedan = (e: Piedad) => e.fuera.filter(x => !x).length;
export const puedePiedad = (e: Piedad, c: number) => { const a = e.mesa.at(-1)!; return e.junto ? daDe(c) >= daDe(a) : paloDe(c) === null || paloDe(c) === e.color || valorDe(c) === valorDe(a); };
export function nuevaPiedad(gente: number, rnd = Math.random): Piedad {
  const l = revuelve(MAZO, rnd), manos = Array.from({ length: gente }, (_, j) => l.slice(j * 7, j * 7 + 7)), resto = l.slice(gente * 7), i = resto.findIndex(c => valorDe(c) > 0 && valorDe(c) < 10 && valorDe(c) !== 7), [c] = resto.splice(i, 1);
  return { manos, mazo: resto, mesa: [c], color: paloDe(c)!, turno: 0, sentido: 1, junto: 0, tomo: null, canto: manos.map(() => false), fuera: manos.map(() => false), gana: null, n: 0, ult: null };
}
/** Le da `n` cartas, o las que hagan falta hasta que `para`. Con 25 queda fuera y sus cartas vuelven al montón. */
function da(e: Piedad, j: number, n: number, rnd: () => number, para?: (c: number) => boolean): { s: Piedad; van: number[] } {
  let mazo = [...e.mazo], mesa = e.mesa; const van: number[] = [], hay = e.manos[j].length;
  while (van.length < n && hay + van.length < LIMITE) { if (!mazo.length) { mazo = revuelve(mesa.slice(0, -1), rnd); mesa = mesa.slice(-1); } if (!mazo.length) break; van.push(mazo.shift()!); if (para?.(van.at(-1)!)) break; }
  const mano = [...e.manos[j], ...van];
  return { s: revisa({ ...e, mazo, mesa, manos: e.manos.map((m, i) => (i === j ? mano : m)), canto: e.canto.map((x, i) => (i === j ? false : x)) }, rnd), van };
}
/** Saca a quien ya juntó 25. Si nada más queda una persona, ganó. */
function revisa(e: Piedad, rnd: () => number): Piedad {
  const saca = e.manos.flatMap((m, j) => (!e.fuera[j] && m.length >= LIMITE ? [j] : [])); if (!saca.length) return e;
  const fuera = e.fuera.map((x, j) => x || saca.includes(j)), vivos = fuera.flatMap((x, j) => (x ? [] : [j]));
  return { ...e, fuera, mazo: revuelve([...e.mazo, ...saca.flatMap(j => e.manos[j])], rnd), manos: e.manos.map((m, j) => (saca.includes(j) ? [] : m)), gana: vivos.length === 1 ? vivos[0] : e.gana };
}
const sale = (antes: Piedad, s: Piedad) => s.fuera.flatMap((x, j) => (x && !antes.fuera[j] ? [j] : []));
export interface PonePiedad { c: number | null; color?: number; a?: number; dijo?: boolean; }
export function ponePiedad(e: Piedad, c: number, { color, a, dijo = false }: PonePiedad | { color?: number; a?: number; dijo?: boolean } = {}, rnd = Math.random): Piedad {
  const j = e.turno, v = valorDe(c), p = paloDe(c), van = v === 15 ? e.manos[j].filter(x => paloDe(x) === p && x !== c) : [];
  let manos = e.manos.map((m, i) => (i === j ? m.filter(x => x !== c && !van.includes(x)) : m));
  const ult: NonNullable<Piedad['ult']> = { j, que: 'pone', c, ...(van.length ? { tiro: van.length } : {}) };
  let s: Piedad = { ...e, manos, mesa: [...e.mesa, ...van, c], color: p ?? color ?? 0, tomo: null, canto: e.canto.map((x, i) => (i === j ? dijo : x)), junto: e.junto + daDe(c), n: e.n + 1, ult };
  if (!manos[j].length) return { ...s, gana: j };
  if (manos[j].length === 1 && !dijo) { s = { ...da(s, j, 2, rnd).s, ult: { ...ult, olvido: true } }; manos = s.manos; }
  // El 7 cambia la mano con quien escoja; el 0 las pasa todas a quien sigue.
  if (v === 7) { const q = a ?? sigue(s, j), m = [...s.manos]; [m[j], m[q]] = [m[q], m[j]]; s = { ...s, manos: m, canto: s.canto.map(() => false), ult: { ...s.ult!, con: q } }; }
  if (v === 0) { const m = [...s.manos]; s.manos.forEach((x, i) => { if (!s.fuera[i]) m[sigue(s, i)] = x; }); s = { ...s, manos: m, canto: s.canto.map(() => false) }; }
  if (v === 11) s = { ...s, sentido: -s.sentido };
  if (s.gana !== null) return s;
  const otro = sigue(s, j), brinca = v === 10 || (v === 11 && quedan(s) === 2);
  return { ...s, turno: v === 16 ? j : brinca ? sigue(s, otro) : otro };
}
/** Sin qué poner: si hay cartas juntas, se las lleva todas y pierde el turno; si no, toma hasta que le salga una y la tiene que poner. */
export function tomaPiedad(e: Piedad, rnd = Math.random): Piedad {
  const j = e.turno;
  if (e.junto) { const { s, van } = da(e, j, e.junto, rnd), saca = sale(e, s), u = { j, que: 'traga' as const, cuantas: van.length, saca }; return s.gana !== null ? { ...s, junto: 0, ult: u } : { ...s, junto: 0, turno: sigue(s, j), ult: u }; }
  const { s, van } = da(e, j, 99, rnd, c => puedePiedad(e, c)), saca = sale(e, s), u = { j, que: 'toma' as const, cuantas: van.length, saca }, c = van.at(-1);
  if (s.gana !== null) return { ...s, ult: u };
  return s.fuera[j] || c === undefined || !puedePiedad(e, c) ? { ...s, turno: sigue(s, j), ult: u } : { ...s, tomo: c, ult: u };
}
/** Qué pone la IA (c null: toma). Solo sabe cuántas cartas trae cada quien. */
export function piensaPiedad(e: Piedad, nivel: string, rnd = Math.random, ms = 450): PonePiedad {
  const j = e.turno, mano = e.manos[j], l = (e.tomo !== null ? [e.tomo] : mano).filter(c => puedePiedad(e, c)); if (!l.length) return { c: null };
  if (nivel === 'dificil') return imagina(e, l, rnd, ms);
  const otros = e.manos.map((m, i) => ({ i, n: m.length })).filter(x => x.i !== j && !e.fuera[x.i]).sort((a, b) => a.n - b.n), cuantos = (k: number, sin: number) => mano.filter(c => c !== sin && paloDe(c) === k).length;
  const color = (sin: number) => [0, 1, 2, 3].map(k => ({ k, n: cuantos(k, sin) + rnd() * 0.5 })).sort((a, b) => b.n - a.n)[0].k, dijo = rnd() < (nivel === 'facil' ? 0.55 : nivel === 'normal' ? 0.9 : 1);
  if (rnd() < (nivel === 'facil' ? 0.5 : nivel === 'normal' ? 0.12 : 0)) return { c: l[azar(l.length, rnd)], color: azar(4, rnd), a: otros[azar(otros.length, rnd)].i, dijo };
  const apura = e.manos[sigue(e, j)].length <= 3, v = l.map(c => {
    const k = valorDe(c), p = paloDe(c), d = daDe(c), resta = mano.length - 1;
    return { c, v: (p === null ? -3 : cuantos(p, c)) + (e.junto ? 20 - d : d ? (apura ? 8 : 1.5) : 0) + (k === 15 ? cuantos(p!, c) * 3 : 0) + (k === 16 ? 5 : 0) + (k === 10 || k === 11 ? (apura ? 5 : 1.5) : 0) + (k === 7 ? (resta - otros[0].n) * 1.6 : k === 0 ? (resta - e.manos[(j - e.sentido + e.manos.length) % e.manos.length].length) * 1.2 : 0) + rnd() * 0.3 };
  }).sort((a, b) => b.v - a.v)[0].c;
  return { c: v, color: color(v), a: otros[0].i, dijo };
}
/** Para imaginar: la primera que se pueda, con las de todo color al final. Rápida, porque se usa miles de veces. */
function deprisa(e: Piedad, rnd: () => number): PonePiedad {
  if (e.tomo !== null) return { c: e.tomo, color: azar(4, rnd), dijo: true };
  const m = e.manos[e.turno], n = m.length, k = azar(n, rnd); let guarda: number | null = null, tira: number | null = null;
  for (let i = 0; i < n; i++) { const c = m[(i + k) % n]; if (!puedePiedad(e, c)) continue; if (paloDe(c) === null) guarda ??= c; else if (valorDe(c) === 15) { tira = c; break; } else tira ??= c; }
  const c = tira ?? guarda; if (c === null) return { c };
  let a: number | undefined; if (valorDe(c) === 7) e.manos.forEach((x, i) => { if (i !== e.turno && !e.fuera[i] && (a === undefined || x.length < e.manos[a].length)) a = i; });
  return { c, a, color: paloDe(m.find(x => x !== c && paloDe(x) !== null) ?? 0)!, dijo: true };
}
/** En difícil reparte al azar lo que no ve y juega muchas veces con cada carta que puede poner. */
function imagina(e: Piedad, l: number[], rnd: () => number, ms: number): PonePiedad {
  const j = e.turno, otros = e.manos.map((m, i) => ({ i, n: m.length })).filter(x => x.i !== j && !e.fuera[x.i]).sort((a, b) => a.n - b.n), colores = [...new Set(e.manos[j].map(paloDe).filter(p => p !== null))];
  const ops: PonePiedad[] = l.flatMap((c): PonePiedad[] => (paloDe(c) !== null ? [{ c, a: otros[0].i, dijo: true }] : (colores.length ? colores : [0]).map(color => ({ c, color, dijo: true }))));
  if (ops.length === 1) return ops[0];
  const ocultas = [...e.manos.flatMap((m, i) => (i === j ? [] : m)), ...e.mazo], v = ops.map(() => 0), hasta = performance.now() + ms;
  for (let n = 0; n < 400 && performance.now() < hasta; n++) {
    const r = revuelve(ocultas, rnd); let k = 0; const manos = e.manos.map((m, i) => (i === j ? m : r.slice(k, k += m.length))), x = { ...e, manos, mazo: r.slice(k) };
    ops.forEach((o, i) => { let s = ponePiedad(x, o.c!, o, rnd); for (let t = 0; t < 70 && s.gana === null && !s.fuera[j]; t++) { const q = deprisa(s, rnd); s = q.c === null ? tomaPiedad(s, rnd) : ponePiedad(s, q.c, q, rnd); } v[i] += s.gana === j ? 1 : s.gana !== null || s.fuera[j] ? -1 : -(s.manos[j].length / LIMITE); });
  }
  return ops[v.indexOf(Math.max(...v))];
}
