// Bloques (8 × 8), tubos de colores, mahjong solitario y el dibujo escondido.
import { azar, revuelve } from '../tipos.ts';

// ---- Bloques: se acomodan figuras en un cuadro de 8 × 8; los renglones y columnas llenos se borran.
export type Forma = [number, number][];
const F = (...l: string[]): Forma => l.flatMap((r, f) => [...r].flatMap((x, c) => (x === '#' ? [[f, c] as [number, number]] : [])));
export const FORMAS: Forma[] = [F('#'), F('##'), F('#', '#'), F('###'), F('#', '#', '#'), F('####'), F('#', '#', '#', '#'), F('#####'), F('#', '#', '#', '#', '#'), F('##', '##'), F('###', '###', '###'), F('###', '###'), F('##', '##', '##'),
  F('##', '#.'), F('##', '.#'), F('#.', '##'), F('.#', '##'), F('###', '#..', '#..'), F('###', '..#', '..#'), F('#..', '#..', '###'), F('..#', '..#', '###'), F('###', '#..'), F('###', '..#'), F('#..', '###'), F('..#', '###'), F('##', '#.', '#.'), F('##', '.#', '.#'), F('#.', '#.', '##'), F('.#', '.#', '##'),
  F('###', '.#.'), F('.#.', '###'), F('#.', '##', '#.'), F('.#', '##', '.#'), F('##.', '.##'), F('.##', '##.'), F('#.', '##', '.#'), F('.#', '##', '#.')];
const PESOS: Record<string, number[]> = {
  facil: FORMAS.map(f => (f.length <= 2 ? 6 : f.length === 3 ? 5 : f.length === 4 ? 2 : f.length === 9 ? 0 : 1)),
  normal: FORMAS.map(f => (f.length === 1 ? 2 : f.length === 9 ? 2 : f.length === 5 ? 2 : 4)),
  dificil: FORMAS.map(f => (f.length === 1 ? 0 : f.length === 2 ? 1 : f.length === 3 ? 2 : f.length === 4 ? 4 : 6)),
};
/** `t`: color de cada cuadro (0 vacío). `p`: las tres que tocan; null si ya se puso. */
/** `nivel` cambia qué tan seguido salen las figuras grandes y si se cuida que las tres quepan. */
export interface Bloques { nivel: string; t: number[]; p: ({ f: number; c: number } | null)[]; puntos: number; racha: number; }
const tres = (t: number[], nivel: string, rnd: () => number) => {
  const PESO = PESOS[nivel] ?? PESOS.normal, una = () => { let r = azar(PESO.reduce((a, b) => a + b), rnd), f = 0; while (r >= PESO[f]) r -= PESO[f++]; return { f, c: 1 + azar(6, rnd) }; };
  // Que al menos las tres quepan solas: perder por mala suerte no es divertido.
  if (nivel === 'facil') for (let k = 0; k < 40; k++) { const l = [una(), una(), una()]; if (cabenTres(t, l.map(x => x.f))) return l; }
  // En difícil nada más se cuida que quepa una.
  for (let k = 0; k < 40; k++) { const l = [una(), una(), una()], n = l.filter(x => cabeEn(t, x.f).length).length; if (n > (nivel === 'dificil' ? 0 : 2)) return l; }
  return [una(), una(), una()];
};
/** ¿Hay un orden en que quepan una tras otra? Las pone siempre en el primer lugar, y por eso a veces dice que no aunque sí. */
const cabenTres = (t: number[], l: number[]): boolean => !l.length || l.some((f, k) => { const i = cabeEn(t, f)[0]; if (i === undefined) return false; const u = [...t]; for (const c of ocupa(f, i)!) u[c] = 1; for (const c of llenas(u).flat()) u[c] = 0; return cabenTres(u, l.filter((_, q) => q !== k)); });
export const nuevosBloques = (nivel = 'normal', rnd = Math.random): Bloques => { const t = Array<number>(64).fill(0); return { nivel, t, p: tres(t, nivel, rnd), puntos: 0, racha: 0 }; };
export const ocupa = (f: number, i: number): number[] | null => { const r = Math.floor(i / 8), c = i % 8, l = FORMAS[f].map(([a, b]) => (r + a < 8 && c + b < 8 ? (r + a) * 8 + c + b : -1)); return l.includes(-1) ? null : l; };
export const cabeAqui = (t: number[], f: number, i: number) => { const l = i < 0 || i > 63 ? null : ocupa(f, i); return !!l && l.every(x => !t[x]); };
export const cabeEn = (t: number[], f: number) => Array.from({ length: 64 }, (_, i) => i).filter(i => cabeAqui(t, f, i));
export const llenas = (t: number[]) => { const l: number[][] = []; for (let k = 0; k < 8; k++) { const a = Array.from({ length: 8 }, (_, i) => k * 8 + i), b = Array.from({ length: 8 }, (_, i) => i * 8 + k); if (a.every(i => t[i])) l.push(a); if (b.every(i => t[i])) l.push(b); } return l; };
export function ponBloque(e: Bloques, cual: number, i: number, rnd = Math.random): { e: Bloques; borra: number[]; gana: number } {
  const x = e.p[cual]!, t = [...e.t]; for (const k of ocupa(x.f, i)!) t[k] = x.c;
  const l = llenas(t), borra = [...new Set(l.flat())]; for (const k of borra) t[k] = 0;
  const racha = l.length ? e.racha + 1 : 0, gana = FORMAS[x.f].length + (l.length ? l.length * l.length * 10 * Math.min(racha, 8) : 0) + (borra.length && t.every(k => !k) ? 200 : 0), quedan = e.p.map((y, k) => (k === cual ? null : y));
  return { e: { nivel: e.nivel, t, p: quedan.some(Boolean) ? quedan : tres(t, e.nivel, rnd), puntos: e.puntos + gana, racha }, borra, gana };
}
export const sinLugar = (e: Bloques) => e.p.every(x => !x || !cabeEn(e.t, x.f).length);
/** La pista: el lugar que borra más, toca más orillas y deja menos hoyos. */
export function pistaBloques(e: Bloques): { cual: number; i: number } | null {
  let mejor: { cual: number; i: number } | null = null, top = -Infinity;
  e.p.forEach((x, cual) => { if (!x) return; for (const i of cabeEn(e.t, x.f)) { const r = ponBloque({ ...e, p: [x, x, x] }, 0, i).e, l = ocupa(x.f, i)!; let v = r.puntos - e.puntos; for (const k of l) for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const f = Math.floor(k / 8) + a, c = (k % 8) + b; if (f < 0 || f > 7 || c < 0 || c > 7 || e.t[f * 8 + c]) v += 1.5; } for (let k = 0; k < 64; k++) if (!r.t[k] && [[0, 1], [1, 0], [0, -1], [-1, 0]].every(([a, b]) => { const f = Math.floor(k / 8) + a, c = (k % 8) + b; return f < 0 || f > 7 || c < 0 || c > 7 || r.t[f * 8 + c]; })) v -= 9; if (v > top) { top = v; mejor = { cual, i }; } } });
  return mejor;
}

