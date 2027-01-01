// 2048, el quince, las torres de Hanói y brinca y quita (senku): los de mover piezas por un tablero.
import { azar } from '../tipos.ts';

// ---- 2048. Cada ficha tiene su número propio para que se vea deslizar.
export interface Ficha2048 { id: number; v: number; i: number; de?: number[]; nueva?: boolean; }
/** `n`: casillas por lado. `piedra`: la casilla tapada del nivel difícil, o -1. */
export interface Dosmil { f: Ficha2048[]; puntos: number; sig: number; lleva: boolean; n: number; piedra: number; }
const nace = (e: Dosmil, rnd: () => number): Dosmil => { const libres = Array.from({ length: e.n * e.n }, (_, i) => i).filter(i => i !== e.piedra && !e.f.some(x => x.i === i)); return libres.length ? { ...e, sig: e.sig + 1, f: [...e.f, { id: e.sig, v: rnd() < 0.9 ? 2 : 4, i: libres[azar(libres.length, rnd)], nueva: true }] } : e; };
/** Fácil, 5 × 5; normal, 4 × 4; difícil, 4 × 4 con una piedra que estorba en una orilla. */
export const nuevoDosmil = (nivel = 'normal', rnd = Math.random) => nace(nace({ f: [], puntos: 0, sig: 1, lleva: false, n: nivel === 'facil' ? 5 : 4, piedra: nivel === 'dificil' ? [1, 2, 4, 7, 8, 11, 13, 14][azar(8, rnd)] : -1 }, rnd), rnd);
/** Las filas por las que se desliza hacia un lado, empezando por la orilla a la que van. La piedra las parte en dos. */
const tramos = (n: number, piedra: number, dir: number) => Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, j) => (dir === 0 ? j * n + k : dir === 2 ? (n - 1 - j) * n + k : dir === 3 ? k * n + j : k * n + n - 1 - j))).flatMap(l => { const p = l.indexOf(piedra); return p < 0 ? [l] : [l.slice(0, p), l.slice(p + 1)]; });
/** dir: 0 arriba, 1 derecha, 2 abajo, 3 izquierda. Devuelve null si nada se mueve. */
export function desliza(e: Dosmil, dir: number, rnd = Math.random, pone = true): Dosmil | null {
  const f: Ficha2048[] = []; let gana = 0, movio = false, sig = e.sig;
  for (const tramo of tramos(e.n, e.piedra, dir)) {
    const fila = tramo.map(c => e.f.find(x => x.i === c)).filter(x => !!x);
    for (let a = 0, n = 0; a < fila.length; a++, n++) {
      const x = fila[a], y = fila[a + 1], i = tramo[n];
      if (y && x.v === y.v) { f.push({ id: sig++, v: x.v * 2, i, de: [x.i, y.i] }); gana += x.v * 2; movio = true; a++; } else { if (x.i !== i) movio = true; f.push({ id: x.id, v: x.v, i, de: [x.i] }); }
    }
  }
  if (!movio) return null;
  const s = { ...e, f, sig, puntos: e.puntos + gana, lleva: e.lleva || f.some(x => x.v >= 2048) };
  return pone ? nace(s, rnd) : s;
}
export const atorado = (e: Dosmil) => [0, 1, 2, 3].every(d => !desliza(e, d, Math.random, false));
/** Para la pista: prueba cada lado y sigue al azar muchas veces; gana el que acaba con más puntos. */
export function pistaDosmil(e: Dosmil, rnd = Math.random, veces = 60): number {
  const T = e.n * e.n, t0 = Array<number>(T).fill(0), lados = [0, 1, 2, 3].map(d => tramos(e.n, e.piedra, d)); for (const f of e.f) t0[f.i] = f.v;
  const mueve = (t: number[], dir: number): number => {
    let gana = -1;
    for (const tramo of lados[dir]) {
      let n = 0, ult = -1;
      for (const i of tramo) {
        const v = t[i];
        if (!v) continue;
        t[i] = 0;
        if (ult >= 0 && t[ult] === v) { t[ult] = v * 2; gana = Math.max(gana, 0) + v * 2; ult = -1; } else { const d = tramo[n++]; t[d] = v; if (d !== i) gana = Math.max(gana, 0); ult = d; }
      }
    }
    return gana;
  };
  const pon = (t: number[]) => { let n = 0; for (let i = 0; i < T; i++) if (!t[i] && i !== e.piedra) n++; let r = azar(n, rnd); for (let i = 0; i < T; i++) if (!t[i] && i !== e.piedra && !r--) { t[i] = rnd() < 0.9 ? 2 : 4; return; } };
  let mejor = 0, top = -1;
  for (let d = 0; d < 4; d++) {
    const u = [...t0], g = mueve(u, d);
    if (g < 0) continue;
    let s = 0;
    for (let k = 0; k < veces; k++) { const t = [...u]; s += g; pon(t); for (let m = 0; m < 70; m++) { let v = -1; for (let q = azar(4, rnd), z = 0; z < 4 && v < 0; z++, q = (q + 1) % 4) v = mueve(t, q); if (v < 0) break; s += v; pon(t); } }
    if (s > top) { top = s; mejor = d; }
  }
  return mejor;
}

