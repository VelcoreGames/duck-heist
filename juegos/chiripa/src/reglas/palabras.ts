// Sopa de letras, Palabra secreta y Adivina la palabra.
import { azar, revuelve } from '../tipos.ts';
import { TEMAS } from '../datos/temas.ts';

const ABC = 'AAAABCDEEEEFGHIIIJLLMMNNÑOOOOPQRRRSSSTTUUVZ';
export const ALFABETO = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
export interface Sopa { n: number; tema: string; letras: string; palabras: string[]; donde: number[][]; halladas: number[]; }
const TAM: Record<string, [number, number, number]> = { facil: [8, 6, 2], normal: [10, 9, 4], dificil: [12, 12, 8] }, DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
export function nuevaSopa(nivel: string, rnd = Math.random): Sopa {
  const [n, cuantas, dirs] = TAM[nivel] ?? TAM.normal, tema = TEMAS[azar(TEMAS.length, rnd)];
  for (;;) {
    const l = revuelve(tema.l.filter(p => p.length <= n && p.length > 3), rnd).slice(0, cuantas).sort((a, b) => b.length - a.length), t = Array<string>(n * n).fill(''), donde: number[][] = [];
    for (const p of l) for (let k = 0; k < 300; k++) {
      const [a, b] = DIRS[azar(dirs, rnd)], f = azar(n, rnd), c = azar(n, rnd), ff = f + a * (p.length - 1), cc = c + b * (p.length - 1);
      if (ff < 0 || ff >= n || cc < 0 || cc >= n) continue;
      const v = [...p].map((_, i) => (f + a * i) * n + c + b * i);
      if (v.some((x, i) => t[x] && t[x] !== p[i])) continue;
      v.forEach((x, i) => { t[x] = p[i]; }); donde.push(v); break;
    }
    if (donde.length < l.length) continue;
    return { n, tema: tema.t, palabras: l, donde, halladas: [], letras: t.map(x => x || ABC[azar(ABC.length, rnd)]).join('') };
  }
}
/** Las casillas entre dos puntas, si están en línea recta. */
export function recta(n: number, a: number, b: number): number[] { const f = Math.floor(a / n), c = a % n, y = Math.floor(b / n) - f, x = (b % n) - c, k = Math.max(Math.abs(x), Math.abs(y)); return y && x && Math.abs(x) !== Math.abs(y) ? [] : Array.from({ length: k + 1 }, (_, i) => (f + Math.sign(y) * i) * n + c + Math.sign(x) * i); }
/** ¿Qué palabra es ese trazo? Vale al derecho y al revés. */
export function halla(e: Sopa, l: number[]): number { const t = l.map(i => e.letras[i]).join(''), r = [...t].reverse().join(''); return e.palabras.findIndex((p, i) => !e.halladas.includes(i) && (p === t || p === r)); }

// ---- Palabra secreta: 2 está en su lugar, 1 está en otro, 0 no está.
/** Fácil: siete intentos y una letra de regalo. Difícil: cinco, y hay que usar las pistas que ya salieron. */
export const INTENTOS: Record<string, number> = { facil: 7, normal: 6, dificil: 5 };
export interface Secreta { nivel: string; s: string; van: string[]; dia: number | null; /** La letra que se regala: su lugar. */ regalo?: number; }
export function compara(s: string, v: string): number[] {
  const r: number[] = [...v].map((x, i) => (x === s[i] ? 2 : 0)), sobran = [...s].filter((_, i) => r[i] !== 2);
  [...v].forEach((x, i) => { if (r[i] === 2) return; const k = sobran.indexOf(x); if (k >= 0) { sobran.splice(k, 1); r[i] = 1; } });
  return r;
}
/** En difícil: qué pista se le olvidó usar a esa palabra, o null si las usa todas. */
export function olvida(e: Secreta, v: string): string | null {
  for (const x of e.van) {
    const r = compara(e.s, x);
    for (let i = 0; i < 5; i++) if (r[i] === 2 && v[i] !== x[i]) return `La ${x[i].toUpperCase()} va en el lugar ${i + 1}.`;
    for (const l of new Set(x)) { const n = [...x].filter((y, i) => y === l && r[i] > 0).length; if ([...v].filter(y => y === l).length < n) return n > 1 ? `Lleva ${n} veces la ${l.toUpperCase()}.` : `Tiene que llevar la ${l.toUpperCase()}.`; }
  }
  return null;
}
/** Lo mejor que se sabe de cada letra, para pintar el teclado. */
export const teclas = (e: Secreta) => { const m = new Map<string, number>(); for (const v of e.van) compara(e.s, v).forEach((x, i) => m.set(v[i], Math.max(m.get(v[i]) ?? 0, x))); return m; };
/** La misma palabra para todos en un día. El orden está revuelto siempre igual. */
export const delDia = (l: string[], dia: number, rnd: () => number) => revuelve(l, rnd)[dia % l.length];

// ---- Adivina la palabra: seis globos, uno truena por cada letra que no está.
export const GLOBOS = 6;
export interface Adivina { p: string; tema: string; letras: string; pista?: boolean; }
export const nuevaAdivina = (nivel: string, rnd = Math.random): Adivina => { const t = TEMAS[azar(TEMAS.length, rnd)], l = t.l.filter(p => (nivel === 'facil' ? p.length > 6 : nivel === 'dificil' ? p.length < 7 : true)); return { p: l[azar(l.length, rnd)], tema: t.t, letras: '' }; };
export const tronados = (e: Adivina) => [...e.letras].filter(x => !e.p.includes(x)).length;
export const completa = (e: Adivina) => [...e.p].every(x => e.letras.includes(x));