// ---- Tubos: pasar los colores hasta que cada tubo tenga uno solo. Caben cuatro.
export interface Tubos { t: number[][]; movs: number; }
export const nuevosTubos = (colores: number, rnd = Math.random): Tubos => {
  for (;;) { const l = revuelve(Array.from({ length: colores * 4 }, (_, i) => Math.floor(i / 4)), rnd), t = [...Array.from({ length: colores }, (_, i) => l.slice(i * 4, i * 4 + 4)), [], []]; if (!t.some(x => x.length && x.every(c => c === x[0])) && salidaTubos({ t, movs: 0 }, 9000)) return { t, movs: 0 }; }
};
export const tope = (t: number[]) => { let n = 0; while (n < t.length && t[t.length - 1 - n] === t[t.length - 1]) n++; return n; };
export function vierte(e: Tubos, a: number, b: number): { e: Tubos; n: number } | null {
  const x = e.t[a], y = e.t[b];
  if (a === b || !x.length || y.length === 4 || (y.length && y.at(-1) !== x.at(-1))) return null;
  const n = Math.min(tope(x), 4 - y.length);
  return { e: { t: e.t.map((l, i) => (i === a ? l.slice(0, -n) : i === b ? [...l, ...Array<number>(n).fill(x.at(-1)!)] : l)), movs: e.movs + 1 }, n };
}
export const listosTubos = (e: Tubos) => e.t.every(l => !l.length || (l.length === 4 && tope(l) === 4));
/** Busca cómo acabar. Devuelve los pasos, o null si ya no hay forma (o si son demasiados por revisar). */
export function salidaTubos(e: Tubos, nodos = 30000): [number, number][] | null {
  const visto = new Set<string>(), pila: { t: number[][]; l: [number, number][] }[] = [{ t: e.t, l: [] }];
  for (let n = 0; pila.length && n < nodos; n++) {
    const { t, l } = pila.pop()!;
    if (listosTubos({ t, movs: 0 })) return l;
    const ops: { t: number[][]; l: [number, number][]; v: number }[] = []; let vacio = false;
    for (let a = 0; a < t.length; a++) { const k = tope(t[a]); if (!k || k === 4) continue; vacio = false; for (let b = 0; b < t.length; b++) { if (!t[b].length) { if (vacio || k === t[a].length) continue; vacio = true; } const r = vierte({ t, movs: 0 }, a, b); if (!r) continue; const c = r.e.t.map(x => x.join('')).sort().join('|'); if (visto.has(c)) continue; visto.add(c); ops.push({ t: r.e.t, l: [...l, [a, b]], v: (t[b].length ? 4 : 0) + (r.n === k ? 3 : 0) + (r.n === t[a].length ? 4 : 0) + tope(r.e.t[b]) }); } }
    pila.push(...ops.sort((x, y) => x.v - y.v));
  }
  return null;
}