// ---- El quince: 0 es el hueco.
export interface Quince { n: number; t: number[]; movs: number; }
export function nuevoQuince(n: number, rnd = Math.random): Quince {
  let t = [...Array.from({ length: n * n - 1 }, (_, i) => i + 1), 0], h = n * n - 1, antes = -1;
  // Se revuelve moviendo fichas de verdad: así siempre tiene solución.
  for (let k = 0; k < n * n * 40; k++) { const v = alLado(n, h).filter(x => x !== antes), x = v[azar(v.length, rnd)]; [t[h], t[x]] = [t[x], t[h]]; antes = h; h = x; }
  return t.every((x, i) => x === (i + 1) % (n * n)) ? nuevoQuince(n, rnd) : { n, t, movs: 0 };
}
const alLado = (n: number, i: number) => [...(i >= n ? [i - n] : []), ...(i < n * n - n ? [i + n] : []), ...(i % n ? [i - 1] : []), ...(i % n < n - 1 ? [i + 1] : [])];
/** Mueve hacia el hueco la ficha tocada y todas las que estén en medio. */
export function empuja(e: Quince, i: number): Quince | null {
  const h = e.t.indexOf(0), { n } = e, fila = Math.floor(h / n) === Math.floor(i / n), col = h % n === i % n;
  if (i === h || (!fila && !col)) return null;
  const d = (fila ? 1 : n) * Math.sign(i - h), t = [...e.t]; let movs = e.movs;
  for (let k = h; k !== i; k += d) { t[k] = t[k + d]; movs++; } t[i] = 0;
  return { ...e, t, movs };
}
export const listoQuince = (e: Quince) => e.t.every((x, i) => x === (i + 1) % (e.n * e.n));

// ---- Torres de Hanói
export interface Hanoi { p: number[][]; movs: number; }
export const nuevoHanoi = (n: number): Hanoi => ({ p: [Array.from({ length: n }, (_, i) => n - i), [], []], movs: 0 });
export function pasaDisco(e: Hanoi, a: number, b: number): Hanoi | null { const d = e.p[a].at(-1), x = e.p[b].at(-1); return d === undefined || a === b || (x !== undefined && x < d) ? null : { p: e.p.map((l, i) => (i === a ? l.slice(0, -1) : i === b ? [...l, d] : l)), movs: e.movs + 1 }; }
export const listoHanoi = (e: Hanoi) => !e.p[0].length && !e.p[1].length;
/** El siguiente paso del camino más corto hacia la última torre. */
export function pistaHanoi(e: Hanoi): [number, number] { const n = e.p.flat().length, donde = (d: number) => e.p.findIndex(l => l.includes(d)); let meta = 2, sale: [number, number] = [0, 2]; for (let d = n; d > 0; d--) { const k = donde(d); if (k !== meta) { sale = [k, meta]; meta = 3 - k - meta; } } return sale; }

