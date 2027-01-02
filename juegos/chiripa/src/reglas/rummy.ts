// Rummy 500: se toma del mazo o del pozo, se bajan tercias y corridas, y se pega en lo que ya está en la mesa. Gana quien llega primero a la meta.
import { numIngles, paloIngles } from '../baraja.ts';
import { azar, revuelve } from '../tipos.ts';

/** Un juego en la mesa: sus cartas en orden y de quién es cada una, porque quien pega se lleva los puntos. */
export interface Juntas { c: number[]; de: number[]; }
/**
 * `pozo`: lo que se ha tirado, la última hasta arriba. `debe`: la que tomó de en medio del pozo y tiene que usar antes que nada.
 * `vistas`: las que cada quien tomó del pozo y todos saben que trae. `puntos`: lo de las manos anteriores.
 */
export interface Rummy { mazo: number[]; pozo: number[]; manos: number[][]; mesa: Juntas[]; turno: number; fase: 'toma' | 'baja'; debe: number | null; vistas: number[][]; abre: number; mano: number; puntos: number[]; meta: number; cierre: { baja: number[]; resta: number[]; gano: number | null } | null; ult: { j: number; que: 'mazo' | 'pozo' | 'baja' | 'tira'; c: number[]; en?: number } | null; n: number; }
/** Bajar: las cartas de mi mano, en un juego nuevo o en uno de la mesa (`en`). */
export interface Bajada { c: number[]; en: number | null; }

/** Del 2 al 9 valen 5; del 10 al rey, 10; el as, 15. */
export const valor = (c: number) => { const n = numIngles(c); return n === 12 ? 15 : n >= 8 ? 10 : 5; };
export const suma = (l: number[]) => l.reduce((a, c) => a + valor(c), 0);
export const ordenaR = (l: number[]) => [...l].sort((a, b) => paloIngles(a) - paloIngles(b) || numIngles(a) - numIngles(b));
/** Las cartas en orden si hacen juego: tres o cuatro del mismo número, o tres o más seguidas del mismo palo. El as va antes del 2 o después del rey. */
export function hacen(l: number[]): number[] | null {
  if (l.length < 3) return null;
  if (l.every(c => numIngles(c) === numIngles(l[0]))) return l.length < 5 ? [...l].sort((a, b) => a - b) : null;
  if (l.some(c => paloIngles(c) !== paloIngles(l[0]))) return null;
  for (const as of [12, -1]) {
    const n = (c: number) => (numIngles(c) === 12 ? as : numIngles(c)), o = [...l].sort((a, b) => n(a) - n(b));
    if (o.every((c, i) => !i || n(c) === n(o[i - 1]) + 1)) return o;
  }
  return null;
}
export const pega = (m: Juntas, l: number[]) => hacen([...m.c, ...l]);

const reparte = (gente: number, rnd: () => number) => { const l = revuelve(Array.from({ length: 52 }, (_, i) => i), rnd), k = gente === 2 ? 13 : 7; return { manos: Array.from({ length: gente }, (_, j) => ordenaR(l.slice(j * k, j * k + k))), pozo: [l[gente * k]], mazo: l.slice(gente * k + 1) }; };
const limpia = { mesa: [] as Juntas[], fase: 'toma' as const, debe: null, cierre: null, ult: null, n: 0 };
export function nuevoRummy(gente: number, meta: number, rnd = Math.random): Rummy {
  const abre = azar(gente, rnd);
  return { ...limpia, ...reparte(gente, rnd), turno: abre, abre, mano: 1, puntos: Array(gente).fill(0), vistas: Array.from({ length: gente }, () => []), meta };
}
export function otraRummy(e: Rummy, rnd = Math.random): Rummy {
  const gente = e.manos.length, abre = (e.abre + 1) % gente;
  return { ...limpia, ...reparte(gente, rnd), turno: abre, abre, mano: e.mano + 1, puntos: totales(e), vistas: e.manos.map(() => []), meta: e.meta };
}
/** Lo que cada quien lleva bajado en esta mano. */
export const bajado = (e: Rummy) => e.manos.map((_, j) => e.mesa.reduce((s, m) => s + m.c.reduce((a, c, i) => a + (m.de[i] === j ? valor(c) : 0), 0), 0));
/** Los puntos ya con esta mano, si se acabó. */
export const totales = (e: Rummy) => e.puntos.map((p, j) => p + (e.cierre ? e.cierre.baja[j] - e.cierre.resta[j] : 0));
/** Quién ganó la partida: alguien llegó a la meta y nadie lo empata. */
export function ganoRummy(e: Rummy): number | null {
  if (!e.cierre) return null;
  const t = totales(e), m = Math.max(...t), l = t.flatMap((x, j) => (x === m ? [j] : []));
  return m >= e.meta && l.length === 1 ? l[0] : null;
}
const cierra = (e: Rummy, gano: number | null): Rummy => ({ ...e, cierre: { baja: bajado(e), resta: e.manos.map(suma), gano } });

