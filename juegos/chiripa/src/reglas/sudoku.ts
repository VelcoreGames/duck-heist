// Sudoku: se arma lleno y se le quitan números mientras siga teniendo una sola solución.
import { revuelve } from '../tipos.ts';

export interface Sudoku { pista: number[]; sol: number[]; t: number[]; notas: number[][]; fallas: number; }
const VEN = Array.from({ length: 81 }, (_, i) => { const f = Math.floor(i / 9), c = i % 9, s = new Set<number>(); for (let k = 0; k < 9; k++) { s.add(f * 9 + k); s.add(k * 9 + c); s.add((Math.floor(f / 3) * 3 + Math.floor(k / 3)) * 9 + Math.floor(c / 3) * 3 + (k % 3)); } s.delete(i); return [...s]; });
export const vecinas = (i: number) => VEN[i];
/** Cuántas soluciones tiene, contando hasta `tope`. Va siempre a la casilla con menos opciones. */
export function soluciones(t0: number[], tope = 2, rnd?: () => number): { n: number; sol: number[] } {
  const t = [...t0], usa = t.map((_, i) => VEN[i].reduce((m, v) => m | (t[v] ? 1 << t[v] : 0), 0)); let n = 0, sol: number[] = [];
  const ve = () => {
    let i = -1, menos = 10, m = 0;
    for (let k = 0; k < 81; k++) { if (t[k]) continue; let libres = 0; const u = usa[k]; for (let d = 1; d < 10; d++) if (!(u & (1 << d))) libres++; if (libres < menos) { menos = libres; i = k; m = u; if (!libres) return; if (libres === 1) break; } }
    if (i < 0) { n++; sol = [...t]; return; }
    const ds = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !(m & (1 << d)));
    for (const d of rnd ? revuelve(ds, rnd) : ds) { t[i] = d; const antes = VEN[i].map(v => usa[v]); for (const v of VEN[i]) usa[v] |= 1 << d; ve(); t[i] = 0; VEN[i].forEach((v, k) => { usa[v] = antes[k]; }); if (n >= tope) return; }
  };
  ve();
  return { n, sol };
}
const DEJA: Record<string, number> = { facil: 42, normal: 33, dificil: 26 };
/** ¿Sale con lo más sencillo: casillas con una sola opción y números con un solo lugar? */
export function sencillo(p: number[]): boolean {
  const t = [...p];
  for (;;) {
    let hizo = false;
    const ops = t.map((x, i) => (x ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !VEN[i].some(v => t[v] === d))));
    ops.forEach((o, i) => { if (!t[i] && o.length === 1 && !VEN[i].some(v => t[v] === o[0])) { t[i] = o[0]; hizo = true; } });
    if (hizo) continue;
    for (let i = 0; i < 81 && !hizo; i++) for (const d of ops[i]) { const f = Math.floor(i / 9), c = i % 9; if ([(v: number) => Math.floor(v / 9) === f, (v: number) => v % 9 === c, (v: number) => Math.floor(v / 27) === Math.floor(i / 27) && Math.floor((v % 9) / 3) === Math.floor(c / 3)].some(z => !VEN[i].some(v => z(v) && ops[v].includes(d)))) { t[i] = d; hizo = true; break; } }
    if (!hizo) return !t.includes(0);
  }
}
export function nuevoSudoku(nivel: string, rnd = Math.random): Sudoku {
  for (let intento = 0; ; intento++) {
    const sol = soluciones(Array<number>(81).fill(0), 1, rnd).sol, t = [...sol], deja = DEJA[nivel] ?? 33; let n = 81;
    // Se quitan de dos en dos, una enfrente de la otra, para que se vea parejo.
    for (const i of revuelve(Array.from({ length: 41 }, (_, k) => k), rnd)) { if (n <= deja) break; const o = 80 - i, a = t[i], b = t[o]; t[i] = t[o] = 0; if (soluciones(t).n !== 1) { t[i] = a; t[o] = b; } else n -= i === o ? 1 : 2; }
    const facil = sencillo(t);
    if (intento < 12 && (n > deja + 2 || (nivel === 'dificil' ? facil : !facil))) continue;
    return { pista: t, sol, t: [...t], notas: t.map(() => []), fallas: 0 };
  }
}
/** Pone un número (0 borra) y quita ese número de las notas de sus vecinas. */
export function ponSudoku(e: Sudoku, i: number, d: number): Sudoku {
  if (e.pista[i]) return e;
  const t = [...e.t], notas = e.notas.map((n, k) => (k === i ? [] : d && VEN[i].includes(k) ? n.filter(x => x !== d) : n));
  t[i] = t[i] === d ? 0 : d;
  return { ...e, t, notas, fallas: e.fallas + (t[i] && t[i] !== e.sol[i] ? 1 : 0) };
}
export const notaSudoku = (e: Sudoku, i: number, d: number): Sudoku => (e.pista[i] || e.t[i] ? e : { ...e, notas: e.notas.map((n, k) => (k !== i ? n : n.includes(d) ? n.filter(x => x !== d) : [...n, d].sort())) });
/** Dónde ayudar: la que está mal o, si no, la que tiene menos opciones. */
export function pistaSudoku(e: Sudoku): number { const mal = e.t.findIndex((x, i) => x && x !== e.sol[i]); if (mal >= 0) return mal; let i = -1, menos = 10; e.t.forEach((x, k) => { if (x) return; const n = 9 - new Set(VEN[k].map(v => e.t[v]).filter(Boolean)).size; if (n < menos) { menos = n; i = k; } }); return i; }
export const listoSudoku = (e: Sudoku) => e.t.every((x, i) => x === e.sol[i]);
