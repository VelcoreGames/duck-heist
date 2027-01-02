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
// Un mapa es el mismo en todos los aparatos. Math.sin, cos, atan2 y hypot traen otro último decimal en cada navegador, y con eso basta para que una isla salga en otro lado: lo que sale de la semilla usa estas, hechas de sumas, productos y raíces.
const vuelta = (x: number, d: number) => {
  const k = Math.round(x / 1.5707963267948966), r = x - k * 1.5707963267341256 - k * 6.077100506506192e-11, z = r * r, q = ((k + d) % 4 + 4) % 4;
  const v = q % 2 ? 1 - z * (.5 - z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 - z * 1.13596475577881948265e-11)))))) : r + r * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); return q > 1 ? -v : v;
};
export const seno = (x: number) => vuelta(x, 0), coseno = (x: number) => vuelta(x, 1), largo = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** Ordena siempre con las mismas comparaciones y en el mismo orden: hace falta cuando comparar gasta azar, porque cada navegador ordena a su manera. */
export function acomoda<T>(l: T[], f: (a: T, b: T) => number): T[] {
  let n = Math.min(l.length, 2); if (n === 2) { const baja = f(l[1], l[0]) < 0; while (n < l.length && f(l[n], l[n - 1]) < 0 === baja) n++; if (baja) l.unshift(...l.splice(0, n).reverse()); }
  for (; n < l.length; n++) { const v = l[n]; let a = 0, b = n; while (a < b) { const m = a + b >> 1; if (f(v, l[m]) < 0) b = m; else a = m + 1; } l.splice(n, 1); l.splice(a, 0, v); } return l;
}
/** Lo que alguien escribe como semilla: un número queda tal cual y una frase se vuelve uno, sin que importen las mayúsculas. Vacío da 0. */
export const semillaEscrita = (q: string) => { const t = q.trim(); return !t ? 0 : /^\d{1,10}$/.test(t) && +t > 0 && +t <= 0x7fffffff ? +t : (semillaDe(t.toLowerCase()) >>> 1) || 1; };
export const semillaDe = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; };
