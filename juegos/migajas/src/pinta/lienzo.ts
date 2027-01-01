// El pincel: dibuja pixel por pixel en un arreglo, sin navegador. Con esto se hacen todas las figuras del juego.
import { Azar } from '../motor/azar.ts';

/** Color guardado como los lee ImageData: 0xAABBGGRR. */
export type Color = number;
export const hex = (s: string, a = 255): Color => ((a << 24) | (parseInt(s.slice(5, 7), 16) << 16) | (parseInt(s.slice(3, 5), 16) << 8) | parseInt(s.slice(1, 3), 16)) >>> 0;
export const mezcla = (a: Color, b: Color, t: number): Color => { const m = (k: number) => Math.round(((a >>> k) & 255) + (((b >>> k) & 255) - ((a >>> k) & 255)) * t); return ((m(24) << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0; };
export const css = (c: Color) => `rgb(${c & 255} ${(c >>> 8) & 255} ${(c >>> 16) & 255} / ${((c >>> 24) / 255).toFixed(3)})`;
/** Tonos de un material, del más oscuro al más claro. */
export type Rampa = readonly Color[];
const r = (...c: string[]): Rampa => c.map(x => hex(x));
/** El contorno: café vino casi negro. */
export const TINTA = hex('#26110f');
// Paleta de tierra, olivo y óxido: colores apagados, con las sombras cálidas.
export const R = {
  hoja: r('#1d2a17', '#2f4520', '#476328', '#658237', '#8ea44e'), selva: r('#15231e', '#233a2f', '#355340', '#4f6f53', '#7c9470'), seca: r('#33230f', '#553f1a', '#7b5e23', '#a28132', '#c8a94f'), ceniza: r('#22252b', '#343a3f', '#4c5551', '#6a7467', '#92987f'),
  madera: r('#2e1812', '#4d2a1c', '#70432a', '#96623c', '#be8b57'), tabla: r('#3f2417', '#643d24', '#8c5c34', '#b07f4b', '#d2a970'), corteza: r('#2c1a14', '#493022', '#6b4a33', '#8f6a49', '#b59066'), palma: r('#3a281a', '#5c4128', '#7e5d39', '#a17f50', '#c6a673'), teja: r('#3f1712', '#65281d', '#8a3d2b', '#aa5a3e', '#c98360'),
  piedra: r('#2c2a2e', '#494747', '#6d6a66', '#959189', '#c2bdb1'), pena: r('#2e2a2c', '#4a4443', '#6a635d', '#8e867b', '#b7ae9e'), penac: r('#3a231d', '#5c3b2e', '#805841', '#a57b5b', '#cba682'), penah: r('#22272e', '#384149', '#525e65', '#748186', '#a3adaa'),
  arena: r('#8a6440', '#ad8655', '#c9a46c', '#dcbd87', '#ecd6a8'), pan: r('#562815', '#82431d', '#b06a2b', '#d2994c', '#ecc98a'), tela: r('#6b605b', '#9f9286', '#cabca9', '#eae0cc', '#faf5e8'), rojo: r('#421317', '#6b2221', '#96392f', '#bc5f49', '#dc9472'), azul: r('#1a2734', '#2a4054', '#426178', '#6c8d9f', '#a5bec3'),
  cobre: r('#4a2117', '#763a22', '#a85f36', '#cf8e5c', '#edc096'), hierro: r('#242a32', '#3e4851', '#65727b', '#98a5a9', '#d3dbd7'), fuego: r('#8a2416', '#c74a1b', '#ee8a2a', '#f9c04a', '#fdeeb4'), oro: r('#5c3a14', '#8c5f1f', '#bd8b32', '#ddb658', '#f2e0a2'), hueso: r('#6f5a45', '#a08a6b', '#cbb694', '#e6d7b8', '#f8f1df'),
  trigo: r('#5e4218', '#8d6825', '#b99034', '#d9b757', '#efdc96'), baya: r('#35142a', '#5c1f3a', '#8b3149', '#b85a66', '#dd979a'), platano: r('#66501a', '#957a28', '#c4a53a', '#e2ca62', '#f5eaa8'), pez: r('#213945', '#36596a', '#57808c', '#8fb0b2', '#d0ded6'), jabali: r('#231816', '#3b2a24', '#574035', '#785c49', '#a08369'), chango: r('#2b1a15', '#472c20', '#684330', '#8d6244', '#b58c64'), cuero: r('#36201a', '#573524', '#7d5234', '#a4764c', '#c9a274'), barro: r('#452419', '#6f4029', '#9a623d', '#bf8c5d', '#deb98c'),
  morado: r('#221c2e', '#3a304a', '#574a68', '#7d7190', '#ada3ba'), verdeagua: r('#16322f', '#27504a', '#42756b', '#729f90', '#aec8b5'), noche: r('#15161f', '#252836', '#3b4052', '#5b6274', '#8a91a0'),
} as const;
const LX = -.48, LY = -.66, LZ = .58;
/** Ruido de manchas chicas, de unos tres puntos: da bordes irregulares que no parecen trama. */
function grumo(x: number, y: number, s: number) { const u = x / 2.7 + s * 7.31, v = y / 2.3 + s * 3.17, X = Math.floor(u), Y = Math.floor(v), a = u - X, b = v - Y, h = (p: number, q: number) => { const n = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return n - Math.floor(n); }; return (h(X, Y) * (1 - a) + h(X + 1, Y) * a) * (1 - b) + (h(X, Y + 1) * (1 - a) + h(X + 1, Y + 1) * a) * b; }

export class Lienzo {
  w: number; h: number; d: Uint32Array; /** Punto que va en el piso, al centro de la casilla. */ ax: number; ay: number;
  constructor(w: number, h: number, ax = w / 2, ay = h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); this.ax = ax; this.ay = ay; }
  lee(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  p(x: number, y: number, c: Color) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  /** Varios puntos sueltos del mismo color. */
  ps(c: Color, ...q: number[]) { for (let i = 0; i < q.length; i += 2) this.p(q[i], q[i + 1], c); return this; }
  caja(x: number, y: number, w: number, h: number, c: Color) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.p(x + a, y + b, c); return this; }
  /** Caja con esquinas mordidas y luz arriba a la izquierda, sombra abajo a la derecha. */
  tabla(x: number, y: number, w: number, h: number, R: Rampa, t = 2, muerde = 1) {
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (muerde && (a < muerde || a >= w - muerde) && (b < muerde || b >= h - muerde)) continue; this.p(x + a, y + b, R[Math.max(0, Math.min(R.length - 1, t + (b === 0 || a === 0 && b < h - 1 ? 1 : 0) - (b === h - 1 || a === w - 1 && b > 0 ? 1 : 0)))]); } return this;
  }
  linea(x0: number, y0: number, x1: number, y1: number, c: Color, g = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (g === 1) this.p(x, y, c); else for (let b = 0; b < g; b++) for (let a = 0; a < g; a++) this.p(Math.round(x - (g - 1) / 2) + a, Math.round(y - (g - 1) / 2) + b, c); } return this; }
  /** Bola con volumen: la luz llega de arriba a la izquierda y los tonos van en manchas limpias, sin puntos sueltos. `trama`: qué tan irregular es el borde entre tonos. `gira` la inclina. `picos`: orilla de hojas. `rebote`: luz que regresa del piso. */
  bola(cx: number, cy: number, rx: number, ry: number, R: Rampa, o: { trama?: number; sube?: number; gira?: number; desde?: number; hasta?: number; picos?: number; rebote?: number } = {}) {
    const { trama = .2, sube = 0, gira = 0, desde = -1e4, hasta = 1e4, picos = 0, rebote = R.length > 4 ? .5 : 0 } = o, co = Math.cos(gira), se = Math.sin(gira), m = Math.ceil(Math.max(rx, ry) * (picos ? 1.12 : 1)) + 1, x0 = Math.max(0, Math.floor(cx - m)), x1 = Math.min(this.w - 1, Math.ceil(cx + m)), y0 = Math.max(0, Math.floor(cy - m), desde), y1 = Math.min(this.h - 1, Math.ceil(cy + m), hasta), W = x1 - x0 + 1, H = y1 - y0 + 1; if (W < 1 || H < 1) return this;
    const t = new Int8Array(W * H).fill(-1), G = R.length - 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = x + .5 - cx, b = y + .5 - cy, u = (a * co + b * se) / rx, v = (-a * se + b * co) / ry; let q = u * u + v * v; if (picos) { const g = Math.atan2(v, u), k = 1 + .11 * (Math.abs(Math.sin(g * picos / 2 + cx)) - .45); q /= k * k; } if (q > 1) continue;
      const nx = a / rx, ny = b / ry, l = nx * LX + ny * LY + Math.sqrt(1 - q) * LZ; let k = (l + .62) / 1.62 * R.length + sube + (trama ? (grumo(x, y, rx * 3 + cy) - .5) * trama * 3 : 0); if (rebote && q > .72 && nx * .6 + ny * .8 > .72) k += rebote;
      t[(y - y0) * W + x - x0] = Math.max(0, Math.min(G, Math.floor(k)));
    }
    // Un punto solo, rodeado de otro tono, es mugre: toma el de sus vecinos.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, c = t[i]; if (c < 0) continue; const v = [x ? t[i - 1] : -1, x < W - 1 ? t[i + 1] : -1, y ? t[i - W] : -1, y < H - 1 ? t[i + W] : -1].filter(q => q >= 0); if (v.length > 2 && !v.includes(c)) t[i] = v.sort((p, q) => p - q)[v.length >> 1]; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y * W + x] >= 0) this.d[(y + y0) * this.w + x + x0] = R[t[y * W + x]]; return this;
  }
  /** Relleno de un polígono, con un tono parejo. */
  poli(c: Color | ((x: number, y: number) => Color), ...q: number[]) {
    const n = q.length / 2; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, q[i * 2 + 1]); y1 = Math.max(y1, q[i * 2 + 1]); }
    for (let y = Math.floor(y0); y <= y1; y++) { const s: number[] = [], v = y + .5; for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2, ya = q[a + 1], yb = q[b + 1]; if (ya <= v !== yb <= v) s.push(q[a] + (v - ya) / (yb - ya) * (q[b] - q[a])); } s.sort((a, b) => a - b); for (let i = 0; i + 1 < s.length; i += 2) for (let x = Math.ceil(s[i] - .5); x < s[i + 1] - .5 + 1e-6; x++) this.p(x, y, typeof c === 'number' ? c : c(x, y)); } return this;
  }
  /** Dibujo a mano: cada letra es un color y el punto no pinta. */
  letras(x: number, y: number, filas: string[], pal: Record<string, Color>, espejo = false) { filas.forEach((f, b) => { for (let a = 0; a < f.length; a++) { const c = pal[f[a]]; if (c !== undefined) this.p(x + (espejo ? f.length - 1 - a : a), y + b, c); } }); return this; }
  pega(o: Lienzo, x: number, y: number, espejo = false) { for (let b = 0; b < o.h; b++) for (let a = 0; a < o.w; a++) { const c = o.d[b * o.w + a]; if (c >>> 24) this.p(x + (espejo ? o.w - 1 - a : a), y + b, c >>> 24 === 255 ? c : this.sobre(x + a, y + b, c)); } return this; }
  private sobre(x: number, y: number, c: Color) { const f = this.lee(x, y); return f >>> 24 ? (mezcla(f, c | 0xff000000, (c >>> 24) / 255) | 0xff000000) >>> 0 : c; }
  /** Orilla alrededor de todo. Del lado de la luz toma el color de lo que rodea; del lado de la sombra se queda oscura. */
  orilla(c: Color = TINTA, tinte = .2) {
    const o = this.d.slice(), { w, h } = this, de = (x: number, y: number) => { if (x < 0 || y < 0 || x >= w || y >= h) return 0; const v = o[y * w + x]; return v >>> 24 === 255 ? v : 0; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (o[y * w + x] >>> 24) continue; const ab = de(x, y + 1), der = de(x + 1, y), arr = de(x, y - 1), izq = de(x - 1, y), v = ab || der || arr || izq; if (v) this.d[y * w + x] = mezcla(c, v, arr || izq && !ab ? tinte * .55 : ab ? tinte * 1.9 : tinte * 1.35); } return this;
  }
  /** Sombra plana en el piso. Se pone antes que la figura. */
  sombra(cx: number, cy: number, rx: number, ry: number, a = 104) { const c = hex('#1c1508', a); for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1 && !this.lee(x, y)) this.p(x, y, c); } return this; }
  espejo() { const o = new Lienzo(this.w, this.h, this.w - this.ax, this.ay); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) o.d[y * this.w + x] = this.d[y * this.w + this.w - 1 - x]; return o; }
  tinte(c: Color, t: number) { const o = new Lienzo(this.w, this.h, this.ax, this.ay); for (let i = 0; i < this.d.length; i++) { const v = this.d[i]; o.d[i] = v >>> 24 ? ((mezcla(v, c, t) & 0xffffff) | (v & 0xff000000)) >>> 0 : 0; } return o; }
}
/** Pone la figura sobre su sombra, para que la orilla no rodee también la sombra. */
export function conSombra(f: Lienzo, rx: number, ry: number, dx = 0, dy = -2, a = 104) { const o = new Lienzo(f.w, f.h, f.ax, f.ay); o.sombra(f.ax + dx, f.ay + dy, rx, ry, a); o.pega(f, 0, 0); return o; }
export const azar = (s: number) => new Azar(s * 7919 + 13);