/** Las bajadas que llevan la carta `c`, con las cartas de `l` (que ya la incluye). */
export function bajadasCon(l: number[], mesa: Juntas[], c: number): Bajada[] {
  const s: Bajada[] = todas(l).filter(x => x.includes(c)).map(x => ({ c: x, en: null }));
  mesa.forEach((m, en) => { for (const x of pegues(m, l)) if (x.includes(c)) s.push({ c: x, en }); });
  return s;
}
/** Todos los juegos que salen de estas cartas. De las tercias de cuatro, también las de tres. */
export function todas(l: number[]): number[][] {
  const s: number[][] = [], hay = new Set(l);
  for (let n = 0; n < 13; n++) { const g = [0, 1, 2, 3].map(p => p * 13 + n).filter(c => hay.has(c)); if (g.length === 4) { s.push(g); for (const c of g) s.push(g.filter(x => x !== c)); } else if (g.length === 3) s.push(g); }
  for (let p = 0; p < 4; p++) for (let a = -1; a < 11; a++) { const x: number[] = []; for (let n = a; n < 13; n++) { const c = p * 13 + (n < 0 ? 12 : n); if (!hay.has(c) || x.includes(c)) break; x.push(c); if (x.length >= 3) s.push([...x]); } }
  return s;
}
/** Lo que se le puede pegar a un juego: una carta, o varias seguidas por una punta. */
function pegues(m: Juntas, l: number[]): number[][] {
  const s: number[][] = [], van = (ya: number[]) => { for (const c of l) { if (ya.includes(c)) continue; const q = pega(m, [...ya, c]); if (q && (!ya.length || !m.c.includes(q[q.indexOf(ya[0]) + (q.indexOf(c) > q.indexOf(ya[0]) ? 1 : -1)]))) { const x = [...ya, c]; if (!s.some(y => y.length === x.length && y.every(k => x.includes(k)))) { s.push(x); van(x); } } } };
  van([]);
  return s;
}
export const cabe = (e: Rummy, c: number) => e.mesa.flatMap((m, i) => (pega(m, [c]) ? [i] : []));

export const tomaMazo = (e: Rummy): Rummy => { const c = e.mazo[0]; return { ...e, mazo: e.mazo.slice(1), manos: e.manos.map((m, j) => (j === e.turno ? ordenaR([...m, c]) : m)), fase: 'baja', ult: { j: e.turno, que: 'mazo', c: [c] }, n: e.n + 1 }; };
/** La de arriba del pozo se toma sin más. De más abajo, esa carta se tiene que usar en este turno. */
export const puedeTomar = (e: Rummy, i: number) => i === e.pozo.length - 1 || bajadasCon([...e.manos[e.turno], ...e.pozo.slice(i)], e.mesa, e.pozo[i]).length > 0;
export function tomaPozo(e: Rummy, i: number): Rummy {
  const l = e.pozo.slice(i), j = e.turno;
  return { ...e, pozo: e.pozo.slice(0, i), manos: e.manos.map((m, k) => (k === j ? ordenaR([...m, ...l]) : m)), vistas: e.vistas.map((m, k) => (k === j ? [...m, ...l] : m)), fase: 'baja', debe: l.length > 1 ? l[0] : null, ult: { j, que: 'pozo', c: l }, n: e.n + 1 };
}
export const puedeBajar = (e: Rummy, b: Bajada) => b.c.length > 0 && (e.debe === null || b.c.includes(e.debe)) && !!(b.en === null ? hacen(b.c) : pega(e.mesa[b.en], b.c));
const quita = (e: Rummy, l: number[]) => ({ manos: e.manos.map((m, j) => (j === e.turno ? m.filter(c => !l.includes(c)) : m)), vistas: e.vistas.map((m, j) => (j === e.turno ? m.filter(c => !l.includes(c)) : m)) });
export function bajaRummy(e: Rummy, b: Bajada): Rummy {
  const j = e.turno, mesa = b.en === null ? [...e.mesa, { c: hacen(b.c)!, de: b.c.map(() => j) }] : e.mesa.map((m, i) => { if (i !== b.en) return m; const c = pega(m, b.c)!; return { c, de: c.map(x => (b.c.includes(x) ? j : m.de[m.c.indexOf(x)])) }; });
  const s: Rummy = { ...e, ...quita(e, b.c), mesa, debe: null, ult: { j, que: 'baja', c: b.c, en: b.en ?? mesa.length - 1 }, n: e.n + 1 };
  return s.manos[j].length ? s : cierra(s, j);
}
/** Tirar una termina el turno. Si era la última, o ya no queda mazo, se acaba la mano. */
export function tiraRummy(e: Rummy, c: number): Rummy {
  const j = e.turno, s: Rummy = { ...e, ...quita(e, [c]), pozo: [...e.pozo, c], fase: 'toma', turno: (j + 1) % e.manos.length, ult: { j, que: 'tira', c: [c] }, n: e.n + 1 };
  return !s.manos[j].length ? cierra(s, j) : !s.mazo.length ? cierra(s, null) : s;
}

