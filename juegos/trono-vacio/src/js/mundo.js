// La escena: un lienzo chiquito de pixeles que se agranda sin suavizar.
// Tú no avanzas: el camino se recorre hacia ti y lo de atrás vuelve a salir al fondo.
import { Pix, pinta, azar2, plano, brasa, ruido, ponLuz, BAYER, TINTA } from './pixel.js';
import { AMBIENTES, COSAS, fondo, torres, nube, bruma } from './paisaje.js';
import { MEDIDA, dibujaBicho, lienzoBicho } from './bichos.js';
import { manoArma, manoEscudo } from './cosas.js';
import { MUNDOS } from './reglas.js';
export { AMBIENTES };

const S = Math.sin, Z0 = 3.5, LEJOS = 30, BASE = 1.13, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const nivelDe = (e) => Math.round(Math.log(e) / Math.log(BASE)), escDe = (n) => BASE ** n;
// grano del piso: un cuadro de 256 que se repite sin costura
const GRANO = (() => { const g = new Int8Array(65536), q = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (m, n) => azar2(((m % p) + p) % p, (((n % p) + p) % p) + s); const A = a(i, j), B = a(i + 1, j), C = a(i, j + 1), D = a(i + 1, j + 1); return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v; }; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const gr = q(x / 32, y / 32, 8, 100) - 0.5, me = q(x / 8, y / 8, 32, 300) - 0.5, fi = q(x / 2, y / 2, 128, 700) - 0.5, r = Math.abs(q(x / 21.34, y / 21.34, 12, 900) - 0.5); g[y * 256 + x] = Math.round(gr * 3.4 + me * 3 + fi * 2.8 - (r < 0.014 ? 2.4 : 0)); } return g; })();
const BLANCO = brasa('#fff6e4'), NL = 32, CERO = 9, POSES = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'a1', 'a2', 'a3', 'a4', 'g3', 'g2', 'g1'];

// ── El monstruo: sus cuadros se dibujan una vez y se guardan para todos los de su clase ──
class Figura {
  constructor(mundo, e) { const [alto, centro] = MEDIDA[e.id]; Object.assign(this, { m: mundo, e, id: e.id, alto, medio: centro, tam: e.elite ? 1.16 : 1, t: Math.random() * 2, k: 0, g: 0, emp: 0, muere: -1, viene: 0, flash: 0, hielo: 0, tiembla: 0, pend: [] }); this.cola(); }
  cola() { this.pend = [...POSES]; }
  get esc() { return this.m.eb * this.tam; }
  // r: reposo · a: avisa · g: golpea (más cerca, por eso más grande)
  cuadro(p) { return this.m.cuadroDe(this.id, p, this.esc); }
  adelanta() { const p = this.pend.shift(); if (p) this.cuadro(p); return !!p; }
  pose() { return this.g > 0.05 ? 'g' + (this.g > 0.72 ? 3 : this.g > 0.4 ? 2 : 1) : this.k > 0.12 ? 'a' + (this.k < 0.45 ? 1 : this.k < 0.8 ? 2 : this.hielo ? 3 : 3 + (Math.floor(this.m.t * 14) & 1)) : 'r' + (Math.floor((this.t / 2.4) * 6) % 6); }
  // dónde queda un punto de su cuerpo, en pixeles de la escena
  punto(y) { const z = Z0 + this.viene; return [this.m.cx, this.m.yh + this.m.K / z - y * this.esc * (Z0 / z)]; }
  pintaEn(x) {
    const M = this.m, z = Z0 + this.viene, lejos = this.viene > 0.05, r = lejos ? Z0 / z : 1, esc = this.esc * r, { P, c } = this.cuadro(lejos ? 'r' + (Math.floor((this.t / 2.4) * 6) % 6) : this.pose());
    const g = this.g, baja = g * M.D * 0.2 - this.emp * 5, brinca = lejos ? Math.abs(S(M.t * 8)) * 5 * esc : 0, tx = this.tiembla > 0 ? Math.round(S(M.t * 42) * 1.6) : 0, px = Math.round(M.cx - P.ox * r) + tx, py = Math.round(M.yh + M.K / z + baja - brinca - P.oy * r), w = Math.round(P.w * r), h = Math.round(P.h * r); let d = c;
    // de lejos es pura sombra con los ojos prendidos
    const niebla = lejos ? Math.round(Math.min(0.94, Math.max(0, (this.viene - 0.5) / 4.5)) * 8) / 8 : 0; if (this.muere < 0) M.sombra(M.cx, M.yh + M.K / z + baja * 0.6, this.e.jefe ? 50 * esc : 38 * esc);
    if (this.flash > 0.06 || this.hielo > 0.05 || this.muere >= 0 || niebla) { d = M.trabajo; if (d.width < P.w || d.height < P.h) { d.width = Math.max(d.width, P.w); d.height = Math.max(d.height, P.h); } const q = d.getContext('2d'); q.clearRect(0, 0, d.width, d.height); q.putImageData(P.img({ flash: Math.round(this.flash * 4) / 4, hielo: this.hielo * 0.9, dis: Math.max(0, this.muere), acento: M.ac, niebla, nc: M.sombrio }), 0, 0); } x.drawImage(d, 0, 0, P.w, P.h, px, py, w, h);
  }
}