// ---- Brinca y quita: cruz de 33 hoyos; se come brincando hasta dejar una sola.
export const CRUZ = Array.from({ length: 49 }, (_, i) => i).filter(i => { const f = Math.floor(i / 7), c = i % 7; return (f > 1 && f < 5) || (c > 1 && c < 5); });
export interface Senku { t: boolean[]; }
/** En difícil, el tablero lleno. En los otros se parte de una sola en el centro y se brinca al revés: así siempre hay cómo volver a dejar una. */
export function nuevoSenku(nivel = 'dificil', rnd = Math.random): Senku {
  if (nivel === 'dificil') return { t: Array.from({ length: 49 }, (_, i) => CRUZ.includes(i) && i !== 24) };
  for (const n = nivel === 'facil' ? 8 : 16; ;) {
    const t = Array.from({ length: 49 }, (_, i) => i === 24);
    for (let k = 1; k < n; k++) {
      const l = CRUZ.filter(i => t[i]).flatMap(a => [-7, 7, -1, 1].flatMap(d => { const m = a + d, de = a + d * 2; return CRUZ.includes(m) && CRUZ.includes(de) && (Math.abs(d) > 1 || Math.floor(de / 7) === Math.floor(a / 7)) && !t[m] && !t[de] ? [[a, m, de]] : []; }));
      if (!l.length) break;
      const [a, m, de] = l[azar(l.length, rnd)]; t[a] = false; t[m] = t[de] = true;
    }
    if (t.filter(Boolean).length === n) return { t };
  }
}
export const saltos = (e: Senku, de?: number): { de: number; a: number; quita: number }[] => (de === undefined ? CRUZ : [de]).filter(i => e.t[i]).flatMap(i => [-7, 7, -1, 1].flatMap(d => { const m = i + d, a = i + d * 2; return CRUZ.includes(a) && CRUZ.includes(m) && (Math.abs(d) > 1 || Math.floor(a / 7) === Math.floor(i / 7)) && e.t[m] && !e.t[a] ? [{ de: i, a, quita: m }] : []; }));
export const brinca = (e: Senku, s: { de: number; a: number; quita: number }): Senku => ({ t: e.t.map((x, i) => (i === s.a ? true : i === s.de || i === s.quita ? false : x)) });
export const quedanSenku = (e: Senku) => e.t.filter(Boolean).length;
export type Salto = { de: number; a: number; quita: number };
/** Busca cómo seguir hasta dejar una: todos los pasos. null si desde aquí ya no se puede, o si tarda demasiado. */
export function salidaSenku(e: Senku, ms = 1200): Salto[] | null {
  const malo = new Set<string>(), hasta = performance.now() + ms; let n = 0;
  const clave = (t: boolean[]) => { let a = 0, b = 0; CRUZ.forEach((i, k) => { if (t[i]) { if (k < 17) a |= 1 << k; else b |= 1 << (k - 17); } }); return `${a},${b}`; };
  const ve = (x: Senku, q: number): Salto[] | null => {
    if (q === 1) return [];
    if ((++n & 255) === 0 && performance.now() > hasta) return null;
    const k = clave(x.t); if (malo.has(k)) return null;
    // Primero las que van hacia el centro: así no quedan fichas solas en las puntas.
    for (const s of saltos(x).sort((a, b) => lejos(a.a) - lejos(a.de) - (lejos(b.a) - lejos(b.de)))) { const r = ve(brinca(x, s), q - 1); if (r) return [s, ...r]; }
    malo.add(k); return null;
  };
  return ve(e, quedanSenku(e));
}
const lejos = (i: number) => Math.abs(Math.floor(i / 7) - 3) + Math.abs((i % 7) - 3);
