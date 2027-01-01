/* Los lienzos marcados hd traen 2 pixeles por unidad: se dibujan con las medidas de siempre */
{ const D = CanvasRenderingContext2D.prototype, di = D.drawImage; D.drawImage = function (im, ...a) { if (!im.hd) return di.call(this, im, ...a); if (a.length === 2) return di.call(this, im, a[0], a[1], im.width / 2, im.height / 2); if (a.length === 8) for (let i = 0; i < 4; i++) a[i] *= 2; return di.call(this, im, ...a); }; }
/* ============================================================
   MÓDULO 5 · PIXEL-ART DE ARMAS (12 familias x 3 etapas x tipos)
   Cada parte se define en el eje del arma (u = largo, v = ancho)
   y se rasteriza en la rejilla de píxeles a cualquier tamaño.
   ============================================================ */
class Raster {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.k = 1; this.grp(w / 2, h / 2, 0); }
  grp(x, y, deg, k = this.k) { const a = deg * Math.PI / 180; this.g = { x, y, c: Math.cos(a), s: Math.sin(a) }; this.k = k; return this; }
  set(x, y, c, al = 255) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, p = rgb(c); this.d[i] = p[0]; this.d[i + 1] = p[1]; this.d[i + 2] = p[2]; this.d[i + 3] = al;
  }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  each(fn) {
    const { x: gx, y: gy, c, s } = this.g, k = this.k;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const dx = x + .5 - gx, dy = y + .5 - gy, col = fn((dx * c - dy * s) / k, (dx * s + dy * c) / k, x, y);
      if (col) this.set(x, y, col);
    }
  }
  at(u, v) { const { x, y, c, s } = this.g, k = this.k; return [Math.floor(x + (u * c + v * s) * k), Math.floor(y + (-u * s + v * c) * k)]; }
  /* tira de u0 a u1 con centro c(u) y semianchos hl/hr */
  strip(u0, u1, c, hl, hr, tone) {
    const F = f => typeof f === 'function' ? f : () => f, C = F(c), L = F(hl), R = F(hr), mn = .55 / this.k;
    this.each((u, v) => { if (u < u0 || u > u1) return; const d = v - C(u), l = Math.max(mn, L(u)), r = Math.max(mn, R(u)); if (d < -l || d > r) return; return typeof tone === 'string' ? tone : tone(u, d, l, r); });
  }
  disc(u, v, ru, rv, tone) { const m = .6 / this.k; ru = Math.max(m, ru); rv = Math.max(m, rv); this.each((a, b) => { const x = (a - u) / ru, y = (b - v) / rv; if (x * x + y * y > 1) return; return typeof tone === 'string' ? tone : tone(x, y, a, b); }); }
  ring(u, v, r0, r1, tone, test) { this.each((a, b) => { const x = a - u, y = b - v, r = Math.hypot(x, y); if (r < r0 || r > r1 || (test && !test(x, y))) return; return typeof tone === 'string' ? tone : tone(x, y, (r - r0) / (r1 - r0)); }); }
  poly(pts, tone) {
    this.each((u, v) => {
      let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [p, q] = pts[j]; if ((b > v) !== (q > v) && u < (p - a) * (v - b) / (q - b) + a) c = !c; }
      if (c) return typeof tone === 'string' ? tone : tone(u, v);
    });
  }
  stamp(rows, u, v, ramp, flip) {
    const [x, y] = this.at(u, v), w = rows[0].length, h = rows.length;
    rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const ch = r[flip ? w - 1 - i : i]; if (ch !== '.') this.set(x + i - (w >> 1), y + j - (h >> 1), ramp[+ch]); } });
  }
  outline(col) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) add.push([x, y]);
    add.forEach(p => this.set(p[0], p[1], col));
  }
  canvas() { const c = mk(this.w, this.h), x = c.getContext('2d'), im = x.createImageData(this.w, this.h); im.data.set(this.d); x.putImageData(im, 0, 0); return c; }
}

