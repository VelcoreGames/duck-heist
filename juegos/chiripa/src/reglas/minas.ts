// Buscaminas: la primera nunca truena, y el campo se arma para que siempre se pueda resolver pensando, sin adivinar.
import { revuelve } from '../tipos.ts';

export const CAMPOS: Record<string, [number, number, number]> = { facil: [8, 10, 10], normal: [9, 13, 20], dificil: [10, 14, 29] };
/** `v`: 0 tapada, 1 abierta, 2 con bandera. `minas` vacío hasta la primera. */
export interface Minas { w: number; h: number; n: number; minas: number[]; v: number[]; truena: number; }
export const nuevasMinas = (nivel: string): Minas => { const [w, h, n] = CAMPOS[nivel] ?? CAMPOS.normal; return { w, h, n, minas: [], v: Array<number>(w * h).fill(0), truena: -1 }; };
export const junto = (w: number, h: number, i: number) => { const f = Math.floor(i / w), c = i % w, l: number[] = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && f + a >= 0 && f + a < h && c + b >= 0 && c + b < w) l.push((f + a) * w + c + b); return l; };
export const cuantas = (e: Pick<Minas, 'w' | 'h' | 'minas'>, i: number) => junto(e.w, e.h, i).filter(x => e.minas.includes(x)).length;
function abre(w: number, h: number, hay: Set<number>, abiertas: Set<number>, i: number) { const cola = [i]; while (cola.length) { const c = cola.pop()!; if (abiertas.has(c) || hay.has(c)) continue; abiertas.add(c); const j = junto(w, h, c); if (!j.some(x => hay.has(x))) cola.push(...j); } }
/** Lo que se puede deducir de lo que está a la vista: casillas seguras y casillas con mina. */
export function deduce(w: number, h: number, numero: (i: number) => number, abiertas: Set<number>, total: number): { seguras: Set<number>; minas: Set<number> } {
  const minas = new Set<number>(), seguras = new Set<number>();
  for (;;) {
    const antes = minas.size + seguras.size, reglas: { l: number[]; n: number }[] = [];
    for (const i of abiertas) { const j = junto(w, h, i).filter(x => !abiertas.has(x) && !seguras.has(x)), l = j.filter(x => !minas.has(x)), n = numero(i) - (j.length - l.length); if (l.length) reglas.push({ l, n }); }
    const libres: number[] = []; for (let i = 0; i < w * h; i++) if (!abiertas.has(i) && !minas.has(i) && !seguras.has(i)) libres.push(i);
    if (libres.length <= 12) reglas.push({ l: libres, n: total - minas.size }); // al final ya cuenta saber cuántas quedan
    const aplica = (l: number[], n: number) => { if (n === 0) l.forEach(x => seguras.add(x)); else if (n === l.length) l.forEach(x => minas.add(x)); };
    for (const r of reglas) aplica(r.l, r.n);
    if (minas.size + seguras.size === antes) for (const a of reglas) for (const b of reglas) {
      if (a === b || !a.l.some(x => b.l.includes(x))) continue;
      const soloB = b.l.filter(x => !a.l.includes(x)), soloA = a.l.filter(x => !b.l.includes(x));
      if (!soloA.length) aplica(soloB, b.n - a.n); // a está metida en b
      else if (b.n - a.n === soloB.length) { soloB.forEach(x => minas.add(x)); soloA.forEach(x => seguras.add(x)); }
    }
    if (minas.size + seguras.size === antes) return { seguras, minas };
  }
}
function sale(w: number, h: number, minas: number[], i: number): boolean {
  const hay = new Set(minas), abiertas = new Set<number>(), n = (k: number) => junto(w, h, k).filter(x => hay.has(x)).length;
  abre(w, h, hay, abiertas, i);
  while (abiertas.size < w * h - minas.length) { const { seguras } = deduce(w, h, n, abiertas, minas.length); if (!seguras.size) return false; for (const s of seguras) abre(w, h, hay, abiertas, s); }
  return true;
}
export function siembra(w: number, h: number, n: number, i: number, rnd = Math.random, ms = 900): number[] {
  const lejos = Array.from({ length: w * h }, (_, k) => k).filter(k => k !== i && !junto(w, h, i).includes(k)), hasta = performance.now() + ms;
  let m: number[];
  do m = revuelve(lejos, rnd).slice(0, n); while (!sale(w, h, m, i) && performance.now() < hasta);
  return m;
}
/** Destapa. Sobre un número con sus banderas completas, destapa lo que le falta alrededor. */
export function tocaMina(e: Minas, i: number, rnd = Math.random): Minas {
  if (e.v[i] === 2) return e;
  const minas = e.minas.length ? e.minas : siembra(e.w, e.h, e.n, i, rnd), hay = new Set(minas), v = [...e.v], abiertas = new Set(v.flatMap((x, k) => (x === 1 ? [k] : [])));
  let van = [i];
  if (v[i] === 1) { const j = junto(e.w, e.h, i); if (j.filter(x => v[x] === 2).length !== cuantas({ ...e, minas }, i)) return e; van = j.filter(x => v[x] === 0); }
  const truena = van.find(x => hay.has(x)) ?? -1;
  if (truena < 0) for (const x of van) abre(e.w, e.h, hay, abiertas, x);
  return { ...e, minas, v: v.map((x, k) => (abiertas.has(k) ? 1 : x)), truena };
}
export const bandera = (e: Minas, i: number): Minas => (e.v[i] === 1 ? e : { ...e, v: e.v.map((x, k) => (k === i ? 2 - x : x)) });
export const limpio = (e: Minas) => e.minas.length > 0 && e.v.filter(x => x === 1).length === e.w * e.h - e.n;
/** Una casilla segura que se puede deducir; si no hay, una segura cualquiera junto a lo abierto. */
export function pistaMinas(e: Minas): number {
  if (!e.minas.length) return Math.floor(e.h / 2) * e.w + Math.floor(e.w / 2);
  const abiertas = new Set(e.v.flatMap((x, k) => (x === 1 ? [k] : []))), { seguras } = deduce(e.w, e.h, i => cuantas(e, i), abiertas, e.n), l = seguras.size ? [...seguras] : e.v.flatMap((x, k) => (x !== 1 && !e.minas.includes(k) ? [k] : []));
  return l.find(x => e.v[x] === 0) ?? l[0] ?? -1;
}
