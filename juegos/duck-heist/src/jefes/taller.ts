// Taller de dibujo de los jefes: figuras con luz de verdad sobre una cuadrícula de píxeles. La luz llega de arriba a la izquierda y
// todos miran a la izquierda. Las medidas van en puntos de la sala; el cero está entre los pies, y lo de arriba es negativo.
export type Rampa = readonly number[];
/** Un color o sus seis tonos. */ export type Color = string;
const n = (h: string) => parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1, 7), 16), r_ = (c: number) => c >> 16 & 255, g_ = (c: number) => c >> 8 & 255, b_ = (c: number) => c & 255;
const mezN = (a: number, b: number, t: number) => Math.round(r_(a) + (r_(b) - r_(a)) * t) << 16 | Math.round(g_(a) + (g_(b) - g_(a)) * t) << 8 | Math.round(b_(a) + (b_(b) - b_(a)) * t);
export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
export const mezcla = (a: Color, b: Color, t: number): Color => hex(mezN(n(a), n(b), t));
const rampas = new Map<string, Rampa>();
/** Seis tonos: de sombra fría a brillo cálido. */
export function R(base: Color, frio = '#150b2e', calor = '#fff4cf'): Rampa {
  const k = base + frio + calor; let r = rampas.get(k); if (!r) { const b = n(base), f = n(frio), c = n(calor); rampas.set(k, r = [mezN(b, f, .74), mezN(b, f, .52), mezN(b, f, .27), b, mezN(b, c, .34), mezN(b, c, .74)]); } return r;
}
const LX = -.52, LY = -.68, LZ = .52;
export type Material = 'tela' | 'brillo' | 'metal' | 'mate';
const TONO: Record<Material, (d: number) => number> = {
  tela: d => d > .86 ? 4 : d > .42 ? 3 : d > .02 ? 2 : d > -.42 ? 1 : 0,
  brillo: d => d > .955 ? 5 : d > .8 ? 4 : d > .36 ? 3 : d > -.02 ? 2 : d > -.45 ? 1 : 0,
  metal: d => d > .95 ? 5 : d > .78 ? 4 : d > .58 ? 3 : d > .3 ? 2 : d > -.05 ? 1 : d > -.5 ? 0 : 2,
  mate: d => d > .5 ? 3 : d > -.1 ? 2 : 1,
};
export interface Op { m?: Material; rot?: number; luz?: number; sube?: number; bisel?: number; curva?: number; /** Solo donde diga que sí. */ si?: (x: number, y: number) => boolean; /** Solo encima de lo ya dibujado. */ sobre?: boolean }
export interface Fin { canto?: Color; tinta?: Color; fuerza?: number; sinOrilla?: boolean }
/** Una hoja recortada: el dibujo y dónde va su esquina, contando desde los pies. */
export interface Hoja { im: HTMLCanvasElement; x: number; y: number; w: number; h: number }
type P2 = readonly [number, number];