// ---- Mahjong solitario: se quitan de dos en dos las iguales que estén libres de un lado y sin nada encima.
export interface Loza { x: number; y: number; z: number; f: number; }
export interface Mahjong { l: (Loza | null)[]; revueltas: number; }
/** Las formas: x y y en medios cuadros, z el piso. */
const capa = (z: number, filas: [number, number, number][]) => filas.flatMap(([y, x, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i * 2, y, z })));
export const MESAS: Record<string, { x: number; y: number; z: number }[]> = {
  facil: [...capa(0, [[0, 2, 4], [2, 0, 6], [4, 0, 6], [6, 0, 6], [8, 0, 6], [10, 2, 4]]), ...capa(1, [[3, 3, 3], [5, 3, 3], [7, 3, 3]]), ...capa(2, [[5, 5, 1]])].slice(0, 42),
  normal: [...capa(0, [[0, 2, 5], [2, 0, 7], [4, 0, 7], [6, 0, 7], [8, 0, 7], [10, 0, 7], [12, 2, 5]]), ...capa(1, [[2, 3, 4], [4, 3, 4], [6, 3, 4], [8, 3, 4], [10, 3, 4]]), ...capa(2, [[5, 5, 2], [7, 5, 2]]), ...capa(3, [[6, 6, 1]])].slice(0, 70),
  dificil: [...capa(0, [[0, 0, 8], [2, 1, 7], [4, 0, 8], [6, 0, 8], [8, 0, 8], [10, 0, 8], [12, 1, 7], [14, 0, 8]]), ...capa(1, [[3, 3, 5], [5, 2, 6], [7, 2, 6], [9, 2, 6], [11, 3, 5]]), ...capa(2, [[5, 4, 4], [7, 4, 4], [9, 4, 4]]), ...capa(3, [[7, 6, 2]])],
};
const encima = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => b.z > a.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
export const libreLoza = (l: ({ x: number; y: number; z: number } | null)[], i: number) => {
  const a = l[i]; if (!a) return false; let izq = false, der = false;
  for (const b of l) { if (!b || b === a) continue; if (encima(a, b)) return false; if (b.z === a.z && Math.abs(a.y - b.y) < 2) { if (b.x === a.x - 2) izq = true; if (b.x === a.x + 2) der = true; } }
  return !izq || !der;
};
export const FIGURAS_MAH = 24;
/** Se reparte al revés: quitando parejas libres y dándoles la misma figura. Así siempre hay forma de acabar. */
function viste(sitios: { x: number; y: number; z: number }[], figuras: number[], rnd: () => number): Loza[] | null {
  const l: ({ x: number; y: number; z: number } | null)[] = [...sitios], sale: Loza[] = Array(sitios.length);
  for (const f of figuras) { const libres = l.flatMap((_, i) => (libreLoza(l, i) ? [i] : [])); if (libres.length < 2) return null; const [a, b] = revuelve(libres, rnd); for (const i of [a, b]) { sale[i] = { ...sitios[i], f }; } l[a] = l[b] = null; }
  return sale;
}
export function nuevoMahjong(nivel: string, rnd = Math.random): Mahjong {
  const m = MESAS[nivel] ?? MESAS.normal, sitios = m.slice(0, m.length - (m.length % 2)), pares = sitios.length / 2;
  for (;;) { const orden = revuelve(Array.from({ length: FIGURAS_MAH }, (_, i) => i), rnd), f = revuelve(Array.from({ length: pares }, (_, i) => orden[i % Math.min(FIGURAS_MAH, Math.ceil(pares / 2))]), rnd), l = viste(sitios, f, rnd); if (l) return { l, revueltas: 0 }; }
}
export const paresLibres = (e: Mahjong): [number, number][] => { const v = e.l.flatMap((_, i) => (libreLoza(e.l, i) ? [i] : [])); return v.flatMap((a, k) => v.slice(k + 1).filter(b => e.l[a]!.f === e.l[b]!.f).map(b => [a, b] as [number, number])); };
export const quitaPar = (e: Mahjong, a: number, b: number): Mahjong => ({ ...e, l: e.l.map((x, i) => (i === a || i === b ? null : x)) });
/** Revuelve las que quedan para que se pueda acabar. */
export function revuelveMahjong(e: Mahjong, rnd = Math.random): Mahjong {
  const quedan = e.l.flatMap((x, i) => (x ? [i] : [])), cuenta = new Map<number, number>(); for (const i of quedan) cuenta.set(e.l[i]!.f, (cuenta.get(e.l[i]!.f) ?? 0) + 1);
  const pares = [...cuenta].flatMap(([f, n]) => Array<number>(n / 2).fill(f));
  for (let k = 0; k < 400; k++) { const l = viste(quedan.map(i => e.l[i]!), revuelve(pares, rnd), rnd); if (l) { const s = [...e.l]; quedan.forEach((i, j) => { s[i] = l[j]; }); return { l: s, revueltas: e.revueltas + 1 }; } }
  return { ...e, revueltas: e.revueltas + 1 };
}

