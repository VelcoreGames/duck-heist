// Herramienta de dibujo: cada figura se arma con piezas (polígonos, óvalos, miembros) y cada pieza tiene volumen.
// Primero se guarda de qué es cada pixel y hacia dónde mira; al final se alumbra todo junto: luz de luna,
// sombra de unas piezas sobre otras, textura, canto encendido por atrás y resplandor de lo que arde.
// Coordenadas: x al centro, y hacia arriba, el piso en 0. Un punto = un pixel cuando esc = 1.

const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mez = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const pinta = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const TINTA = '#07050b';
export const azar2 = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// ruido suave
export const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = azar2(i, j), b = azar2(i + 1, j), c = azar2(i, j + 1), d = azar2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47));

// ── Luz del lugar ──
// k: de dónde viene la luz · borde: color del canto de atrás · noche: a qué color se van las sombras · tinte: color de la luz
export const LUZ = { k: [-0.5, 0.64, 0.58], amb: 0.13, f: 0.8, borde: '#8ea2cc', bo: 0.55, dir: [0.86, 0.32], noche: '#07060d', tinte: [1, 1, 1], id: 0 };
const BASE = { ...LUZ }; let luces = 0; export function ponLuz(o) { Object.assign(LUZ, BASE, o, { id: ++luces }); }
// dibuja algo con la luz pareja de siempre (iconos, cartas) sin cambiar la del lugar
export function conLuz(fn, o) { const v = { ...LUZ }; Object.assign(LUZ, BASE, o, { id: o ? ++luces : 0 }); try { return fn(); } finally { Object.assign(LUZ, v); } }

// ── Materiales: nueve tonos del mismo color, de casi negro a casi blanco ──
const MATS = [null], memo = new Map(), NT = 9;
class Mat { constructor(c, modo) { this.c = c; this.modo = modo; this.v = 0; this.de = -1; this.n = MATS.length; MATS.push(this); if (modo) { this.v = pinta(...hx(c)); this.rgb = hx(c); } }
  // los tonos dependen de la luz del lugar
  tonos() { if (this.de === LUZ.id) return this.r; this.de = LUZ.id; const c = hx(this.c), N = hx(LUZ.noche), y = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, a = mez([y, y, y], c, 0.86), W = mez(a, [255, 246, 226], 0.62), P = [mez(a, N, 0.93), mez(a, N, 0.8), mez(a, N, 0.62), mez(a, N, 0.42), mez(a, N, 0.2), a, mez(a, W, 0.36), mez(a, W, 0.72), W]; this.r = new Float32Array(NT * 3); P.forEach((p, i) => p.forEach((v, j) => { this.r[i * 3 + j] = Math.min(255, v * LUZ.tinte[j]); })); return this.r; } }
const hazMat = (c, modo) => { const k = c + (modo ?? ''); let m = memo.get(k); if (!m) memo.set(k, (m = new Mat(c, modo))); return m; };
// plano: color fijo, sin luz · brasa: color fijo que además resplandece
export const plano = (c) => hazMat(c, 'p'); export const brasa = (c) => hazMat(c, 'b'); export const rampa = (c) => (typeof c === 'string' ? hazMat(c) : c);
const INK = plano(TINTA).n;