export class Mundo {
  constructor(c) { this.c = c; this.x = c.getContext('2d', { alpha: false }); this.t = 0; this.paso = 0; this.vel = 0; this.sacude = 0; this.rojo = 0; this.v = 0; this.chispas = []; this.cortes = []; this.cosas = new Map(); this.libro = new Map(); this.halos = new Map(); this.castillos = new Map(); this.trabajo = lienzo(8, 8); this.bicho = null; this.manos = null; this.i = -1; this.cerca = 0.4; this.W = 0; this.suelo = null; this.aire = Array.from({ length: 34 }, (_, i) => ({ x: azar2(i, 1), y: azar2(i, 2), f: azar2(i, 3) })); }
  // ancho y alto de la ventana; vista: cuánto se ve libre arriba del panel de abajo
  ajusta(w, h, vista = h) {
    const dpr = Math.min(3, devicePixelRatio || 1), k = Math.max(1, Math.min(Math.round(Math.min(w / 185, h / 405) * dpr), Math.floor((w * dpr) / 176))); this.px = k / dpr; document.documentElement.style.fontSize = `${Math.max(12, this.px * 8)}px`; const W = Math.ceil(w / this.px), H = Math.ceil(h / this.px), V = Math.min(H, Math.round(vista / this.px));
    if (W === this.W && H === this.H && V === this.V) return false; Object.assign(this, { W, H, V }); this.c.width = W; this.c.height = H; this.c.style.width = `${W * this.px}px`; this.c.style.height = `${H * this.px}px`; this.x.imageSmoothingEnabled = false;
    this.yh = Math.round(V * 0.47); this.D = Math.round(V * 0.275); this.K = this.D * Z0; this.eb = this.ebDe(V); this.cx = Math.round(W / 2); this.ancho = w / h > 0.8; this.suelo = new ImageData(W, H - this.yh); this.s32 = new Uint32Array(this.suelo.data.buffer); this.sc = lienzo(W, H - this.yh); this.sucio = true; this.hazRojo(); this.hazLuz(); this.castillos.clear(); if (this.i >= 0) { this.hazFondo(); this.hazPend(); } this.manos?.borra(); this.bicho?.cola(); return true;
  }
  ebDe(V) { return Math.min(1.25, Math.max(0.5, Math.round(V * 0.275) / 84)); }
  // la vista del camino, para preparar a los monstruos a su tamaño desde la hoguera
  preve(vista) { this.ebV = this.ebDe(Math.min(this.H, Math.round(vista / this.px))); }
  hazFondo() { const e = (this.ef = Math.max(0.7, Math.min(1.3, this.yh / 150))), f = fondo(this.i, this.W + 8, this.yh, e); Object.assign(this, f); this.castillos.clear(); }
  castillo() { const k = Math.round(this.cerca * 20), q = `${this.i}|${k}`; let c = this.castillos.get(q); if (!c) this.castillos.set(q, (c = torres(this.i, this.ef, k / 20))); return c; }
  hazRojo() { const P = new Pix(this.W, this.H), { W, H } = this; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = Math.abs(x / W - 0.5) * 2, dy = Math.abs(y / H - 0.45) * 2, q = Math.max(dx ** 3, dy ** 4) * 1.15 - 0.3 + BAYER[(y & 3) * 4 + (x & 3)] * 0.3; if (q > 0.1) P.buf[y * W + x] = pinta(150, 8, 18, q > 0.5 ? 235 : q > 0.28 ? 170 : 90); } this.cRojo = P.lienzo(); }
  // cuánta luz le toca a cada pixel del piso, y la sombra de las orillas de la pantalla
  hazLuz() {
    const { W, H, yh, D, cx, V } = this, N = H - yh, n = (this.niv = new Int8Array(W * N)), rx = Math.max(D * 1.35, W * 0.36), ry = D * 1.15; for (let j = 0; j < N; j++) { const dy = (j - D * 0.98) / ry; for (let x = 0; x < W; x++) { const dx = (x - cx) / rx, d = dx * dx + dy * dy; n[j * W + x] = Math.round(1.1 + 7.2 * Math.exp(-d * 1.15) + BAYER[(j & 3) * 4 + (x & 3)] * 1.15); } }
    const P = new Pix(W, H), ax = this.ancho ? W * 0.6 : W * 0.78; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - cx) / ax, dy = (y - V * 0.52) / (V * (y < V * 0.52 ? 0.86 : 0.74)), q = Math.pow(dx * dx + dy * dy, 0.9) * 1.15 - 0.3, k = Math.max(0, Math.min(5, Math.round((q + BAYER[(y & 3) * 4 + (x & 3)] * 0.16) * 6))); if (k) P.buf[y * W + x] = pinta(4, 3, 7, k * 38); } this.cVin = P.lienzo();
  }
  pon(i, cerca = this.cerca) {
    this.cerca = cerca; if (this.i === i) return; this.i = i; const a = (this.a = AMBIENTES[i]), NO = rgb(a.luz.noche), NB = a.niebla; ponLuz(a.luz); this.hazFondo(); this.ac = pinta(...rgb(a.acento)); this.fondoN = NO.map((v, j) => Math.round(v + (NB[j] - v) * 0.82)); this.sombrio = NO.map((v, j) => Math.round(v + (NB[j] - v) * 0.16)); this.cosas.clear(); this.manos?.borra(); this.sucio = true; this.nubes = [0, 1, 2].map((v) => ({ c: nube(v, i), x: azar2(v, i) * 1.2 - 0.1, y: 0.06 + v * 0.2, v: 2 + v * 1.3 })); this.nieblas = [bruma(i, 44, 3), bruma(i, 34, 17)];
    // suelo: cada color con sus tonos de luz, en cinco pasos hacia la niebla. fijo: brilla solo
    const tb = (h, fijo = 0) => { const c = rgb(h), T = new Uint32Array(5 * NL), luz = [255, 232, 196]; for (let n = 0; n < 5; n++) for (let l = 0; l < NL; l++) { const k = fijo ? 1 : Math.max(0, l - CERO) / 8, q = Math.min(1, k), w = Math.min(0.5, Math.max(0, k - 1) * 0.42), f = [0, 0.1, 0.26, 0.5, 0.78][n] * (fijo ? 0.6 : 1); T[n * NL + l] = pinta(...c.map((v, j) => { let z = NO[j] + (v - NO[j]) * q; z += (luz[j] - z) * w; return Math.round(z + (NB[j] - z) * f); })); } return T; };
    this.col = { p: a.pasto.map((h) => tb(h)), c: a.camino.map((h) => tb(h)), j: tb(a.junta), o: tb(a.orilla), a: a.agua?.map((h) => tb(h, a.lava ? 1 : 0)) }; this.hazPend(); this.castillo();
  }
  hazPend() { const a = this.a; this.pend = []; for (const k of new Set([...a.grandes, ...a.chicos, ...a.raros])) for (const v of [0, 1]) for (let n = -14; n <= 4; n += 2) this.pend.push([k, v, n]); this.pend.sort((p, r) => p[2] - r[2]); const m = MUNDOS[this.i]; this.pendB = [...m.bichos, m.jefe].flatMap((id) => POSES.map((p) => [id, p])); }
  cuadroDe(id, p, esc) {
    const k = `${id}|${this.i}|${p}|${esc.toFixed(3)}`, L = this.libro; let c = L.get(k); if (c) return c; const n = +p[1], [t, a, g] = p[0] === 'r' ? [(n / 6) * 2.4, 0, 0] : p[0] === 'a' ? [n === 4 ? 0.16 : 0.1, [0, 0.35, 0.75, 1, 1][n], 0] : [0.1, 0, [0, 0.35, 0.75, 1][n]], P = lienzoBicho(id, esc * (p[0] === 'g' ? 1 + 0.05 * n : 1)); dibujaBicho(P, id, this.i, t, a, g); P.suelta(); c = { P, c: P.lienzo() };
    if (L.size > 70) L.delete(L.keys().next().value); L.set(k, c); return c;
  }
  // un árbol, una roca… al tamaño que toca según la distancia. Lo lejano se pierde en la niebla y lo muy cercano queda en sombra
  cosa(k, v, n, f, hazlo) { const o = COSAS[k], q = `${k}${v}|${n}|${f}`; let c = this.cosas.get(q); if (c || !hazlo) return c; const esc = escDe(n), w = Math.ceil((o.w + 12) * esc) + 4, h = Math.ceil((o.h + 10) * esc) + 4, P = new Pix(w, h, esc, w / 2, h - 2 - Math.ceil(5 * esc)); o.d(P, v, f * 0.11); const le = Math.min(0.88, Math.max(0, (-n - 1) * 0.085)), ce = o.luz ? 0 : Math.min(0.66, Math.max(0, (n - 2) * 0.17)); c = { c: P.lienzo(le ? { niebla: le, nc: this.fondoN } : ce ? { niebla: ce, nc: this.sombrio } : null), ox: P.ox, oy: P.oy }; this.cosas.set(q, c); return c; }
  precarga() { this.prisa = true; this.dibuja(); this.prisa = false; }
  // adelanta dibujos en los ratos libres; si uno salió caro, deja descansar unos cuadros
  adelanta(ms = 2.5) { if (ms < 9 && this.cansa > 0 && !(this.bicho?.pend.length && this.vel)) { this.cansa--; return; } const t0 = performance.now(); this.hazUnos(ms, t0); this.cansa = Math.min(8, Math.floor((performance.now() - t0) / 5)); }
  hazUnos(ms, t0) { if (this.bicho?.pend.length) { this.bicho.adelanta(); if (performance.now() - t0 > ms) return; } while (performance.now() - t0 < ms) { if (this.manos?.adelanta()) continue; if (this.vel && !this.prisa) return; const b = this.pendB?.shift(); if (b) { this.cuadroDe(b[0], b[1], this.ebV ?? this.eb); continue; } const p = this.pend?.pop(); if (!p) return; const f = COSAS[p[0]].f && p[2] > -9 ? COSAS[p[0]].f : 1; for (let i = 0; i < f; i++) this.cosa(p[0], p[1], p[2], i, true); } }

  sombra(x, y, r) { const c = this.x; c.fillStyle = '#020105a0'; const h = Math.max(2, Math.round(r * 0.24)); for (let i = -h; i <= h; i++) { const w = Math.round(r * Math.sqrt(1 - (i / (h + 0.5)) ** 2)); c.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); } }
  // resplandor redondo de una flama
  halo(x, y, r, color, k = 1) { if (r < 3) return; const R = r < 26 ? 20 : r < 80 ? 54 : 130, q = color + R; let c = this.halos.get(q); if (!c) { const w = R * 2, P = new Pix(w, w), [a, b, l] = rgb(color); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const d = Math.hypot(i - R + 0.5, j - R + 0.5) / R; if (d >= 1) continue; const z = Math.round(((1 - d) ** 2.1 * 0.62 + BAYER[(j & 3) * 4 + (i & 3)] * 0.05) * 14); if (z > 0) P.buf[j * w + i] = pinta(a, b, l, Math.min(255, z * 18)); } c = P.lienzo(); this.halos.set(q, c); } const g = this.x; g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; r = Math.round(r); g.drawImage(c, Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  pintaSuelo() {
    const { W, H, yh, K, cx, s32: B, col: C, a, niv } = this, N = H - yh, off = this.v, esc = this.eb / Z0, PM = 47, agua = C.a, lava = a.lava, t = this.t, losa = a.losa, tabla = a.tabla, G = GRANO;
    const N1 = this.ancho ? N : Math.min(N, this.V - yh + 8); // en celular el panel tapa lo de abajo
    let d = 0;
    for (let j = 0; j < N1; j++) {
      const z = K / (j + 0.8), v = z + off, e = (esc * Z0 * Z0) / z, n = z > 20 ? 4 : z > 13.5 ? 3 : z > 9 ? 2 : z > 6 ? 1 : 0, nb = n * NL + CERO, i0 = j * W, iu = 1 / e, FI = tabla ? 0.3 : losa ? 0.9 : 0.36, r = Math.floor(v / FI), fr = v / FI - r, alto = (FI * (j + 0.8) * (j + 0.8)) / K, aba = fr * alto, arr = (1 - fr) * alto, lineaV = alto > 2.2 && aba < 1, gk = n > 2 ? 0 : 1, gv = (Math.floor(v * 44) & 255) << 8, gu = iu * 1.3;
      const borde = (s) => PM + (losa ? 0 : Math.round(azar2(r, s + 11) * 5) * 2.2 - 4), b0 = borde(0), b1 = borde(1), x0 = Math.max(0, Math.round(cx - b0 * e)), x1 = Math.min(W, Math.round(cx + b1 * e)), or = Math.max(1, Math.round(e * 3));
      // orillas: tierra, agua, losas o nieve
      const cu = Math.max(1, Math.round(2.6 * e)), cr = Math.floor(v / (0.11 * (1 << Math.max(0, n)))), R1 = 0.9, rl = Math.floor(v / R1), al = (R1 * (j + 0.8) * (j + 0.8)) / K, fl = (v / R1 - rl) * al, jl = fl < 1 && n < 3;
      const oB = agua ? 104 + S(v * 0.6) * 10 : 0, oI = oB + S(v * 1.7 + 2) * 14, oD = oB + S(v * 1.7) * 14, onda = agua ? S(v * 2 + t) * 4 : 0, fila = agua ? Math.floor(v / 0.2 + t * 0.7) : 0, parche = Math.floor(v / 0.8);
      const pas = (x) => {
        const u = (x - cx) * iu; d = 0; if (agua) { const au = u < 0 ? -u : u, ori = u < 0 ? oI : oD; if (au > ori) { if (au < ori + 5) { d = lava ? 5 : -2; return C.j; } const w = azar2(Math.floor((u + onda) / (lava ? 6 : 9)), fila); return lava ? agua[w > 0.965 ? 3 : w > 0.8 ? 2 : w > 0.42 ? 1 : 0] : agua[w > 0.94 ? 2 : w > 0.66 ? 1 : 0]; } if (lava && au > ori - 16) d = 3; }
        if (losa) { const q = (u + (rl & 1) * 22 + 4400) / 44, w = q - Math.floor(q); if (jl || (n < 3 && w * 44 * e < 1)) return C.p[2]; const z9 = azar2(Math.floor(q), rl); d = z9 > 0.8 ? 1 : z9 < 0.25 ? -2 : z9 < 0.5 ? -1 : 0; if (n < 2 && (al - fl < 1.5 || w * 44 * e < 2.2)) d += 2; else if (n < 2 && fl < 2.4) d -= 1; return C.p[z9 > 0.93 ? 3 : z9 < 0.3 ? 1 : 0]; }
        const q = azar2(Math.floor(u / (2.7 * (1 << n))), cr); if (q < 0.07) return C.p[2]; if (q > 0.95) { d += 1; return C.p[3]; } if (azar2(Math.floor(u / 26), parche) > 0.55) d -= 1; return C.p[q > 0.5 ? 1 : 0]; };
      const llena = (x, f, T) => { const q = nb + d; if (gk) { let g = (x - cx) * gu + 65536; for (let i = x; i < f; i++, g += gu) B[i0 + i] = T[q + niv[i0 + i] + G[gv | (g & 255)]]; } else for (let i = x; i < f; i++) B[i0 + i] = T[q + niv[i0 + i]]; };
      for (let x = 0; x < x0; x += cu) llena(x, Math.min(x0, x + cu), pas(x + cu / 2));
      for (let x = x1; x < W; x += cu) llena(x, Math.min(W, x + cu), pas(x + cu / 2));
      // el camino
      const LW = tabla ? 999 : 15, des = (r & 1) * 7.5 + azar2(r, 41) * 3, roto = tabla && azar2(r, 77) > 0.94, tono = tabla ? Math.round(azar2(r, 3) * 3) - 2 : 0, gt = tabla ? gu * 0.22 : gu; let g = (x0 - cx) * gt + 65536 + (tabla ? r * 37 : 0);
      for (let x = x0; x < x1; x++, g += gt) {
        const u = (x - cx) * iu; let T, q = nb + niv[i0 + x] + (gk ? G[gv | (g & 255)] : 0);
        if (x - x0 < or || x1 - 1 - x < or) T = C.o; else if (losa) { const au = u < 0 ? -u : u; if (azar2(Math.floor(u / 8) + 70, Math.floor(v / 0.34)) > 0.965) T = C.p[2]; else T = au > 36 && au < 39 ? C.o : C.c[azar2(Math.floor(u / 5), Math.floor(v / 0.16)) > 0.8 ? 1 : 0]; }
        else if (lineaV || roto) T = C.j; else if (tabla) { T = C.c[0]; q += tono + (alto > 4 ? (arr < 1.4 ? 2 : aba < 2.4 ? -2 : 0) : 0); }
        else { const w = (u + des + 600) / LW, qi = Math.floor(w), fw = (w - qi) * LW * e; if (n < 3 && fw < 1) T = C.j; else { const z9 = azar2(qi, r); if (z9 > 0.95) T = C.j, q += 2; else { T = C.c[z9 > 0.72 ? 2 : z9 < 0.22 ? 3 : z9 < 0.5 ? 1 : 0]; q += z9 < 0.4 ? -1 : 0; if (alto > 4) { if (arr < 1.5 || fw < 2.2) q += 2; else if (aba < 2.4 || fw > LW * e - 2) q -= 2; } } } }
        B[i0 + x] = T[q];
      }
    }
    this.sc.getContext('2d').putImageData(this.suelo, 0, 0); this.sucio = false;
  }
  pintaCosas(delante) {
    const { cx, yh, K, W, x, a, eb } = this, PA = 1.9, f0 = Math.floor((this.v + 1.5) / PA), f1 = Math.floor((this.v + LEJOS) / PA), t0 = performance.now(); let gasto = 0;
    for (let f = f1; f >= f0; f--) for (const s of [-1, 1]) for (let c = 7; c >= 0; c--) {
      const h = f * 16 + c * 2 + (s > 0 ? 1 : 0), q = azar2(h, this.i * 97 + 3), z = f * PA + (c & 1) * 0.95 + q * 0.5 - this.v; if (z < 1.35 || z > LEJOS) continue; const cerca = z < Z0 + (this.bicho?.viene ?? 0); if (cerca !== delante) continue; if (this.enCampo && z < 5.4 && c < 2) continue;
      const u = [63, 108, 168, 245, 345, 475, 650, 880][c] + (azar2(h, 5) - 0.5) * (c ? 34 : 10), e0 = (eb * Z0) / z, px = cx + s * u * e0; if (px < -110 * e0 || px > W + 110 * e0) continue; const w = azar2(h, 8), lista = c === 0 ? (w > 0.9 ? a.raros : w > 0.3 ? a.chicos : null) : w > (c < 3 ? 0.42 : 0.3) ? a.grandes : c < 4 ? a.chicos : null; if (!lista) continue; if (a.agua && c > 1 && lista === a.chicos) continue;
      if (z < 2.35 && lista === a.grandes) continue; const k = lista[Math.floor(azar2(h, 21) * lista.length)], o = COSAS[k], v = azar2(h, 34) > 0.5 ? 1 : 0, esc = e0 * (0.86 + azar2(h, 55) * 0.3), n = nivelDe(esc), nf = o.f && n > -9 ? Math.floor(this.t * 9 + h) % o.f : 0; let p = this.cosas.get(`${k}${v}|${n}|${nf}`), r = 1;
      // en movimiento se usa el tamaño vecino, estirado; al detenerse se afina de a uno por cuadro
      if (!p) { let d = 0, otro = null; for (; d < 9 && !otro; d++) for (const g of d ? [n + d, n - d] : [n]) if ((otro = this.cosa(k, v, g, 0, false))) { r = escDe(n - g); break; } const libre = this.prisa || (gasto < 1 && performance.now() - t0 < 5); if (!otro || (libre && (d > 3 || this.prisa || !this.vel))) { if (!otro && gasto > 2 && !this.prisa) continue; gasto++; p = this.cosa(k, v, n, nf, true); r = 1; } else p = otro; }
      const y = yh + K / z; x.drawImage(p.c, Math.round(px - p.ox * r), Math.round(y - p.oy * r), Math.round(p.c.width * r), Math.round(p.c.height * r)); if (o.luz && esc > 0.16) this.halo(px + o.luz[0] * (v ? -1 : 1) * esc, y - o.luz[1] * esc, o.luz[2] * esc * (o.f || k === 'farol' ? 1 : 0.8), o.luz[3], 0.72 + S(this.t * 9 + h) * 0.07 + S(this.t * 23 + h) * 0.04);
    }
  }
  // pares de ojos que miran desde lo oscuro cuando te quedas quieto
  pintaOjos() { if (this.vel > 0.4) return; const { x, W, yh, cx, t } = this; for (let i = 0; i < 6; i++) { const q = (t * 0.13 + azar2(i, 9) * 7) % 1.6, s = i & 1 ? 1 : -1; if (q > 0.62 || (q > 0.3 && q < 0.315) || (q > 0.45 && q < 0.46)) continue; const c = Math.floor(t * 0.13 + azar2(i, 9) * 7), X = Math.round(cx + s * (0.2 + azar2(i, c) * 0.28) * W), Y = Math.round(yh - 4 - azar2(i + 9, c) * 15), g = 2 + (i % 3 === 0 ? 1 : 0); x.globalAlpha = Math.min(1, q * 9, (0.62 - q) * 9) * 0.9; x.fillStyle = this.a.ojos; x.fillRect(X, Y, 1, 1); x.fillRect(X + g, Y, 1, 1); x.globalAlpha = 1; } }
  pintaBruma(i, y, v, k) { const b = this.nieblas[i], x = this.x; x.globalAlpha = k; let p = -(((this.t * v + this.paso * 9) % 256) + 256) % 256; for (; p < this.W; p += 256) x.drawImage(b, Math.round(p), Math.round(y)); x.globalAlpha = 1; }
  // ── Efectos ──
  // el tajo que se ve en el aire
  corta(color, lado, tam = 1, y = this.bicho?.punto(this.bicho.medio)[1] ?? this.yh, tipo = 'espada') { this.cortes.push({ t: 0, color, lado, tam: tam * this.eb, y, tipo }); if (this.cortes.length > 4) this.cortes.shift(); }
  arco(q) { const k = Math.min(2, Math.floor(q.t / 0.055)), id = `${q.color}${q.lado > 0}${k}${q.tam.toFixed(2)}${q.tipo}`; this.arcos ??= new Map(); let c = this.arcos.get(id); if (c) return c; const P = new Pix(Math.ceil(190 * q.tam) + 8, Math.ceil(130 * q.tam) + 8, q.tam, 95 * q.tam + 4, 65 * q.tam + 4), [a0, a1, g] = [[150, 95, 11], [158, 24, 15], [95, 18, 6]][k];
    if (q.tipo === 'baculo') { const R = [14, 25, 34][k]; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; P.f([[Math.cos(a - 0.16) * R * 0.5, S(a - 0.16) * R * 0.5], [Math.cos(a) * R * (i & 1 ? 1 : 1.35), S(a) * R * (i & 1 ? 1 : 1.35)], [Math.cos(a + 0.16) * R * 0.5, S(a + 0.16) * R * 0.5]], brasa(q.color)); } if (k < 2) P.e(0, 0, R * 0.5, R * 0.5, BLANCO); }
    else if (q.tipo === 'dagas') P.g(0, 0, q.lado > 0 ? 38 : -38, () => { const L = [26, 46, 40][k], x0 = [-30, 0, 22][k]; P.f([[x0 - L, 0], [x0, [5, 6, 3][k]], [x0 + L, 0], [x0, -[5, 6, 3][k]]], brasa(q.color)); P.f([[x0 - L * 0.6, 0], [x0, 2], [x0 + L * 0.6, 0], [x0, -2]], BLANCO); });
    else P.g(0, -26, q.lado > 0 ? 16 : -16, () => { const s = (gr, d) => { const A = [], B = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n, w = (a0 + (a1 - a0) * u) * 0.01745, f = S(u * 3.14159) ** 0.7 * gr; A.push([Math.cos(w) * 78, S(w) * (58 + d)]); B.push([Math.cos(w) * (78 - f * 1.3), S(w) * (58 + d - f)]); } return [...A, ...B.reverse()]; }; P.f(s(g, 0), brasa(q.color)); P.f(s(g * 0.5, -1), BLANCO); }, q.lado > 0 ? 1 : -1, 1);
    c = { c: P.lienzo(), ox: P.ox, oy: P.oy }; if (this.arcos.size > 60) this.arcos.clear(); this.arcos.set(id, c); return c; }
  salpica(x, y, color, n, fuerza = 1, { sube = 0, tam = 2, cae = 260, ancho = 6 } = {}) { for (let i = 0; i < n && this.chispas.length < 130; i++) { const a = Math.random() * 6.283, v = (26 + Math.random() * 70) * fuerza; this.chispas.push({ x: x + (Math.random() - 0.5) * ancho * 2, y: y + (Math.random() - 0.5) * ancho, vx: Math.cos(a) * v, vy: S(a) * v * 0.8 - 30 * fuerza - sube, t: 0, d: 0.3 + Math.random() * 0.4, c: Math.random() < 0.25 ? '#fff0d0' : color, s: Math.random() < 0.4 ? tam + 1 : tam, g: cae }); } }
  anillo(x, y, r, g, color) { const c = this.x; c.fillStyle = color; x = Math.round(x); y = Math.round(y); const R = r + g / 2, q = Math.max(0, r - g / 2); for (let i = -Math.ceil(R); i <= R; i++) { const a = R * R - (i + 0.5) ** 2; if (a <= 0) continue; const w = Math.round(Math.sqrt(a)), b = q * q - (i + 0.5) ** 2, n = b > 0 ? Math.round(Math.sqrt(b)) : 0; if (n) { if (w > n) { c.fillRect(x - w, y + i, w - n, 1); c.fillRect(x + n, y + i, w - n, 1); } } else c.fillRect(x - w, y + i, w * 2, 1); } }
  // el aro que se cierra: k va de 1 a 0, z es la parte buena
  pintaAro({ k, z, ya }) { const [x, y] = this.bicho.punto(this.bicho.medio), R = 23, L = 40, a = this.a.acento; this.x.globalAlpha = ya ? 0.85 : 0.5; this.anillo(x, y, R + (z * L) / 2, z * L, a); this.x.globalAlpha = 1; this.anillo(x, y, R, 4, TINTA); this.anillo(x, y, R, 2, '#ffffff'); this.anillo(x, y, R + k * L, 6, TINTA); this.anillo(x, y, R + k * L, ya ? 4 : 3, ya ? '#ffffff' : '#ff4f43'); }
  trae(e) { return (this.bicho = new Figura(this, e)); }
  arma(equipo) { this.manos = equipo ? new Manos(this, equipo) : null; }

  tick(dt, { camina = 0, campamento = false } = {}) {
    this.t += dt; this.enCampo = campamento; this.vel += (camina - this.vel) * Math.min(1, dt * 7); if (this.vel < 0.03) this.vel = 0; if (this.vel) { this.v += this.vel * dt; this.paso += this.vel * dt; this.sucio = true; } this.sacude = Math.max(0, this.sacude - dt * 2.6); this.rojo = Math.max(0, this.rojo - dt * 2);
    for (const p of this.chispas) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.chispas = this.chispas.filter((p) => p.t < p.d); for (const c of this.cortes) c.t += dt; this.cortes = this.cortes.filter((c) => c.t < 0.165);
    const b = this.bicho; if (b) { if (!b.hielo || b.hielo < 0.5) b.t += dt * (b.tiembla > 0 ? 0.3 : 1); b.flash = Math.max(0, b.flash - dt * 6); b.emp = Math.max(0, b.emp - dt * 7); if (b.muere >= 0 && (b.muere += dt * 1.6) > 1.05) this.bicho = null; } this.manos?.tick(dt); this.aguaT = (this.aguaT ?? 0) + dt; if (this.a.agua && this.aguaT > 0.16) { this.aguaT = 0; this.sucio = true; }
  }
  dibuja(aro) {
    const { x, W, H, yh, cx } = this, q = this.sacude * this.sacude * 7, sx = Math.round(S(this.t * 61) * q), sy = Math.round(S(this.t * 47 + 1) * q + Math.abs(S(this.paso * 1.9)) * Math.min(1, this.vel / 3) * 2.4); if (this.sucio && (!this.ahorra || (this.par = !this.par))) this.pintaSuelo(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = this.a.cielo[0]; if (sx || sy) x.fillRect(0, 0, W, H); x.setTransform(1, 0, 0, 1, sx, sy);
    x.drawImage(this.cielo, -4, 0); for (const n of this.nubes) x.drawImage(n.c, Math.round(((n.x * W * 1.3 + this.t * n.v) % (W + 140)) - 130), Math.round(yh * n.y)); x.drawImage(this.atras, -4, 0); const ca = this.castillo(); x.drawImage(ca.c, Math.round(cx - ca.ox), yh + 1 - ca.oy); x.drawImage(this.frente, -4, 0); this.pintaBruma(0, yh - 34, 3.2, 0.85); x.drawImage(this.sc, 0, yh); if (sy > 0) x.drawImage(this.sc, 0, H - yh - 3, W, 3, 0, H - 3, W, 3);
    this.pintaOjos(); this.pintaCosas(false); this.pintaBruma(1, yh - 8, -5, 0.8); if (this.enCampo) this.pintaCampo(); if (this.bicho) this.bicho.pintaEn(x); this.pintaCosas(true); x.drawImage(this.cVin, 0, 0); this.pintaAire();
    for (const c of this.cortes) { const a = this.arco(c); x.drawImage(a.c, Math.round(cx - a.ox), Math.round(c.y - a.oy)); } for (const p of this.chispas) { const s = p.t > p.d * 0.65 ? 1 : p.s; x.fillStyle = p.c; x.fillRect(Math.round(p.x), Math.round(p.y), s, s); } if (aro && this.bicho) this.pintaAro(aro); this.manos?.pintaEn(x); x.setTransform(1, 0, 0, 1, 0, 0); if (this.rojo > 0.02) { x.globalAlpha = Math.min(0.85, this.rojo); x.drawImage(this.cRojo, 0, 0); x.globalAlpha = 1; }
  }
  pintaCampo() { const n = nivelDe(this.eb * 0.98), f = Math.floor(this.t * 10) % 6, y = this.yh + this.D * 1.02, ti = this.cosa('tienda', 0, n, 0, true), ho = this.cosa('hoguera', 0, n, f, true), tx = this.cx - 74 * this.eb; this.sombra(tx, y - 20 * this.eb, 72 * this.eb); this.x.drawImage(ti.c, Math.round(tx - ti.ox), Math.round(y - 20 * this.eb - ti.oy)); this.x.drawImage(ho.c, Math.round(this.cx + 30 * this.eb - ho.ox), Math.round(y - ho.oy)); const fl = S(this.t * 11) * 0.06 + S(this.t * 27) * 0.05; this.halo(this.cx + 30 * this.eb, y - 30 * this.eb, 190 * this.eb, '#d8681c', 0.85 + fl); this.halo(tx, y - 44 * this.eb, 50 * this.eb, '#a8501a', 0.5 + fl); if (Math.random() < 0.12) this.salpica(this.cx + 30 * this.eb, y - 50 * this.eb, '#ffb03a', 1, 0.3, { sube: 40, cae: -30, tam: 1 }); }
  pintaAire() { const { x, W, V, t } = this, m = this.a.aire, n = m === 'nieve' ? 34 : m === 'brasa' ? 26 : 14; x.fillStyle = { polen: '#b8d85a', luz: '#ffb84a', polvo: '#ff8a4a', nieve: '#c8dcee', brasa: '#ff8a2a' }[m]; for (let i = 0; i < n; i++) { const p = this.aire[i], s = 6 + p.f * 14; let px, py; if (m === 'nieve') { px = p.x * W + S(t + i) * 8 - this.paso * 3; py = p.y * V + t * s * 1.6; } else if (m === 'brasa') { px = p.x * W + S(t * 1.3 + i) * 7; py = p.y * V - t * s * 1.5; } else { px = p.x * W + S(t * 0.5 + i) * 16; py = V * (0.3 + p.y * 0.6) + S(t * 0.8 + i * 2) * 9; if (S(t * 1.6 + i * 3) < -0.3) continue; } px = ((px % W) + W) % W; py = ((py % V) + V) % V; const g = p.f > 0.72 ? 2 : 1; x.fillRect(Math.round(px), Math.round(py), g, g); } }
}

