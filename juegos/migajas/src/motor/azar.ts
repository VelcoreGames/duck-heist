// El azar del juego: con la misma semilla sale siempre lo mismo. Nada del motor usa Math.random.
export class Azar {
  s: number;
  constructor(s: number) { this.s = s >>> 0; }
  /** De 0 a 1. */
  n() { let t = this.s = (this.s + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  entre(a: number, b: number) { return a + this.n() * (b - a); }
  entero(a: number, b: number) { return Math.floor(this.entre(a, b + 1)); }
  de<T>(l: readonly T[]): T { return l[Math.floor(this.n() * l.length)]; }
  si(p: number) { return this.n() < p; }
}
/** Un número fijo para cada lugar. */
export const fijo = (x: number, y: number, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 974634777) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const suave = (t: number) => t * t * (3 - 2 * t);
/** Ruido suave de 0 a 1, con varias capas. */
export function ruido(x: number, y: number, s: number, capas = 4) {
  let v = 0, a = .5, t = 0;
  for (let k = 0; k < capas; k++) {
    const X = Math.floor(x), Y = Math.floor(y), u = suave(x - X), w = suave(y - Y), q = s + k * 101, p = (i: number, j: number) => fijo(X + i, Y + j, q);
    v += a * ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - w) + (p(0, 1) * (1 - u) + p(1, 1) * u) * w); t += a; a *= .5; x *= 2.03; y *= 2.03;
  }
  return v / t;
}
/** Lo que alguien escribe como semilla: un número queda tal cual y una frase se vuelve uno, sin que importen las mayúsculas. Vacío da 0. */
export const semillaEscrita = (q: string) => { const t = q.trim(); return !t ? 0 : /^\d{1,10}$/.test(t) && +t > 0 && +t <= 0x7fffffff ? +t : (semillaDe(t.toLowerCase()) >>> 1) || 1; };
export const semillaDe = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; };