// ---- Dibujo escondido (nonograma): los números dicen cuántos cuadros seguidos van pintados.
export const grupos = (l: boolean[]) => { const r: number[] = []; let n = 0; for (const x of [...l, false]) { if (x) n++; else if (n) { r.push(n); n = 0; } } return r.length ? r : [0]; };
/** Lo que se sabe de un renglón con esas pistas: 1 pintado, 2 vacío, 0 no se sabe. null si ya no cuadra. */
export function deduceLinea(pistas: number[], l: number[]): number[] | null {
  const n = l.length, p = pistas[0] === 0 ? [] : pistas, si = Array<number>(n).fill(0); let total = 0;
  const v = Array<number>(n).fill(0), ve = (k: number, i: number) => {
    if (k === p.length) { for (let j = i; j < n; j++) { if (l[j] === 1) return; v[j] = 0; } total++; for (let j = 0; j < n; j++) si[j] += v[j]; return; }
    const falta = p.slice(k).reduce((a, b) => a + b + 1, -1);
    for (let j = i; j + falta <= n; j++) { if (j > i) { if (l[j - 1] === 1) return; v[j - 1] = 0; } let ok = true; for (let q = j; q < j + p[k]; q++) if (l[q] === 2) { ok = false; break; } if (!ok || (j + p[k] < n && l[j + p[k]] === 1)) continue; for (let q = j; q < j + p[k]; q++) v[q] = 1; if (j + p[k] < n) v[j + p[k]] = 0; ve(k + 1, j + p[k] + 1); for (let q = j; q < j + p[k]; q++) v[q] = 0; }
  };
  ve(0, 0);
  return total ? si.map((x, i) => l[i] || (x === total ? 1 : x === 0 ? 2 : 0)) : null;
}
/** ¿Sale renglón por renglón, sin adivinar? */
export function saleNono(d: boolean[][]): boolean {
  const n = d.length, m = d[0].length, F = d.map(grupos), C = Array.from({ length: m }, (_, c) => grupos(d.map(r => r[c]))), t = d.map(r => r.map(() => 0));
  for (let hizo = true; hizo;) { hizo = false; for (let f = 0; f < n; f++) { const r = deduceLinea(F[f], t[f])!; if (r.some((x, c) => x !== t[f][c])) { t[f] = r; hizo = true; } } for (let c = 0; c < m; c++) { const a = t.map(r => r[c]), r = deduceLinea(C[c], a)!; r.forEach((x, f) => { if (x !== t[f][c]) { t[f][c] = x; hizo = true; } }); } }
  return t.every(r => r.every(x => x));
}