export class Pieza {
  readonly W: number; readonly H: number; private ox: number; private oy: number; private k = 0; private cap: Uint16Array; private col: Int32Array; private ram: Uint8Array; private ton: Uint8Array; private rs: Rampa[] = [];
  /** `a`: cuánto mide de los pies a cada lado. `t`: de dónde a dónde de alto. `z`: a qué tamaño se dibuja. `cx`, `cy`: dónde quedan los pies en las medidas de quien dibuja. */
  constructor(a: number, t: number, g: number, readonly z = 1, private cx = 0, private cy = 0) {
    this.ox = Math.ceil(a * z) + 2; this.oy = Math.ceil(-t * z) + 2; this.W = this.ox * 2; this.H = this.oy + Math.ceil(g * z) + 4; const l = this.W * this.H; this.cap = new Uint16Array(l); this.col = new Int32Array(l).fill(-1); this.ram = new Uint8Array(l); this.ton = new Uint8Array(l);
  }
  private X(x: number) { return (x - this.cx) * this.z + this.ox; } private Y(y: number) { return (y - this.cy) * this.z + this.oy; }
  private rx = (x: number) => (x - this.ox) / this.z + this.cx; private ry = (y: number) => (y - this.oy) / this.z + this.cy;
  private cual(r: Rampa) { let i = this.rs.indexOf(r); if (i < 0) { i = this.rs.length; this.rs.push(r); } return i; }
  hay(x: number, y: number) { const X = Math.floor(this.X(x)), Y = Math.floor(this.Y(y)); return X >= 0 && Y >= 0 && X < this.W && Y < this.H && this.cap[Y * this.W + X] > 0; }
  private luz(i: number, x: number, y: number, nx: number, ny: number, nz: number, r: number, o: Op, tono: (d: number) => number) {
    if (o.sobre && !this.cap[i]) return; if (o.si && !o.si(this.rx(x + .5), this.ry(y + .5))) return;
    const l = Math.hypot(nx, ny, nz) || 1, d = (nx * LX + ny * LY + nz * LZ) / l + (o.luz ?? 0); this.cap[i] = this.k; this.col[i] = -1; this.ram[i] = r; this.ton[i] = Math.max(0, Math.min(5, tono(d) + (o.sube ?? 0)));
  }
  /** Óvalo. */
  e(cx: number, cy: number, rx: number, ry: number, r: Rampa, o: Op = {}) {
    this.k++; const q = this.cual(r), t = TONO[o.m ?? 'tela'], X = this.X(cx), Y = this.Y(cy), A = rx * this.z, B = ry * this.z, a = -(o.rot ?? 0), c = Math.cos(a), s = Math.sin(a), m = Math.max(A, B) + 1;
    for (let y = Math.max(0, Math.floor(Y - m)); y <= Y + m && y < this.H; y++) for (let x = Math.max(0, Math.floor(X - m)); x <= X + m && x < this.W; x++) {
      const dx = x + .5 - X, dy = y + .5 - Y, u = (dx * c - dy * s) / A, v = (dx * s + dy * c) / B, k = u * u + v * v; if (k > 1) continue;
      this.luz(y * this.W + x, x, y, u * c + v * s, -u * s + v * c, Math.sqrt(1 - k), q, o, t);
    } return this;
  }
  /** Brazo o pata: de un punto a otro, con su grosor en cada lado. */
  c(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, r: Rampa, o: Op = {}) {
    this.k++; const q = this.cual(r), t = TONO[o.m ?? 'tela'], z = this.z, X = this.X(x0), Y = this.Y(y0), X1 = this.X(x1), Y1 = this.Y(y1), A = r0 * z, B = r1 * z, dx = X1 - X, dy = Y1 - Y, l2 = dx * dx + dy * dy || 1, m = Math.max(A, B) + 1;
    for (let y = Math.max(0, Math.floor(Math.min(Y, Y1) - m)); y <= Math.max(Y, Y1) + m && y < this.H; y++) for (let x = Math.max(0, Math.floor(Math.min(X, X1) - m)); x <= Math.max(X, X1) + m && x < this.W; x++) {
      const px = x + .5 - X, py = y + .5 - Y, k = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)), G = A + (B - A) * k, ox = px - dx * k, oy = py - dy * k, d = (ox * ox + oy * oy) / (G * G); if (d > 1) continue;
      this.luz(y * this.W + x, x, y, ox / G, oy / G, Math.sqrt(1 - d), q, o, t);
    } return this;
  }
  /** Placa: polígono con orilla biselada. */
  p(ps: readonly P2[], r: Rampa, o: Op = {}) {
    this.k++; const q = this.cual(r), t = TONO[o.m ?? 'tela'], N = ps.length, xs = ps.map(p => this.X(p[0])), ys = ps.map(p => this.Y(p[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, b = Math.max(.6, (o.bisel ?? 2) * this.z), cu = o.curva ?? .35;
    let area = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N; area += xs[i] * ys[j] - xs[j] * ys[i]; } const g = area > 0 ? 1 : -1;
    for (let y = Math.max(0, Math.floor(y0)); y < y1 && y < this.H; y++) for (let x = Math.max(0, Math.floor(x0)); x < x1 && x < this.W; x++) {
      const X = x + .5, Y = y + .5; let dentro = false, cerca = 1e9, ex = 0, ey = 0;
      for (let i = 0, j = N - 1; i < N; j = i++) {
        const ax = xs[j], ay = ys[j], bx = xs[i], by = ys[i]; if (ay > Y !== by > Y && X < (bx - ax) * (Y - ay) / (by - ay) + ax) dentro = !dentro;
        const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1, k = Math.max(0, Math.min(1, ((X - ax) * vx + (Y - ay) * vy) / l)), ux = X - ax - vx * k, uy = Y - ay - vy * k, d = ux * ux + uy * uy; if (d < cerca) { cerca = d; const h = Math.sqrt(l); ex = vy / h * g; ey = -vx / h * g; }
      }
      if (!dentro) continue; const d = Math.sqrt(cerca), f = d < b ? 1 - d / b * .5 : 0;
      this.luz(y * this.W + x, x, y, (X - cx) / (x1 - x0 || 1) * 2 * cu * (1 - f) + ex * f, (Y - cy) / (y1 - y0 || 1) * 2 * cu * (1 - f) + ey * f, 1 - f * .55, q, o, t);
    } return this;
  }
  q(x: number, y: number, w: number, h: number, r: Rampa, o?: Op) { return this.p([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, { bisel: 1.5, ...o }); }
  /** Un punto de color pegado a la pieza de abajo: no le hace sombra a sus vecinos. Con `solo`, nada más si ya hay algo ahí. */
  raya(x: number, y: number, c: Color | number, solo = false) {
    const X0 = Math.floor(this.X(x) + 1e-6), Y0 = Math.floor(this.Y(y) + 1e-6), X1 = Math.max(X0 + 1, Math.floor(this.X(x + 1) + 1e-6)), Y1 = Math.max(Y0 + 1, Math.floor(this.Y(y + 1) + 1e-6)), v = typeof c === 'number' ? c : n(c);
    for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) { if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue; const i = Y * this.W + X; if (solo && !this.cap[i]) continue; if (!this.cap[i]) this.cap[i] = this.k || 1; this.col[i] = v; } return this;
  }
  /** Renglones escritos a mano. */
  f(x: number, y: number, filas: string[], pal: Record<string, Color | number>) { this.k++; filas.forEach((f, j) => [...f].forEach((c, i) => { if (pal[c] !== undefined) this.raya(Math.round(x) + i, Math.round(y) + j, pal[c]); })); return this; }
  /** Línea de color, pegada a lo que haya debajo. */
  l(x0: number, y0: number, x1: number, y1: number, c: Color | number, g = 1) {
    this.k++; const v = typeof c === 'number' ? c : n(c), X = this.X(x0), Y = this.Y(y0), dx = this.X(x1) - X, dy = this.Y(y1) - Y, N = Math.max(Math.abs(dx), Math.abs(dy), 1), G = Math.max(1, Math.round(g * this.z));
    for (let i = 0; i <= N; i++) for (let j = 0; j < G; j++) { const x = Math.round(X + dx * i / N - .5), y = Math.round(Y + dy * i / N - .5) + j; if (x < 0 || y < 0 || x >= this.W || y >= this.H) continue; const k = y * this.W + x; if (!this.cap[k]) this.cap[k] = this.k; this.col[k] = v; } return this;
  }
  borra(f: (x: number, y: number) => boolean) { for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) { const i = y * this.W + x; if (this.cap[i] && f(this.rx(x + .5), this.ry(y + .5))) { this.cap[i] = 0; this.col[i] = -1; } } return this; }
  /** Sombra entre piezas, luz de canto y contorno; y se recorta a lo que ocupa. */
  fin(o: Fin = {}): Hoja | null {
    const { W, H, cap, col, ram, ton } = this, tinta = n(o.tinta ?? '#150b1c'), sale = new Int32Array(W * H).fill(-1), canto = o.canto ? n(o.canto) : -1, fz = o.fuerza ?? .6; let x0 = W, x1 = -1, y0 = H, y1 = -1;
    const k = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 0 : cap[y * W + x];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = cap[i]; if (!a) { if (!o.sinOrilla && (k(x - 1, y) || k(x + 1, y) || k(x, y - 1) || k(x, y + 1))) { sale[i] = tinta; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } continue; }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (col[i] >= 0) { sale[i] = col[i]; continue; }
      let t = ton[i]; if (k(x, y - 1) > a) t -= 2; else if (k(x - 1, y) > a) t -= 1; else if (k(x + 1, y) > a || k(x, y + 1) > a) t -= 1;
      let c = this.rs[ram[i]][Math.max(0, t)]; if (canto >= 0 && !k(x + 1, y) && t < 4 && t > 0) c = mezN(c, canto, fz); sale[i] = c;
    }
    if (x1 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, im = document.createElement('canvas'); im.width = w; im.height = h; const g = im.getContext('2d')!, d = g.createImageData(w, h), u = new Uint32Array(d.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = sale[(y + y0) * W + x + x0]; if (c >= 0) u[y * w + x] = 0xff000000 | (c & 255) << 16 | c & 0xff00 | c >> 16; } g.putImageData(d, 0, 0);
    return { im, x: x0 - this.ox, y: y0 - this.oy, w, h };
  }
}
/** La misma hoja, pero toda de un color: para el destello del golpe. */
export function pareja(im: HTMLCanvasElement, color: Color) { const l = document.createElement('canvas'); l.width = im.width; l.height = im.height; const g = l.getContext('2d')!; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, l.width, l.height); return l; }
const halos = new Map<string, HTMLCanvasElement>();
/** Resplandor en escalones, para que siga siendo de píxeles. */
export function halo(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: Color, a = .5) {
  const R = Math.max(2, Math.round(r)), k = color + R; let l = halos.get(k);
  if (!l) { l = document.createElement('canvas'); l.width = l.height = R * 2 + 1; const g = l.getContext('2d')!; g.fillStyle = color; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 / 3.2; for (let i = 3; i > 0; i--) { const q = R * i / 3; for (let j = -Math.ceil(q); j <= q; j++) { const w = Math.sqrt(Math.max(0, q * q - j * j)); if (w > .5) g.fillRect(Math.round(R - w), R + j, Math.round(w * 2), 1); } } if (halos.size > 160) halos.delete(halos.keys().next().value!); halos.set(k, l); }
  const op = c.globalCompositeOperation, al = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * Math.max(0, Math.min(1, a)); c.drawImage(l, Math.round(x - R), Math.round(y - R)); c.globalCompositeOperation = op; c.globalAlpha = al;
}
export const S = Math.sin;
