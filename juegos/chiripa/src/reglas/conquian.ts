// Conquián para dos: 8 cartas de baraja española y gana quien baja 9 en juegos. La que sale del montón se usa en la mesa o se deja pasar.
import { azar, revuelve } from '../tipos.ts';
import { esJuego, numEspanol, paloEspanol } from '../baraja.ts';

/** `sale`: la carta al centro. `tiro`: quién la tiró (null si salió del montón). `fase`: a ver si le sirve a `turno`, o `turno` tiene que tirar una. `primero`: a quién se le ofreció primero. */
export interface Conquian { mazo: number[]; manos: number[][]; bajas: number[][][]; sale: number | null; tiro: number | null; turno: number; primero: number; fase: 'sirve' | 'tira' | 'fin'; pasadas: number[]; vueltas: number; gana: number | null; ult: { j: number; que: 'baja' | 'pasa' | 'tira' | 'saca'; c: number } | null; /** Solo para la guía: la que te toca sacar sigue sin destaparse. */ tapada?: boolean; }
/** Bajar: las de mi mano que van con la que salió, en un juego nuevo o en uno que ya tengo (`en`). */
export interface Bajada { con: number[]; en: number | null; }
export function nuevoConquian(rnd = Math.random): Conquian {
  const l = revuelve(Array.from({ length: 40 }, (_, i) => i), rnd), j = azar(2, rnd);
  return { manos: [l.slice(0, 8), l.slice(8, 16)], bajas: [[], []], sale: l[16], mazo: l.slice(17), tiro: null, turno: j, primero: j, fase: 'sirve', pasadas: [], vueltas: 0, gana: null, ult: null };
}
export const bajadas = (e: Conquian, j: number) => e.bajas[j].reduce((a, b) => a + b.length, 0);
/** Todo lo que se puede bajar con la carta que salió. */
export function posibles(e: Conquian, j = e.turno): Bajada[] {
  const c = e.sale;
  if (c === null) return [];
  const mano = e.manos[j], l: Bajada[] = [], iguales = mano.filter(x => numEspanol(x) === numEspanol(c));
  for (let i = 0; i < iguales.length; i++) for (let k = i + 1; k < iguales.length; k++) l.push({ con: [iguales[i], iguales[k]], en: null });
  if (iguales.length === 3) l.push({ con: iguales, en: null });
  const hay = (x: number) => mano.includes(x) && paloEspanol(x) === paloEspanol(c);
  for (let a = c; a === c || hay(a); a--) for (let b: number = c; b === c || hay(b); b++) if (b - a >= 2) l.push({ con: Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(x => x !== c), en: null });
  e.bajas[j].forEach((b, en) => {
    if (esJuego([...b, c])) l.push({ con: [], en });
    // También con las mías que alargan el mismo juego junto con la que salió.
    for (let n = 1; n <= mano.length; n++) for (const con of [Array.from({ length: n }, (_, i) => c + 1 + i), Array.from({ length: n }, (_, i) => c - 1 - i)]) if (con.every(hay) && esJuego([...b, c, ...con])) l.push({ con, en });
  });
  return l;
}
export function bajaConquian(e: Conquian, { con, en }: Bajada): Conquian {
  const j = e.turno, c = e.sale!, orden = (l: number[]) => [...l].sort((a, b) => a - b), bajas = e.bajas.map((b, i) => (i !== j ? b : en === null ? [...b, orden([c, ...con])] : b.map((x, k) => (k === en ? orden([...x, c, ...con]) : x))));
  const s: Conquian = { ...e, bajas, manos: e.manos.map((m, i) => (i === j ? m.filter(x => !con.includes(x)) : m)), sale: null, tiro: null, fase: 'tira', ult: { j, que: 'baja', c } };
  return bajadas(s, j) >= 9 ? { ...s, fase: 'fin', gana: j } : s;
}
/** Cuando se acaba el montón se revuelven las que nadie quiso, hasta dos veces; después nadie gana. */
export const VUELTAS = 2;
function saca(e: Conquian, j: number, rnd: () => number): Conquian {
  if (!e.mazo.length && (e.vueltas >= VUELTAS || !e.pasadas.length)) return { ...e, sale: null, fase: 'fin', gana: null };
  const s = e.mazo.length ? e : { ...e, mazo: revuelve(e.pasadas, rnd), pasadas: [], vueltas: e.vueltas + 1 };
  return { ...s, sale: s.mazo[0], mazo: s.mazo.slice(1), tiro: null, turno: j, primero: j, fase: 'sirve' };
}
/** No me sirve: se le ofrece al otro o, si ya la vio, se va y sale otra. */
export function pasaConquian(e: Conquian, rnd = Math.random): Conquian {
  const j = e.turno, c = e.sale!, ult = { j, que: 'pasa' as const, c };
  if (e.tiro === null && j === e.primero) return { ...e, turno: 1 - j, ult };
  return { ...saca({ ...e, pasadas: [...e.pasadas, c] }, e.tiro === null ? 1 - e.primero : j, rnd), ult };
}
/** Después de bajar se tira una, y al otro le puede servir. */
export const tiraConquian = (e: Conquian, c: number): Conquian => ({ ...e, manos: e.manos.map((m, i) => (i === e.turno ? m.filter(x => x !== c) : m)), sale: c, tiro: e.turno, turno: 1 - e.turno, primero: 1 - e.turno, fase: 'sirve', ult: { j: e.turno, que: 'tira', c } });