// ── Tus manos ──
// cuadros del golpe: [giro, x, y] desde la posición de descanso
const GOLPES = { espada: [[-26, 10, 12], [14, -14, 26], [52, -52, 20], [74, -74, 0], [40, -40, -14], [12, -10, -6]], dagas: [[-14, 8, 4], [12, -34, 34], [18, -46, 44], [8, -18, 14]], baculo: [[-16, 6, 2], [4, -14, 22], [14, -24, 30], [6, -10, 10]] }; GOLPES.hacha = GOLPES.espada;
const DURA = { espada: 0.3, hacha: 0.4, dagas: 0.2, baculo: 0.28 }, DESCANSO = { espada: 3, hacha: -4, dagas: 8, baculo: 0 };
class Manos {
  constructor(M, e) { Object.assign(this, { M, e, tipo: e.arma.tipo, t: 0, lado: 1, g: -1, gk: 0, c: new Map() }); this.esc = 1; this.borra(); }
  borra() { this.c.clear(); this.esc = Math.max(0.72, Math.min(1.3, this.M.eb * (this.M.ancho ? 1.2 : 0.9))); this.pend = [['d', 0], ['e', 0], ...GOLPES[this.tipo].flatMap((_, i) => [['g', i, 1], ['g', i, -1]]), ['d', 1], ['d', 2]]; }
  golpea() { this.t = 1; this.lado *= -1; } cubre() { this.g = 0; }
  // g: cuadro i del golpe hacia un lado · d: descanso · e: escudo
  cuadro(q, i, l = 1) { const k = q + i + l; let c = this.c.get(k); if (c) return c; const E = this.esc; if (q === 'e') { const P = new Pix(Math.ceil(150 * E), Math.ceil(176 * E), E, 92 * E, 60 * E); manoEscudo(P, this.e); c = P; } else { const a = (q === 'd' ? DESCANSO[this.tipo] : DESCANSO[this.tipo] + GOLPES[this.tipo][i][0] * (l > 0 ? 1 : 0.55)), P = this.M.ancho ? new Pix(Math.ceil(390 * E), Math.ceil(330 * E), E, 140 * E, 116 * E) : new Pix(Math.ceil(250 * E), Math.ceil(240 * E), E, 125 * E, 116 * E); P.g(0, 0, a, () => manoArma(P, this.e, i * 0.7 + 0.2)); c = P; } c = { c: c.lienzo(), ox: c.ox, oy: c.oy }; this.c.set(k, c); return c; }
  adelanta() { const p = this.pend.shift(); if (!p) return false; this.cuadro(...p); return true; }
  tick(dt) { this.t = Math.max(0, this.t - dt / DURA[this.tipo]); if (this.g >= 0 && (this.g += dt) > 0.5) this.g = -1; this.gk += ((this.g >= 0 ? 1 : 0) - this.gk) * Math.min(1, dt * 24); }
  pintaEn(x) {
    const { M, esc: E } = this, G = GOLPES[this.tipo], n = this.t > 0 ? Math.min(G.length - 1, Math.floor((1 - this.t) * G.length)) : -1, b = M.paso * 1.9, k = Math.min(1, M.vel / 3), bx = S(b) * 3 * k, by = Math.abs(Math.cos(b)) * 4 * k + S(M.t * 1.7) * 1.2;
    const piso = M.ancho ? M.H - 74 * E : M.V - 52 * E, dx = M.ancho ? 130 * E : Math.min(M.W * 0.33, 82), viva = this.e.arma.rareza > 3 || (this.tipo === 'baculo' && this.e.arma.rareza > 1), l = this.lado;
    const a = n >= 0 ? this.cuadro('g', n, l) : this.cuadro('d', viva ? Math.floor(M.t * 7) % 3 : 0), o = n >= 0 ? G[n] : [0, 0, 0], px = M.cx + dx + (o[1] * (l > 0 ? 1 : 0.7) * (M.ancho ? 1.5 : 1)) * E + bx, py = piso - o[2] * E * (M.ancho ? 1.3 : 1) + by, u = this.gk, s = this.cuadro('e', 0), ex = (M.cx - dx * 1.02) * (1 - u) + (M.cx - 12 * E) * u - bx, ey = (piso + 20 * E) * (1 - u) + (piso - 22 * E) * u + by * 0.8;
    x.drawImage(a.c, Math.round(px - a.ox), Math.round(py - a.oy)); x.drawImage(s.c, Math.round(ex - s.ox), Math.round(ey - s.oy));
  }
}