// ---- La IA. Solo mira su mano, la mesa, el pozo y lo que los demás tomaron a la vista.
export type JugadaR = { que: 'mazo' } | { que: 'pozo'; i: number } | { que: 'baja'; b: Bajada } | { que: 'tira'; c: number };
interface Plan { van: Bajada[]; pts: number; quedan: number[]; }
/** Lo que más puntos baja de una mano, contando lo que se pega. `antes`: la primera tiene que llevar esta carta. */
function plan(l: number[], mesa: Juntas[], antes: number | null = null): Plan {
  if (antes !== null) {
    let m: Plan | null = null;
    for (const b of bajadasCon(l, mesa, antes)) { const s = plan(l.filter(c => !b.c.includes(c)), con(mesa, b)), pts = s.pts + suma(b.c); if (!m || pts > m.pts) m = { van: [b, ...s.van], pts, quedan: s.quedan }; }
    return m ?? { van: [], pts: -999, quedan: l };
  }
  const js = todas(l).map(c => ({ c, v: suma(c) })).sort((a, b) => b.v - a.v); let mejor = -1, van: number[][] = [], pasos = 0;
  const busca = (i: number, usa: Set<number>, v: number, ya: number[][]) => {
    if (v > mejor) { mejor = v; van = ya; }
    for (; i < js.length && pasos < 300; i++) { const q = js[i]; if (q.c.some(c => usa.has(c))) continue; pasos++; busca(i + 1, new Set([...usa, ...q.c]), v + q.v, [...ya, q.c]); }
  };
  busca(0, new Set(), 0, []);
  const s: Bajada[] = van.map(c => ({ c, en: null })); let t = mesa, quedan = l.filter(c => !van.some(x => x.includes(c)));
  for (const b of s) t = con(t, b);
  for (let sigue = true; sigue;) { sigue = false; for (const c of quedan) { const en = t.findIndex(m => pega(m, [c])); if (en >= 0) { const b = { c: [c], en }; s.push(b); t = con(t, b); quedan = quedan.filter(x => x !== c); sigue = true; break; } } }
  return { van: s, pts: s.reduce((a, b) => a + suma(b.c), 0), quedan };
}
const con = (mesa: Juntas[], b: Bajada): Juntas[] => (b.en === null ? [...mesa, { c: hacen(b.c)!, de: [] }] : mesa.map((m, i) => (i === b.en ? { c: pega(m, b.c)!, de: [] } : m)));
/** Las que le faltan a un par de cartas para hacer juego. */
function faltan(a: number, b: number): number[] {
  const x = numIngles(a), y = numIngles(b), p = paloIngles(a) * 13;
  if (x === y) return [0, 1, 2, 3].map(k => k * 13 + x).filter(c => c !== a && c !== b);
  if (paloIngles(a) !== paloIngles(b)) return [];
  const s: number[] = [];
  for (const [i, k] of [[x, y], [x === 12 ? -1 : x, y === 12 ? -1 : y]]) { const d = Math.abs(i - k), m = Math.min(i, k); for (const n of d === 1 ? [m - 1, m + 2] : d === 2 ? [m + 1] : []) if (n >= -1 && n < 13) { const c = p + (n < 0 ? 12 : n); if (c !== a && c !== b && !s.includes(c)) s.push(c); } if (x !== 12 && y !== 12) break; }
  return s;
}
interface Mira { fuera: Set<number>; pozo: Set<number>; otros: Set<number>; prisa: number; }
/** Cuánto vale lo que se queda en la mano: lo que promete menos lo que costaría si se acabara ahorita. */
function queda(l: number[], m: Mira): number {
  let v = -suma(l) * m.prisa;
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) for (const c of faltan(l[i], l[k])) if (!m.fuera.has(c) && !l.includes(c)) v += (valor(l[i]) + valor(l[k]) + valor(c)) * (m.pozo.has(c) ? 0.34 : m.otros.has(c) ? 0.02 : 0.13);
  return v;
}
/** Qué tanto le ayuda al que sigue la carta que tiro. */
function regalo(c: number, mesa: Juntas[], m: Mira, mia: number[]): number {
  let v = mesa.some(x => pega(x, [c])) ? valor(c) * 1.1 : 0;
  const sueltas = Array.from({ length: 52 }, (_, i) => i).filter(x => !m.fuera.has(x) && !mia.includes(x) && x !== c);
  for (let i = 0; i < sueltas.length; i++) for (let k = i + 1; k < sueltas.length; k++) { const a = sueltas[i], b = sueltas[k]; if (Math.abs(numIngles(a) - numIngles(b)) > 2 && numIngles(a) !== 12 && numIngles(b) !== 12) continue; if (!hacen([a, b, c])) continue; const p = (x: number) => (m.otros.has(x) ? 1 : m.pozo.has(x) ? 0.9 : 0.27); v += (valor(a) + valor(b) + valor(c)) * p(a) * p(b) * 0.45; }
  return v;
}
function tirada(l: number[], mesa: Juntas[], m: Mira, cuida: number): { c: number; v: number } {
  let r = { c: l[0], v: -Infinity };
  for (const c of l) { const v = queda(l.filter(x => x !== c), m) - (cuida ? regalo(c, mesa, m, l) * cuida : 0); if (v > r.v) r = { c, v }; }
  return r;
}
export function piensaRummy(e: Rummy, nivel: string, rnd = Math.random, ms = 400): JugadaR {
  const j = e.turno, mano = e.manos[j], dif = nivel === 'dificil', facil = nivel === 'facil', hasta = performance.now() + ms;
  const menos = Math.min(...e.manos.flatMap((m, k) => (k === j ? [] : [m.length]))), lleno = e.manos.length === 2 ? 13 : 7;
  const mira: Mira = { fuera: new Set(e.mesa.flatMap(m => m.c)), pozo: new Set(e.pozo), otros: new Set(dif ? e.vistas.flatMap((v, k) => (k === j ? [] : v)) : []), prisa: dif ? 0.2 + 0.7 * Math.max(0, 1 - Math.min(menos / lleno, e.mazo.length / 14)) : 0.35 };
  const vale = (l: number[], debe: number | null = null) => { const p = plan(l, e.mesa, debe); return p.pts + (p.quedan.length ? tirada(p.quedan, e.mesa, mira, 0).v : 20); };
  if (e.fase === 'toma') {
    // En fácil solo se fija en la de arriba, y a veces ni en esa.
    if (facil) return rnd() > 0.35 && bajadasCon([...mano, e.pozo.at(-1)!], e.mesa, e.pozo.at(-1)!).length ? { que: 'pozo', i: e.pozo.length - 1 } : { que: 'mazo' };
    const no = Array.from({ length: 52 }, (_, i) => i).filter(c => !mano.includes(c) && !mira.fuera.has(c) && !mira.pozo.has(c) && !mira.otros.has(c)), sacan = revuelve(no, rnd).slice(0, dif ? 14 : 5);
    let v = 0, n = 0; for (const c of sacan) { v += vale([...mano, c]); n++; if (performance.now() > hasta) break; }
    let m: JugadaR = { que: 'mazo' }, mejor = n ? v / n : -Infinity;
    for (let i = e.pozo.length - 1; i >= 0; i--) {
      if (!puedeTomar(e, i) || (!dif && e.pozo.length - i > 6)) continue;
      const arriba = i === e.pozo.length - 1, x = vale([...mano, ...e.pozo.slice(i)], arriba ? null : e.pozo[i]);
      if (x > mejor) { mejor = x; m = { que: 'pozo', i }; }
    }
    return m;
  }
  const p = plan(mano, e.mesa, e.debe);
  if (p.van.length && (!facil || e.debe !== null || rnd() > 0.2)) return { que: 'baja', b: p.van[0] };
  if (facil && rnd() < 0.3) return { que: 'tira', c: mano[azar(mano.length, rnd)] };
  return { que: 'tira', c: tirada(mano, e.mesa, mira, dif ? 1 : facil ? 0 : 0.25).c };
}