/* Adornos elementales: números = tono de la rampa del tipo */
const ORN = {
  forja: ['.1.', '102', '.2.'],
  fuego: ['..2..', '.22..', '.212.', '21112', '21012', '.212.'],
  agua: ['..2..', '..2..', '.212.', '21012', '.222.'],
  natura: ['...33', '.3223', '32123', '31223', '.333.'],
  rayo: ['..11', '.11.', '1111', '..11', '.11.', '.1..'],
  hielo: ['..1..', '.101.', '.012.', '10123', '.123.', '..2..'],
  tierra: ['.12..', '11223', '12233', '.2334'],
  viento: ['.111..', '1...1.', '..1.1.', '.11..1', '....1.'],
  luz: ['..0..', '..1..', '01010', '..1..', '..0..'],
  sombra: ['.2...', '..2..', '.232.', '23.32', '.332.', '..3..'],
  mito: ['..0..', '.010.', '01210', '.010.', '..0..']
};
const HANDLE = {
  cuero: ['#c08a5a', '#8c5a38', '#5a3624'], negro: ['#6a6a80', '#40405a', '#262638'], madera: ['#d0a060', '#9c6c38', '#684422'],
  rojo: ['#d86858', '#9c3438', '#641c28'], azul: ['#7898d8', '#4860a8', '#2c3870'], hueso: ['#f0e4cc', '#c8b498', '#8c785e']
};
const TRIM = [['#c8ccd4', '#8c94a4', '#565e70'], ['#e4ecf8', '#94a8d0', '#54689c'], ['#fff0a0', '#e8b438', '#a06a1c']];

function bladeTone(m, u0, u1) {
  return (u, d, l, r) => {
    const t = (u - u0) / (u1 - u0), R = m.fus && m.b2 ? d < 0 ? m.bl : m.b2 : m.b2 && t + ((Math.floor(u) + Math.floor(d) & 1) * .12) > .56 ? m.b2 : m.bl, e = d < 0 ? -d / l : d / r;
    if (Math.abs(d) < (m.fus ? 1.1 : .75)) return m.fus ? '#ffffff' : R[0];
    if (e > .66) return d < 0 ? R[1] : R[4];
    return d < 0 ? R[2] : R[3];
  };
}
const roundTone = r => (u, d, l, w) => { const e = d / (d < 0 ? l : w); return e < -.25 ? r[0] : e < .45 ? r[1] : r[2]; };
const ballTone = r => (x, y) => { const q = x * .6 - y * .8; return q > .35 ? r[0] : q > -.35 ? r[1] : r[2] || r[1]; };

/* Ojo viviente */
function eye(R, u, v, r, m, shut) {
  R.disc(u, v, r + 1.6, r + 1.6, m.tr[2]); R.disc(u, v, r + .7, r + .7, m.tr[0]);
  if (shut) { R.disc(u, v, r, r, '#120c12'); const [x, y] = R.at(u, v), n = Math.max(1, Math.round(r * R.k * .6)); for (let i = -n; i <= n; i++) R.set(x + i, y, Math.abs(i) < n * .6 ? m.gem[2] : m.gem[3] || m.gem[2]); return; }
  R.disc(u, v, r, r, '#120c12'); R.disc(u, v, r * .82, r * .56, mix(m.gem[4] || m.gem[2], '#120c12', .3)); R.disc(u, v, r * .62, r * .5, m.gem[2]); R.disc(u, v, r * .34, r * .34, m.gem[1]);
  const [x, y] = R.at(u, v), h = Math.max(0, Math.round(r * R.k * .5)); for (let i = -h; i <= h; i++) R.set(x, y + i, '#181020');
}