// ── Texturas: suben o bajan el tono según el lugar (u, v en puntos desde la orilla de la pieza) ──
const TEX = {
  piel: (u, v) => (ruido(u / 3.2, v / 3.2) - 0.5) * 1.5 + (ruido(u / 1.1, v / 1.1) - 0.5) * 0.7,
  pelo: (u, v) => (ruido(u / 1.2 + v * 0.14, v / 6) - 0.5) * 3 + (ruido(u / 4, v / 9) - 0.5) * 1.4,
  roca: (u, v) => { const a = ruido(u / 6, v / 5), c = Math.abs(ruido(u / 7 + 9, v / 6 + 4) - 0.5); return (a - 0.5) * 2.2 + (ruido(u / 1.5, v / 1.5) - 0.5) * 1.1 - (c < 0.035 ? 1.6 : 0); },
  madera: (u, v) => (ruido(u / 1.3, v / 12) - 0.5) * 2.6 - (ruido(u / 3.1 + 5, v / 15) > 0.74 ? 1 : 0),
  tabla: (u, v) => (ruido(u / 12, v / 1.3) - 0.5) * 2.6 - (ruido(u / 15, v / 3.1 + 5) > 0.74 ? 1 : 0),
  hoja: (u, v) => { const f = Math.floor(v / 3.4), q = azar2(Math.floor((u + (f % 2) * 2) / 4), f); return (q - 0.5) * 2 + (ruido(u / 9, v / 9) - 0.5) * 2; },
  escama: (u, v) => { const f = Math.floor(v / 4), a = (((u + (f % 2) * 2.5) % 5) + 5) % 5, b = v - f * 4; return (b < 1 ? -1.5 : 0) + (a < 1 ? -0.8 : 0) + (ruido(u / 6, v / 6) - 0.5) * 1.4; },
  piedra: (u, v) => { const f = Math.floor(v / 7), a = (((u + (f % 2) * 6) % 12) + 12) % 12, j = v - f * 7 < 1 || a < 1; return j ? -1.9 : (azar2(Math.floor((u + (f % 2) * 6) / 12), f) - 0.5) * 1.5 + (ruido(u / 1.6, v / 1.6) - 0.5) * 1.3; },
  tela: (u, v) => Math.sin(u * 0.62 + ruido(u / 9, v / 22) * 5) * 1.15 + (ruido(u / 1.4, v / 3) - 0.5) * 0.9,
  metal: (u, v) => (ruido(u / 7, v / 7) - 0.5) * 1.6 - (ruido(u / 1.2 + v * 0.3, v / 1.9) > 0.8 ? 1 : 0),
  hueso: (u, v) => (ruido(u / 3.4, v / 4.2) - 0.5) * 1.5 - (ruido(u / 1.3, v / 2.4) > 0.82 ? 1.1 : 0),
  costra: (u, v) => { const c = Math.abs(ruido(u / 5, v / 5) - 0.5); return c < 0.05 ? -2 : (ruido(u / 2, v / 2) - 0.5) * 2; },
};

// cada textura se calcula una sola vez, en un cuadro de 128 puntos que se repite
const LOSA = new Map(), textura = (k) => { let t = LOSA.get(k); if (!t) { t = new Int8Array(65536); const f = TEX[k]; for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) t[j * 256 + i] = Math.max(-127, Math.min(127, f(i / 2, j / 2) * 22)); LOSA.set(k, t); } return t; };