/** Qué tan bien anda una mano: cuántas cartas vivas le completan un juego. */
function promesa(mano: number[], bajas: number[][], muertas: Set<number>): number {
  let v = 0;
  const e = { manos: [mano], bajas: [bajas], sale: 0, turno: 0 } as unknown as Conquian;
  for (let c = 0; c < 40; c++) { if (muertas.has(c) || mano.includes(c)) continue; e.sale = c; const l = posibles(e, 0); if (l.length) v += 3 + Math.max(...l.map(b => b.con.length)); }
  // Las parejas y las casi seguidas también van ayudando.
  for (const a of mano) for (const b of mano) if (a < b && (numEspanol(a) === numEspanol(b) || (paloEspanol(a) === paloEspanol(b) && b - a < 3))) v += 0.6;
  return v;
}
/** Las que ya no pueden salir. Mientras falte una vuelta, las pasadas todavía regresan. */
const muertas = (e: Conquian) => new Set([...(e.vueltas < VUELTAS ? [] : e.pasadas), ...e.bajas.flat(2)]);
export function piensaSirve(e: Conquian, nivel: string, rnd = Math.random, ms = 500): Bajada | null {
  const l = posibles(e), j = e.turno;
  if (!l.length || (nivel === 'facil' && rnd() < 0.3)) return null;
  if (nivel === 'dificil') return imagina(e, [...l, null], b => (b ? bajaConquian(e, b) : pasaConquian(e, rnd)), rnd, ms);
  const fuera = muertas(e), v = l.map(b => { const s = bajaConquian(e, b); if (s.gana === j) return { b, v: 1e4 }; const m = s.manos[j]; return { b, v: bajadas(s, j) * 7 + Math.max(...m.map(c => promesa(m.filter(x => x !== c), s.bajas[j], fuera))) }; }).sort((a, b) => b.v - a.v);
  return rnd() < 0.3 ? v[azar(v.length, rnd)].b : v[0].b;
}
export function piensaTira(e: Conquian, nivel: string, rnd = Math.random, ms = 500): number {
  const j = e.turno, m = e.manos[j];
  if (nivel === 'dificil') return imagina(e, m, c => tiraConquian(e, c), rnd, ms);
  if (nivel === 'facil' && rnd() < 0.5) return m[azar(m.length, rnd)];
  const fuera = muertas(e);
  return m.map(c => ({ c, v: promesa(m.filter(x => x !== c), e.bajas[j], fuera) + rnd() * 9 })).sort((a, b) => b.v - a.v)[0].c;
}
/** Lo que acompaña a una carta en la mano: iguales y vecinas del mismo palo. */
const compania = (m: number[], c: number) => m.reduce((a, x) => a + (x === c ? 0 : numEspanol(x) === numEspanol(c) ? 2 : paloEspanol(x) === paloEspanol(c) && Math.abs(x - c) < 3 ? 3 - Math.abs(x - c) : 0), 0);
/** En difícil reparte al azar lo que no ve, prueba cada opción y juega muchas veces hasta el final. */
function imagina<X>(e: Conquian, ops: X[], haz: (x: X) => Conquian, rnd: () => number, ms: number): X {
  const j = e.turno, v = ops.map(() => 0), hasta = performance.now() + ms, ocultas = [...e.manos[1 - j], ...e.mazo], k = e.manos[1 - j].length, salen = ops.map(haz);
  for (let n = 0; n < 260 && performance.now() < hasta; n++) {
    const r = revuelve(ocultas, rnd);
    salen.forEach((s0, i) => {
      // La carta que ya salió del montón en esta opción no se vuelve a repartir.
      const libres = s0.mazo.length < e.mazo.length && s0.sale !== null ? r.filter(c => c !== s0.sale) : r;
      let s: Conquian = { ...s0, manos: s0.manos.map((m, q) => (q === j ? m : libres.slice(0, k))), mazo: libres.slice(k, k + s0.mazo.length) };
      for (let t = 0; t < 120 && s.fase !== 'fin'; t++) {
        const m = s.manos[s.turno];
        if (s.fase === 'tira') { let c = m[0], peor = 99; for (const x of m) { const w = compania(m, x) + rnd(); if (w < peor) { peor = w; c = x; } } s = tiraConquian(s, c); }
        else { const l = posibles(s); s = l.length ? bajaConquian(s, l.reduce((a, b) => (b.con.length > a.con.length ? b : a))) : pasaConquian(s, rnd); }
      }
      v[i] += s.gana === j ? 1 : s.gana === null ? 0 : -1;
    });
  }
  return ops[v.indexOf(Math.max(...v))];
}