/* Cada familia dibuja su cuerpo y devuelve anclas para adornos: [u, v] */
const SHAPE = {
  espada(R, m, s, sh) {
    const L = [30, 35, 40][s], w = [4.4, 5.2, 6][s];
    R.strip(-30, -10, 0, 2.2, 2.2, u => (Math.floor(u) % 4 ? m.hd[1] : m.hd[2]));
    const tip = u => u > L - 9 ? w * (L - u) / 9 : s === 2 && u < 4 ? w + 1.6 : w; R.strip(-8, L, 0, tip, tip, bladeTone(m, -8, L));
    if (s) for (let u = 6; u < L - 14; u += 8) R.disc(u, 0, 1.4, 1.4, m.rune);
    R.strip(-10.5, -6.5, 0, [10, 12, 14][s], [10, 12, 14][s], (u, d) => u > -8 ? m.tr[0] : Math.abs(d) > 9 ? m.tr[1] : m.tr[2]);
    if (s) for (const q of [-1, 1]) R.disc(-7 + (s === 2 ? 3 : 0), q * [0, 12, 14][s], 3, 2.6, ballTone(m.tr));
    if (s === 2) for (const q of [-1, 1]) R.poly([[-6, q * 6], [8, q * 15], [2, q * 11], [-6, q * 13]], m.tr[1]);
    R.disc(-31, 0, 3.4, 3.4, ballTone(m.tr)); eye(R, -8, 0, 3.6 + s * .7, m, sh);
    return [[24, -w], [10, w], [16, -w], [2, w + 1], [L - 4, 2], [-31, 0]];
  },
  katana(R, m, s, sh) {
    const L = [33, 38, 42][s], c = u => -((u - 4) * (u - 4)) / 190 + 1, w = [3, 3.6, 4.2][s];
    R.strip(-34, -9, c, 2, 2, u => (Math.floor((u + 40) / 2.4) & 1 ? m.hd[0] : m.hd[1]));
    const tp = u => u > L - 7 ? w * (L - u) / 7 : w, T = bladeTone(m, -7, L);
    R.strip(-7, L, c, tp, u => u > L - 3 ? .6 : w, (u, d, l, r) => d > r * .2 && d < r * .75 && (Math.floor(u / 2) & 1) ? m.rune : T(u, d, l, r));
    R.disc(-8, c(-8), 2.2, 6.4 + s, ballTone(m.tr));
    const cz = c(-35); if (s) { R.poly([[-33, cz], [-39, cz + 7], [-32, cz + 13], [-34, cz + 6], [-30, cz + 1]], m.b2 ? m.b2[2] : m.hd[0]); }
    if (s === 2) R.poly([[-34, cz], [-42, cz + 3], [-42, cz + 13], [-38, cz + 6]], m.bl[2]);
    if (s) R.strip(-38, -33, c, 2.6, 2.6, m.tr[1]);
    eye(R, -8, c(-8), 3.2 + s * .6, m, sh);
    return [[26, c(26) - w], [12, 5], [4, -w], [20, c(20) + w], [L - 4, c(L) - 1], [-2, 5]];
  },
  dagas(R, m, s, sh) {
    const base = { ...R.g }, k = R.k, H = R.w; const out = [];
    for (const [dx, a, q] of R.mano ? [[0, 0, 0]] : [[-.13, 68, 0], [.13, 22, 1]]) {
      if (!R.mano) R.grp(H / 2 + dx * H, H / 2 - dx * H * .3 + H * .06, q ? a : a, k);
      const L = [22, 25, 28][s], w = [3.6, 4.2, 4.6][s], cv = u => (q ? 1 : -1) * u * u / 170 * (s ? 1 : .4);
      R.strip(-24, -8, 0, 1.9, 1.9, u => (Math.floor(u) % 3 ? m.hd[1] : m.hd[2]));
      const tp = u => u > L - 9 ? w * (L - u) / 9 : w; R.strip(-6, L, cv, tp, tp, bladeTone(q ? { ...m, bl: m.b2 || m.bl, b2: null } : m.fus && R.mano ? m : { ...m, b2: null }, -6, L));
      if (s === 2) R.poly([[2, 3.5 * (q ? 1 : -1)], [-6, 11 * (q ? 1 : -1)], [-6, 3 * (q ? 1 : -1)]], m.tr[1]);
      R.strip(-8, -5, 0, 6.5 + s, 6.5 + s, u => u > -6.5 ? m.tr[0] : m.tr[2]); R.disc(-25, 0, 2.6, 2.6, ballTone(m.tr));
      eye(R, -6.5, 0, 2.6 + s * .4, m, sh);
      const p = R.at(14, 0), p2 = R.at(L - 4, 2); out.push(p, p2, R.at(4, -4));
    }
    R.g = base; return out.map(p => ({ px: p }));
  },
  guadana(R, m, s, sh) {
    R.strip(-42, 26, u => Math.sin((u + 42) / 22) * 1.4, 1.9, 1.9, u => ((Math.floor((u + 50) / 9) & 1) && s ? m.tr[1] : Math.floor(u) % 5 ? m.hd[1] : m.hd[2]));
    const r = [21, 25, 29][s], T = m.bl, T2 = m.b2 || m.bl, cu = 26 - r + 4, cv = -2;
    R.each((u, v) => {
      const x = u - cu, y = v - cv, d1 = Math.hypot(x, y), d2 = Math.hypot(x + r * .34, y + r * .12); if (d1 > r || d2 < r * .94 || y > 6 || y < -r) return;
      const e = (r - d1) / (r * .4), P = y < -r * .55 ? T2 : T; return e < .16 ? P[0] : e < .42 ? P[1] : e < .7 ? P[2] : P[3];
    });
    if (s === 2) R.poly([[22, 2], [38, 6], [26, 14], [28, 7], [18, 6]], (u, v) => v > 8 ? T2[2] : T2[1]);
    if (s) R.poly([[-2, 1], [4, 8], [-4, 5]], m.tr[1]);
    R.disc(-42, 0, 3, 3, ballTone(m.tr)); eye(R, 23, 1, 3.8 + s * .7, m, sh);
    return [[cu + 4, -r + 4], [cu + r * .8, -r * .62], [30, -8], [cu - 2, -r + 6], [8, 3], [-10, -3]];
  },
  hacha(R, m, s, sh) {
    R.strip(-40, 32, 0, 2.1, 2.1, u => (u < -20 && Math.floor(u) % 4 === 0 ? m.hd[2] : Math.floor(u) % 9 === 0 ? m.hd[2] : m.hd[1])); 
    const head = (q, k, P) => R.each((u, v) => {
      const y = v * q, x = u - 18; if (y < 1 || y > 22 * k) return; const h = 5 + y * y / (30 * k), ed = 22 * k - x * x / 28; if (Math.abs(x) > h * k + 1 || y > ed) return;
      const e = ed - y; return e < 1.5 ? P[0] : e < 4 ? P[1] : x > 2 ? P[2] : x > -6 ? P[2] : P[3];
    });
    head(-1, [.82, 1, 1.08][s], m.bl); if (s) head(1, s === 2 ? 1.02 : .55, m.b2 || m.bl);
    if (s === 2) R.poly([[30, -3], [42, 0], [30, 3]], m.tr[0]);
    R.strip(11, 26, 0, 3.4, 3.4, roundTone(m.tr)); R.disc(-40, 0, 3, 3, ballTone(m.tr)); eye(R, 18, 0, 3.8 + s * .7, m, sh);
    return [[20, -19], [8, -14], [30, -12], [16, s ? 16 : 5], [30, s === 2 ? 14 : 4], [-6, 3]];
  },
  mazo(R, m, s, sh) {
    R.strip(-40, 14, 0, 2.3, 2.3, u => (u < -18 && (Math.floor(u / 2) & 1) ? m.hd[0] : m.hd[1]));
    const h = [12, 14, 16][s], a = 12, b = [30, 34, 36][s], P2 = m.b2 || m.bl;
    R.strip(a, b, 0, h, h, (u, d) => { const P = d > 0 ? P2 : m.bl, x = (u - a) / (b - a); if (Math.abs(d) > h - 4) return x > .7 ? m.tr[0] : x > .3 ? m.tr[1] : m.tr[2]; return x > .82 ? P[0] : x > .55 ? P[1] : x > .25 ? P[2] : P[3]; });
    if (s) for (const q of [-1, 1]) R.poly([[a + 4, q * h], [(a + b) / 2, q * (h + 5 + s * 2)], [b - 4, q * h]], q > 0 ? P2[1] : m.bl[1]);
    if (s === 2) for (const v of [-9, 0, 9]) R.poly([[b, v - 3], [b + 7, v], [b, v + 3]], m.tr[0]);
    R.strip(8, 12, 0, 4, 4, m.tr[2]); R.disc(-40, 0, 3.4, 3.4, ballTone(m.tr)); eye(R, (a + b) / 2, 0, 4.6 + s * .8, m, sh);
    return [[b - 2, -h + 2], [a + 2, h], [b - 2, h - 2], [a, -h], [b + 3, 0], [-10, 3]];
  },
  mandoble(R, m, s, sh) {
    const L = [38, 41, 44][s], w = [7, 8.4, 9.6][s];
    R.strip(-40, -12, 0, 2.2, 2.2, u => (Math.floor((u + 50) / 3) & 1 ? m.hd[1] : m.hd[0]));
    const tp = u => u > L - 12 ? w * (L - u) / 12 : (s && Math.floor(u) % 11 < 2 && u < 24 ? w - 1.6 : w); R.strip(-9, L, 0, tp, tp, bladeTone(m, -9, L));
    R.strip(-6, L - 16, 0, 1.5, 1.5, u => (Math.floor(u / 3) & 1 ? m.rune : m.bl[4]));
    R.strip(-13, -8, 0, 13 + s, 13 + s, (u, d) => u > -10 ? m.tr[0] : m.tr[2]);
    if (s) for (const q of [-1, 1]) R.poly([[-11, q * 12], [-1, q * 17], [-14, q * 18]], m.tr[1]);
    if (s === 2) for (const q of [-1, 1]) R.poly([[4, q * 8], [12, q * 15], [14, q * 8]], q < 0 ? m.bl[1] : m.bl[3]);
    R.disc(-41, 0, 3.8, 3.8, ballTone(m.tr)); eye(R, -10, 0, 4.4 + s * .7, m, sh);
    return [[26, -w], [14, w], [6, -w], [30, w - 1], [L - 5, 0], [-2, w]];
  },
  guanteletes(R, m, s, sh) {
    const H = R.w, k = R.k, out = [], sc = [.95, 1, 1.02][s];
    for (const q of R.mano ? [0] : [0, 1]) {
      const P = q ? m.b2 || m.bl : m.bl, N = m.fus && R.mano ? m.b2 : P; if (!R.mano) R.grp(H * (q ? .69 : .31), H * (q ? .43 : .6), q ? 58 : 72, k * sc);
      R.strip(-22, -4, 0, u => 6 + (-u - 4) * .26, u => 6 + (-u - 4) * .26, (u, d, l) => (Math.floor(u) === -21 || Math.floor(u) === -5 ? m.tr[0] : d < -l * .3 ? m.hd[0] : d < l * .4 ? m.hd[1] : m.hd[2]));
      R.disc(4, 0, 11, 10.5, (x, y) => { const z = x * .6 - y * .8; return z > .62 ? P[0] : z > .25 ? P[1] : z > -.35 ? P[2] : P[3]; });
      for (let i = -1; i < 3; i++) { R.disc(13, -8.2 + (i + 1) * 5.4, 4, 2.8, ballTone([N[1], N[2], N[3]])); if (s) R.poly([[15, -10.4 + (i + 1) * 5.4], [15 + 4 + s * 3, -8.2 + (i + 1) * 5.4], [15, -6 + (i + 1) * 5.4]], m.tr[0]); }
      R.disc(5, 9.5, 5, 3.4, ballTone([N[1], N[2], N[4]])); if (s === 2) R.poly([[-14, -9], [-26, -17], [-22, -7]], m.tr[1]);
      eye(R, 3, -1, 3.6 + s * .5, m, sh); out.push(R.at(12, -9), R.at(-16, 9), R.at(16, 4));
    }
    R.k = k; return out.map(p => ({ px: p }));
  },
  lanza(R, m, s, sh) {
    R.strip(-44, 22, 0, 1.7, 1.7, u => (s && Math.floor((u + 60) / 12) % 3 === 0 ? m.tr[1] : Math.floor(u) % 6 ? m.hd[1] : m.hd[2]));
    const L = [40, 42, 44][s], w = [5, 5.6, 6.6][s], f = u => u < 26 ? w * (u - 17) / 9 : w * (L - u) / (L - 26); R.strip(18, L, 0, f, f, bladeTone(m, 14, L));
    if (s === 1) { R.poly([[12, -2], [6, -13], [16, -16], [26, -12], [20, -2]], (u, v) => v < -12 ? m.bl[0] : v < -8 ? m.bl[1] : m.bl[2]); R.poly([[13, 2], [16, 11], [19, 2]], m.bl[3]); }
    if (s === 2) for (const q of [-1, 1]) R.poly([[12, q * 2], [22, q * 13], [36, q * 15], [26, q * 8], [20, q * 2]], (u, v) => { const P = q > 0 ? m.b2 || m.bl : m.bl; return Math.abs(v) > 11 ? P[0] : P[2]; });
    if (s) R.poly([[8, 1], [-2, 12], [-6, 6], [-14, 13], [-6, 2]], m.b2 ? m.b2[2] : m.hd[0]);
    R.strip(10, 16, 0, 3, 3, roundTone(m.tr)); R.disc(-44, 0, 2.4, 2.4, ballTone(m.tr)); eye(R, 14, 0, 3.3 + s * .6, m, sh);
    return [[32, -w], [28, w], [L - 5, 1], [6, 3], [18, -8], [-8, -3]];
  },
  escudo(R, m, s, sh) {
    const H = R.w; if (!R.mano) R.grp(H / 2, H / 2, 90, R.k); const P = m.bl, Q = m.b2 || m.bl;
    if (s === 0) {
      R.disc(0, 0, 24, 24, m.tr[2]); R.disc(0, 0, 23, 23, (x, y) => x * .6 - y * .8 > 0 ? m.tr[0] : m.tr[1]);
      R.disc(0, 0, 18.5, 18.5, (x, y, u, v) => { const z = x * .6 - y * .8; return Math.abs(u) < 1.4 || Math.abs(v) < 1.4 ? P[4] : z > .5 ? P[1] : z > -.3 ? P[2] : P[3]; });
      for (let i = 0; i < 8; i++) R.disc(20.6 * Math.cos(i * .785), 20.6 * Math.sin(i * .785), 1.5, 1.5, m.tr[0]);
    } else {
      const top = s === 1 ? 27 : 27, hw = u => u > 10 ? 20 : u > -8 ? 20 : 20 * Math.sqrt(Math.max(0, (u + 31) / 23));
      if (s === 2) for (const q of [-1, 1]) for (let i = 0; i < 4; i++) R.poly([[16 - i * 7, q * 16], [30 - i * 9, q * (33 - i * 2.4)], [21 - i * 9, q * (29 - i * 2)], [6 - i * 7, q * 16]], i & 1 ? m.tr[1] : m.tr[0]);
      R.strip(-31, top, 0, hw, hw, (u, d) => d < 0 ? m.tr[0] : m.tr[1]);
      const h2 = u => Math.max(0, hw(u - 1.6) - 3.4); R.strip(-26, top - 3.4, 0, h2, h2, (u, d, l) => { const p = d > 0 ? Q : P; return Math.abs(d) < 1 ? p[0] : Math.abs(Math.abs(d) - (u + 30) * .28) < 1 ? m.rune : d < -l * .55 ? p[1] : d < l * .5 ? p[2] : p[3]; });
      if (s === 2) { R.poly([[26, -7], [38, 0], [26, 7]], m.tr[0]); R.poly([[26, -18], [34, -14], [26, -9]], m.tr[1]); R.poly([[26, 9], [34, 14], [26, 18]], m.tr[1]); }
    }
    R.disc(2, 0, 9 + s, 9 + s, ballTone(m.tr)); eye(R, 2, 0, 6 + s, m, sh);
    if (!sh) { const [x, y] = R.at(-14, 0), n = Math.round(5 * R.k); for (let i = -n; i <= n; i++) R.set(x + i, y + (Math.abs(i) > n - 2 ? -1 : 0), m.o); }
    return [[18, -14], [-14, 13], [16, 15], [-16, -12], [26, 0], [-25, 2]];
  },
  arco(R, m, s, sh) {
    const r = [27, 29, 32][s], P = m.bl, Q = m.b2 || m.bl;
    const lim = s === 2 ? 27 : 24;
    R.each((u, v) => { const x = u + r * .55; if (Math.abs(v) > lim) return; const cu = Math.sqrt(Math.max(0, r * r - v * v)) - r * .55, d = u - cu, w = (s === 2 ? 3.6 : 3) - Math.abs(v) / 18; if (Math.abs(d) > w) return; const p = v > 0 ? Q : P; return d > w * .35 ? p[0] : d > -w * .4 ? p[2] : p[4]; });
    const e = Math.sqrt(r * r - lim * lim) - r * .55; for (const q of [-1, 1]) { R.disc(e, q * lim, 2.6 + s * .5, 2.6 + s * .5, ballTone(m.tr)); if (s) R.poly([[e, q * lim], [e + 9 + s * 2, q * (lim + 3)], [e + 2, q * (lim - 7)]], q > 0 ? Q[1] : P[1]); }
    R.each((u, v) => { if (Math.abs(v) > lim) return; const x = e - (lim - Math.abs(v)) * .42; return Math.abs(u - x) < .62 / R.k ? '#f8f4e0' : null; });
    const bk = e - lim * .42; if (s === 1) R.strip(-40, r * .45, 0, 3.4, 3.4, (u, d) => d < -1 ? m.hd[0] : d < 1.4 ? m.hd[1] : m.hd[2]);
    R.strip(bk, 34, 0, 1.1, 1.1, u => (Math.floor(u) & 3 ? m.hd[0] : m.hd[2])); R.poly([[33, -4.4], [43, 0], [33, 4.4]], (u, v) => v < 0 ? P[0] : P[2]); R.poly([[bk, -1], [bk - 6, -4], [bk - 1, 0], [bk - 6, 4], [bk, 1]], Q[1]);
    eye(R, r * .45, 0, 3.8 + s * .6, m, sh);
    return [[12, -16], [12, 16], [4, -22], [4, 22], [38, 0], [16, 8]];
  },
  baston(R, m, s, sh) {
    R.strip(-43, 16, u => Math.sin(u / 9) * (s ? .7 : 1.5), 2, 2, u => (s && Math.floor((u + 60) / 10) % 3 === 0 ? m.tr[1] : Math.floor(u) % 5 ? m.hd[1] : m.hd[2]));
    const P = m.bl, Q = m.b2 || m.bl, r = [8.5, 9.6, 10.8][s];
    if (s === 0) for (const q of [-1, 1]) R.poly([[12, q * 1], [22, q * 11], [34, q * 9], [25, q * 8], [18, q * 1]], q < 0 ? m.hd[0] : m.hd[2]);
    if (s === 1) R.ring(25, 0, 12, 15, (x, y) => (x - y > 0 ? m.tr[0] : m.tr[1]), (x, y) => x < 9);
    if (s === 2) { R.ring(25, 0, 14, 17, (x, y) => (x - y > 0 ? m.tr[0] : m.tr[1]), (x, y) => Math.abs(y) > 4 || x < 0); for (const q of [-1, 1]) R.poly([[20, q * 15], [42, q * 20], [32, q * 15], [36, q * 11]], q < 0 ? P[1] : Q[1]); R.poly([[40, -3], [47, 0], [40, 3]], m.tr[0]); }
    R.disc(25, 0, r, r, (x, y) => { const z = x * .6 - y * .8, p = y > .1 ? Q : P; return z > .6 ? p[0] : z > .1 ? p[1] : z > -.5 ? p[2] : p[3]; });
    R.strip(12, 17, 0, 4, 4, roundTone(m.tr)); if (s) R.poly([[8, 1], [-2, 9], [-10, 6], [0, 2]], Q[2]); R.disc(-43, 0, 2.6, 2.6, ballTone(m.tr));
    eye(R, 25, 0, 4.2 + s * .5, m, sh);
    return [[34, -10], [16, 12], [36, 9], [14, -12], [2, 4], [-12, -4]];
  }
};
const HAND_OF = { espada: 'cuero', katana: 'rojo', dagas: 'negro', guadana: 'negro', hacha: 'madera', mazo: 'madera', mandoble: 'azul', guanteletes: 'cuero', lanza: 'madera', escudo: 'cuero', arco: 'madera', baston: 'madera' };
function matiz(w) {
  if (w.ley) return { ...LEY_M[w.ley], ley: 1 };
  const T = TYPES[w.t[0]], T2 = w.t[1] ? TYPES[w.t[1]] : null;
  /* hojas de acero teñido por su elemento: el color vivo queda para el filo, las runas y el ojo */
  const AC = ['#eef0ee', '#a8aeb8', '#6a707e', '#3e424e', '#20222a'], hoja = r => r.map((c, i) => mix(apaga(c, .98, [.98, .86, .76, .68, .6][i]), AC[i], .22)), viejo = r => r.map(c => apaga(c, .62, .72));
  const m = { bl: hoja(T.r), b2: T2 ? hoja(T2.r) : null, hd: viejo(HANDLE[HAND_OF[w.f]]), tr: viejo(w.relic ? TRIM[2] : TRIM[w.st]), o: T.o, rune: T2 ? T2.r[1] : w.t[0] === 'forja' ? T.r[3] : T.r[1], gem: w.t[0] === 'forja' ? ['#fff', '#ffb0a0', '#d84838'] : T.r };
  if (w.t[0] === 'forja' && T2) m.gem = T2.r;
  /* dos almas: un elemento por filo, costura de luz y guarnición de oro oscuro */
  if (w.fus) { m.fus = 1; m.tr = ['#ffe9a8', '#c89038', '#5c3a1c']; m.hd = ['#5a4a6a', '#352a44', '#1c1628']; m.gem = ['#ffffff', T.r[1], T2.r[2], T2.r[3], T2.r[4]]; }
  if (w.fus > 1) { const [, , C, D] = w.t; m.b3 = hoja(TYPES[C].r); m.b4 = D ? hoja(TYPES[D].r) : m.b2; m.tr = ['#ffffff', '#e8c860', '#7c4a1c']; m.hd = ['#8c7ca0', '#4c3c60', '#1c1428']; }
  return m;
}
/* halo de las armas de dos almas: por fuera del contorno, cada lado con el color de su elemento */
function halo2(R, w) {
  if (!w.fus && !w.ley) return; const { w: W, h: H, d } = R, C = w.t.map(t => rgb(TYPES[t].r[1])), cu = C.length > 2, l = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] === 255; let n = 0, sx = 0, sy = 0; const P = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (l(x, y)) { n++; sx += x; sy += y; } else if (l(x - 1, y) || l(x + 1, y) || l(x, y - 1) || l(x, y + 1)) P.push([x, y]); } sx /= n; sy /= n;
  const a = R.eje ?? Math.PI / 4, c = Math.cos(a), s = Math.sin(a); for (const [x, y] of P) { const q = C[((x - sx) * s + (y - sy) * c > 0 ? 1 : 0) + (cu && (x - sx) * c - (y - sy) * s > 0 ? 2 : 0)] || C[1], i = (y * W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 200; }
}
function adornos(R, w, an) {
  const T2 = w.t[1];
  an.slice(0, [2, 4, 6][w.st]).forEach((a, i) => {
    const t = w.fus > 1 ? w.t[i % w.t.length] : w.ley ? T2 : T2 && i & 1 ? w.t[1] : w.t[0]; if (t === 'forja' || w.ley && i > 2) return;
    const p = a.px || R.at(a[0], a[1]), rows = ORN[t], ww = rows[0].length, hh = rows.length;
    rows.forEach((r, j) => { for (let x = 0; x < ww; x++) { const ch = r[i & 1 ? ww - 1 - x : x]; if (ch !== '.') R.set(p[0] + x - (ww >> 1), p[1] + j - (hh >> 1), TYPES[t].r[+ch]); } });
  });
}
const _ws = new Map();
/* Devuelve el canvas del arma. Apunta arriba-derecha; el bando rival se dibuja espejado. */
/* Profundidad del arma: cada parte recibe su propia escala de luz (arriba a la izquierda, cálida) a sombra (violeta), en escalones */
function volumen(R, L = 13) {
  const { w, h, d } = R, N = w * h, l = new Float32Array(N).fill(-1), A = new Float32Array(N), B = new Float32Array(N), T = new Float32Array(N); for (let n = 0; n < N; n++) if (d[n * 4 + 3]) l[n] = d[n * 4] * .3 + d[n * 4 + 1] * .59 + d[n * 4 + 2] * .11;
  const une = (n, m) => l[m] >= 0 && Math.abs(l[n] - l[m]) + Math.abs(d[n * 4] - d[m * 4]) * .4 + Math.abs(d[n * 4 + 2] - d[m * 4 + 2]) * .4 < 95;
  for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) { const n = j * w + i; if (l[n] >= 0) A[n] = Math.min(L, 1 + .6 * (une(n, n - w - 1) ? A[n - w - 1] : 0) + .4 * (une(n, n - w) ? A[n - w] : 0)); }
  for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i >= 0; i--) { const n = j * w + i; if (l[n] >= 0) B[n] = Math.min(L, 1 + .6 * (une(n, n + w + 1) ? B[n + w + 1] : 0) + .4 * (une(n, n + w) ? B[n + w] : 0)); }
  for (let n = 0; n < N; n++) if (l[n] >= 0) T[n] = A[n] / (A[n] + B[n]); const s = T.slice();
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i; if (l[n] < 0) continue; let v = 0, c = 0; for (const m of [n, n - 1, n + 1, n - w, n + w]) if (l[m] >= 0) { v += s[m]; c++; } const q = Math.round((v / c - .5) * 9) / 9, f = q > 0 ? q * (l[n] > 225 ? .3 : .92) : -q * .44, z = q > 0 ? [16, 12, 34] : [255, 246, 205], k = n * 4; for (let e = 0; e < 3; e++) d[k + e] += (z[e] - d[k + e]) * f; }
}
function weaponSprite(w, size = 64, shut = false) {
  const key = [w.f, w.t.join('+'), w.st, w.relic ? 1 : 0, w.fus || 0, w.ley || '', size, shut ? 1 : 0].join('|'); let c = _ws.get(key); if (c) return c;
  const T = TYPES[w.t[0]], q = size * 2, R = new Raster(q, q), sc = [.82, .88, .92][w.st], sh = { hacha: 3, mazo: 3.4, baston: 2.6, guadana: 1.6, mandoble: 1, katana: 1 }[w.f] || 0;
  const m = matiz(w);
  R.grp(q / 2 - sh * q / 64, q / 2 + sh * q / 64, 45, q / 64 * sc * (size < 40 ? 1.02 : 1));
  const an = dibujaArma(w)(R, m, w.st, shut); cuatroAlmas(R, m, Math.PI / 4);
  if (size >= 40) adornos(R, w, an);
  volumen(R); R.outline(T.o); if (size >= 40) halo2(R, w); c = R.canvas(); c.hd = 1; _ws.set(key, c); return c;
}
/* Silueta de un color (parpadeos y evolución) */
const _sil = new WeakMap();
function silhouette(c, col) {
  let m = _sil.get(c); if (!m) _sil.set(c, m = {}); if (m[col]) return m[col];
  const o = mk(c.width, c.height), x = o.getContext('2d'); o.hd = c.hd; x.drawImage(c, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, o.width, o.height); return m[col] = o;
}
function drawFlip(cx, img, x, y, flip) { if (!flip) return cx.drawImage(img, par(x), par(y)); cx.save(); cx.translate(par(x) + img.width / (img.hd ? 2 : 1), par(y)); cx.scale(-1, 1); cx.drawImage(img, 0, 0); cx.restore(); }