let K = new Uint8Array(1 << 16), Ds = new Float32Array(1 << 16), Dt = new Float32Array(1 << 16);
const V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Pix {
  constructor(w, h, esc = 1, ox = w / 2, oy = h - 3) { this.w = w; this.h = h; this.esc = esc; this.ox = Math.round(ox); this.oy = Math.round(oy); const n = w * h; this.buf = new Uint32Array(n); this.ma = new Uint16Array(n); this.nx = new Int8Array(n); this.ny = new Int8Array(n); this.sh = new Uint8Array(n); this.tx = new Int8Array(n); this.ti = new Uint8Array(n); this.m = [1, 0, 0, 1, 0, 0]; this.borde = 1; this.arde = false; this.listo = false; }
  limpia() { for (const q of ['buf', 'ma', 'nx', 'ny', 'sh', 'tx', 'ti']) this[q].fill(0); this.m = [1, 0, 0, 1, 0, 0]; this.arde = false; this.listo = false; return this; }
  // grupo movido, girado (grados, contra el reloj) y escalado
  g(x, y, rot, fn, sx = 1, sy = sx) { const v = this.m, a = rot * 0.0174533, c = Math.cos(a), s = Math.sin(a), n = [c * sx, s * sx, -s * sy, c * sy, x, y]; this.m = [v[0] * n[0] + v[2] * n[1], v[1] * n[0] + v[3] * n[1], v[0] * n[2] + v[2] * n[3], v[1] * n[2] + v[3] * n[3], v[0] * x + v[2] * y + v[4], v[1] * x + v[3] * y + v[5]]; fn(this); this.m = v; return this; }
  par(fn) { fn(this, 1); return this.g(0, 0, 0, () => fn(this, -1), -1, 1); } // lo mismo de los dos lados
  // polígono. s: orilla suave · v: qué tan gordo es el canto redondo · b: contorno (0 = sin) · tex: textura · met: metal (0 a 1)
  // t: tono de base (2 = normal) · q: calcomanía, toma el volumen de lo que hay abajo
  f(pts, color, o = {}) {
    if (o.s) pts = suaves(pts, true); this.listo = false;
    const { w, h, esc, ox, oy, m } = this, n = pts.length, X = new Float32Array(n), Y = new Float32Array(n); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const a = pts[i][0], b = pts[i][1], x = (m[0] * a + m[2] * b + m[4]) * esc + ox, y = oy - (m[1] * a + m[3] * b + m[5]) * esc; X[i] = x; Y[i] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const mat = rampa(color), fijo = !!mat.modo, calco = o.q ?? (!fijo && o.b === 0 && !o.som && !o.v && o.luz === 0), B = o.b ?? (fijo ? 0 : this.borde), SO = B ? Math.max(1, Math.round(2.4 * esc)) : 0, M = 3 + SO, bx = Math.max(-2, Math.floor(x0) - M), by = Math.max(-2, Math.floor(y0) - M), ex = Math.min(w + 2, Math.ceil(x1) + M), ey = Math.min(h + 2, Math.ceil(y1) + M), W = ex - bx, H = ey - by; if (W <= 0 || H <= 0) return this; const T = W * H;
    if (K.length < T) { K = new Uint8Array(T * 2); Ds = new Float32Array(T * 2); Dt = new Float32Array(T * 2); } K.fill(0, 0, T); const cr = []; let hay = false;
    for (let y = Math.max(by, Math.floor(y0)); y < ey; y++) { const c = y + 0.5; cr.length = 0; for (let i = 0, j = n - 1; i < n; j = i++) { const a = Y[i], b = Y[j]; if ((a <= c) !== (b <= c)) cr.push(X[i] + ((c - a) / (b - a)) * (X[j] - X[i])); } if (cr.length < 2) continue; if (cr.length > 2) cr.sort((a, b) => a - b); else if (cr[0] > cr[1]) { const z = cr[0]; cr[0] = cr[1]; cr[1] = z; } for (let i = 0; i + 1 < cr.length; i += 2) { let a = Math.max(bx, Math.ceil(cr[i] - 0.5)); const b = Math.min(ex - 1, Math.ceil(cr[i + 1] - 0.5) - 1), q = (y - by) * W - bx; if (a <= b) hay = true; for (; a <= b; a++) K[q + a] = 1; } }
    const { ma, nx, ny, sh, tx, ti } = this; if (mat.modo === 'b') this.arde = true;
    if (!hay) { const x = Math.floor((x0 + x1) / 2), y = Math.floor((y0 + y1) / 2); if (o.min && x >= 0 && y >= 0 && x < w && y < h) { ma[y * w + x] = mat.n; sh[y * w + x] = 255; } return this; }
    // contorno y sombra sobre lo de abajo
    if (B) for (let y = 0; y < H; y++) { const py = y + by; if (py < 0 || py >= h) continue; for (let x = 0; x < W; x++) { const q = y * W + x; if (K[q]) continue; const px = x + bx; if (px < 0 || px >= w) continue; const i = py * w + px; if ((x && K[q - 1]) || (x < W - 1 && K[q + 1]) || (y && K[q - W]) || (y < H - 1 && K[q + W])) { if (ma[i] && ma[i] !== INK) sh[i] = (sh[i] * 0.22) | 0; else { ma[i] = INK; sh[i] = 255; } } else if (ma[i] && x >= SO && y >= SO && K[q - SO * W - ((SO * 0.6) | 0)]) sh[i] = (sh[i] * 0.55) | 0; } }
    if (fijo || calco) { for (let y = 0; y < H; y++) { const py = y + by; if (py < 0 || py >= h) continue; for (let x = 0; x < W; x++) { if (!K[y * W + x]) continue; const px = x + bx; if (px < 0 || px >= w) continue; const i = py * w + px; if (!ma[i] || ma[i] === INK || MATS[ma[i]].modo) { nx[i] = ny[i] = 0; sh[i] = 255; } ma[i] = mat.n; tx[i] = ((o.t ?? 2) - 2) * 22; } } return this; }
    // qué tan adentro queda cada pixel
    const G = 1.4142, lim = (o.v ?? 24) * esc; for (let q = 0; q < T; q++) Ds[q] = K[q] ? 1e6 : 0; let mx = 0;
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (!K[q]) continue; let d = Ds[q]; const a = Ds[q - 1] + 1, b = Ds[q - W] + 1, c = Ds[q - W - 1] + G, e = Ds[q - W + 1] + G; if (a < d) d = a; if (b < d) d = b; if (c < d) d = c; if (e < d) d = e; Ds[q] = d; }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const q = y * W + x; if (!K[q]) continue; let d = Ds[q]; const a = Ds[q + 1] + 1, b = Ds[q + W] + 1, c = Ds[q + W + 1] + G, e = Ds[q + W - 1] + G; if (a < d) d = a; if (b < d) d = b; if (c < d) d = c; if (e < d) d = e; if (d > 1e5) d = 1; Ds[q] = d; if (d > mx) mx = d; }
    for (let k = mx > 3 ? 2 : 1; k > 0; k--) { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; Dt[q] = K[q] ? (Ds[q] * 2 + Ds[q - 1] + Ds[q + 1] + Ds[q - W] + Ds[q + W]) / 6 : 0; } const z = Ds; Ds = Dt; Dt = z; for (let x = 0; x < W; x++) { Ds[x] = 0; Ds[T - W + x] = 0; } for (let y = 0; y < H; y++) { Ds[y * W] = 0; Ds[y * W + W - 1] = 0; } }
    const R = Math.max(1.6, Math.min(mx, lim)), fx = o.tex ? textura(o.tex) : null, tk = o.tk ?? 1, ie = 2 / esc, tb = ((o.t ?? 2) - 2) * 22, me = o.met === undefined ? (o.tex === 'metal' ? 200 : 0) : (o.met * 255) | 0, ix = o.ix ?? 0, iy = o.iy ?? 0;
    for (let y = 0; y < H; y++) { const py = y + by; if (py < 0 || py >= h) continue; for (let x = 0; x < W; x++) { const q = y * W + x; if (!K[q]) continue; const px = x + bx; if (px < 0 || px >= w) continue; const i = py * w + px, d = Ds[q], s = d >= R ? 0 : 1 - d / R; let gx = ((x ? Ds[q - 1] : 0) - (x < W - 1 ? Ds[q + 1] : 0)) * 0.5, gy = ((y < H - 1 ? Ds[q + W] : 0) - (y ? Ds[q - W] : 0)) * 0.5; const l = Math.sqrt(gx * gx + gy * gy), z = l > 0.75 ? s / l : s * 1.33; gx = gx * z + ix; gy = gy * z + iy; const g2 = Math.sqrt(gx * gx + gy * gy); if (g2 > 1) { gx /= g2; gy /= g2; } nx[i] = gx * 127; ny[i] = gy * 127; ma[i] = mat.n; sh[i] = 255; ti[i] = me; tx[i] = fx ? Math.max(-127, Math.min(127, tb + fx[((((py - y0) * ie) & 255) << 8) | (((px - x0) * ie) & 255)] * tk)) : tb; } }
    return this;
  }
  e(x, y, rx, ry, c, o = {}) { const p = [], a = (o.r ?? 0) * 0.0174533, ca = Math.cos(a), sa = Math.sin(a), n = Math.max(10, Math.min(28, Math.round((rx + ry) * 0.9))); for (let i = 0; i < n; i++) { const q = (i / n) * 6.28318, u = Math.cos(q) * rx, v = Math.sin(q) * ry; p.push([x + u * ca - v * sa, y + u * sa + v * ca]); } return this.f(p, c, { ...o, s: 0 }); }
  r(x, y, w, h, c, o) { return this.f([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, o); }
  // miembro: va por los puntos con grosor de a hasta b
  t(pts, a, b, c, o = {}) {
    if (pts.length > 2 && !o.recto) pts = suaves(pts, false); const n = pts.length, I = [], D = [];
    for (let i = 0; i < n; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, g = a + ((b - a) * i) / (n - 1); I.push([pts[i][0] + nx * g, pts[i][1] + ny * g]); D.push([pts[i][0] - nx * g, pts[i][1] - ny * g]); }
    const tapa = (p, q, g, s) => { const an = Math.atan2(q[1] - p[1], q[0] - p[0]), r = []; if (g < 1) return r; for (let i = 1; i < 6; i++) { const z = an + s * (1.5708 - (i * 3.14159) / 6); r.push([q[0] + Math.cos(z) * g, q[1] + Math.sin(z) * g]); } return r; };
    return this.f([...I, ...tapa(pts[n - 2], pts[n - 1], b, 1), ...D.reverse(), ...tapa(pts[1], pts[0], a, 1)], c, { ...o, s: 0 });
  }
  // línea de tinta o de color, sin volumen
  l(pts, w = 1, c = TINTA, o = {}) { return this.t(pts, Math.max(w / 2, 0.55 / this.esc), Math.max((o.w2 ?? w) / 2, 0.5 / this.esc), typeof c === 'string' ? plano(c) : c, { b: 0, min: 1, recto: o.recto }); }
  d(x, y, c, w = 1, h = w) { return this.r(x - w / 2, y - h / 2, w, h, typeof c === 'string' ? plano(c) : c, { b: 0, min: 1 }); }
  // surco: raya oscura que se hunde en la pieza sin borrarla
  u(pts, w = 1, k = 1.6) { if (pts.length > 2) pts = suaves(pts, false); const { esc, ox, oy, m, tx, ma } = this; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) * esc * 1.5)); for (let j = 0; j < n; j++) { const u = a + ((c - a) * j) / n, v = b + ((d - b) * j) / n, x = Math.round((m[0] * u + m[2] * v + m[4]) * esc + ox - 0.5), y = Math.round(oy - (m[1] * u + m[3] * v + m[5]) * esc - 0.5), r = Math.max(1, Math.round(w * esc)); for (let q = 0; q < r; q++) for (let p = 0; p < r; p++) { const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const I = Y * this.w + X; if (ma[I] && ma[I] !== INK) tx[I] = Math.max(-127, -22 * k); } } } this.listo = false; return this; }
  // ── Alumbrar ──
  alumbra() {
    if (this.listo) return this.buf; this.listo = true; const { w, h, buf, ma, nx, ny, sh, tx, ti } = this, [kx, ky, kz] = LUZ.k, am = LUZ.amb, F = LUZ.f, [dx, dy] = LUZ.dir, [br, bg, bb] = hx(LUZ.borde), bo = LUZ.bo;
    for (let i = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = ma[i]; if (!q) continue; const M = MATS[q]; if (M.modo) { buf[i] = M.v; continue; } const T = M.tonos(), a = nx[i] / 127, b = ny[i] / 127, c = Math.sqrt(Math.max(0, 1 - a * a - b * b)), d = a * kx + b * ky + c * kz, s = sh[i] / 255, by = BAYER[(y & 3) * 4 + (x & 3)], me = ti[i] / 255; let l = am * (1 + b * 0.5) + F * (d > 0 ? d : 0);
      if (me) { const r = 2 * c * d - kz, sp = r > 0 ? r ** 6 : 0; l = l + me * (sp * 0.75 - 0.12 + 0.13 * Math.sin(b * 6 + a * 3.5)); }
      l *= 0.22 + 0.78 * s; let t = l * 7.6 + 0.35 + tx[i] / 22 + by * 0.8; t = t < 0 ? 0 : t > NT - 1 ? NT - 1 : Math.round(t); t *= 3; let R = T[t], V = T[t + 1], A = T[t + 2];
      const e = a * dx + b * dy; if (e > 0.3) { let m = (e - 0.3) * 1.5 * (1 - c * c) * bo * (0.4 + 0.6 * s); m = Math.round(m * 4 + by * 0.7) / 4; if (m > 0) { if (m > 0.85) m = 0.85; R += (br - R) * m; V += (bg - V) * m; A += (bb - A) * m; } }
      buf[i] = pinta(R, V, A);
    }
    if (this.arde) this.resplandece(); return buf;
  }
  // lo que arde ilumina un poco a su alrededor
  resplandece() {
    const { w, h, buf, ma } = this, r = Math.max(2, Math.round(5 * this.esc)), n = w * h, C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], t = new Float32Array(Math.max(w, h)); let a0 = w, a1 = 0, b0 = h, b1 = 0;
    for (let i = 0; i < n; i++) { const q = ma[i]; if (q && MATS[q].modo === 'b') { const c = MATS[q].rgb; C[0][i] = c[0]; C[1][i] = c[1]; C[2][i] = c[2]; const x = i % w, y = (i / w) | 0; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; } }
    const Z = r * 2 + 2; a0 = Math.max(0, a0 - Z); a1 = Math.min(w - 1, a1 + Z); b0 = Math.max(0, b0 - Z); b1 = Math.min(h - 1, b1 + Z);
    for (const c of C) for (let k = 0; k < 2; k++) { for (let y = b0; y <= b1; y++) { let s = 0; for (let x = a0; x < Math.min(w, a0 + r); x++) s += c[y * w + x]; for (let x = a0; x <= a1; x++) { if (x + r < w) s += c[y * w + x + r]; if (x - r - 1 >= a0) s -= c[y * w + x - r - 1]; t[x] = s / (r * 2 + 1); } for (let x = a0; x <= a1; x++) c[y * w + x] = t[x]; } for (let x = a0; x <= a1; x++) { let s = 0; for (let y = b0; y < Math.min(h, b0 + r); y++) s += c[y * w + x]; for (let y = b0; y <= b1; y++) { if (y + r < h) s += c[(y + r) * w + x]; if (y - r - 1 >= b0) s -= c[(y - r - 1) * w + x]; t[y] = s / (r * 2 + 1); } for (let y = b0; y <= b1; y++) c[y * w + x] = t[y]; } }
    for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) { const i = y * w + x, q = ma[i]; if (q && MATS[q].modo === 'b') continue; const R = C[0][i], V = C[1][i], A = C[2][i], g = Math.max(R, V, A) / 255; if (g < 0.03) continue; const by = BAYER[(y & 3) * 4 + (x & 3)]; if (q) { const k = Math.round(Math.min(1, g * 2.6) * 6 + by) / 6 / g, v = buf[i], z = q === INK ? 0.45 : 0.62; if (k > 0) buf[i] = pinta(Math.min(255, (v & 255) + R * k * z), Math.min(255, ((v >> 8) & 255) + V * k * z), Math.min(255, ((v >> 16) & 255) + A * k * z)); } else { const k = Math.round(Math.min(1, g * 2.4) * 5 + by) / 5; if (k > 0) buf[i] = pinta(R / g, V / g, A / g, k * 120); } }
  }
  // ── Salida ──
  img(fx) {
    const b = this.alumbra(), im = new ImageData(this.w, this.h), d = new Uint32Array(im.data.buffer); if (!fx) { d.set(b); return im; }
    const { flash = 0, hielo = 0, dis = 0, acento = 0, nc } = fx, w = this.w, [nr, ng, nb] = nc ?? [0, 0, 0], br = this.br ?? (this.arde && this.ma ? this.brillos() : null);
    for (let i = 0; i < b.length; i++) { const v = b[i]; if (!v) continue; const op = v >>> 24, niebla = br && br[i] ? 0 : fx.niebla ?? 0;
      if (dis > 0) { const x = i % w, y = (i / w) | 0, q = azar2(x >> 1, y >> 1) * 0.7 + (1 - y / this.h) * 0.3; if (q < dis) continue; if (q < dis + 0.1) { d[i] = acento; continue; } }
      let r = v & 255, g = (v >> 8) & 255, l = (v >> 16) & 255;
      if (hielo > 0) { const y = (r * 0.3 + g * 0.59 + l * 0.11) / 255 + BAYER[((i / w) & 3) * 4 + ((i % w) & 3)] * 0.08, q = y < 0.06 ? [10, 18, 44] : y < 0.14 ? [26, 52, 104] : y < 0.26 ? [52, 100, 168] : y < 0.45 ? [104, 166, 220] : [206, 240, 255]; r += (q[0] - r) * hielo; g += (q[1] - g) * hielo; l += (q[2] - l) * hielo; }
      if (flash > 0 && op > 200) { const f = 1 + flash * 0.8, s = flash * 46; r = Math.min(255, r * f + s); g = Math.min(255, g * f + s * 0.86); l = Math.min(255, l * f + s * 0.66); }
      if (niebla) { r += (nr - r) * niebla; g += (ng - g) * niebla; l += (nb - l) * niebla; } d[i] = pinta(r, g, l, op < 255 ? op * (1 - niebla) : 255); }
    return im;
  }
  lienzo(fx) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(this.img(fx), 0, 0); return c; }
  url(fx) { return this.lienzo(fx).toDataURL(); }
  // ya no se va a dibujar más aquí: se suelta la memoria de trabajo
  // qué pixeles arden: esos no los tapa la niebla
  brillos() { const m = this.ma, r = new Uint8Array(m.length); for (let i = 0; i < r.length; i++) if (MATS[m[i]]?.modo === 'b') r[i] = 1; return r; }
  suelta() { this.alumbra(); this.br = this.arde ? this.brillos() : null; this.ma = this.nx = this.ny = this.sh = this.tx = this.ti = null; return this; }
}

// Curva que pasa por todos los puntos
export function suaves(p, cerrado) {
  const n = p.length, r = [], N = cerrado ? n : n - 1, at = (i) => (cerrado ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < N; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < 5; k++) { const t = k / 5, t2 = t * t, t3 = t2 * t; r.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } }
  if (!cerrado) r.push(p[n - 1]); return r;
}
