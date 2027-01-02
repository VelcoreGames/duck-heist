/* ============================================================
   MÓDULO 35 · RELIEVE: piezas esculpidas que el juego ilumina.
   Cada pieza guarda hacia dónde mira su superficie, sus huecos y su
   material (arte/modelos.glsl → arte/piezas.webp). Aquí se giran, se
   escalan, se alumbran y se les pone el color de cada personaje.
   ============================================================ */
const Arte = {
  listo: false, d: null, an: 0, alto: 0, p: {},
  async carga() { const i = new Image(); i.src = 'data:image/webp;base64,' + ARTE_IMG; await i.decode(); const c = mk(i.width, i.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); this.d = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer); this.an = i.width; this.alto = ARTE_IDX.alto; this.p = ARTE_IDX.p; this.listo = true; }
};
/* rampas de 9 tonos, del fondo al brillo */
const _r9 = new Map(), tono9 = C => { const k = C.join(); let r = _r9.get(k); if (r) return r; r = Uint32Array.from({ length: 9 }, (_, i) => { const t = i / 8 * (C.length - 1), a = Math.min(C.length - 2, t | 0); return u32(mix(C[a], C[a + 1], t - a)); }); _r9.set(k, r); return r; };
const de5 = R => tono9([mix(R[4], '#08060e', .55), R[4], R[3], mix(R[2], R[3], .25), mix(R[1], R[2], .4), R[0], mix(R[0], '#fffaf0', .55)]);
const M9 = {
  1: ['#0b0c16', '#1c2234', '#34405a', '#5a6a86', '#8c9cb0', '#c4d0d4', '#fbfdf2'], 2: ['#160c12', '#3a1e18', '#6c3c1c', '#a46824', '#d49a3c', '#f4cc70', '#fff6cc'], 4: ['#100a0e', '#24161a', '#40281f', '#64402c', '#8c5f3e', '#b48858', '#dcb484'], 7: ['#0e0c12', '#241f26', '#443a3c', '#6c5c54', '#98846c', '#c4b08c', '#ece0b8'],
  9: ['#140e16', '#342830', '#62504c', '#94806c', '#c4b090', '#e8d8b4', '#fffbe4'], 10: ['#a02818', '#e85820', '#ff8c28', '#ffc048', '#ffe888', '#fffce0'], 16: ['#06060e', '#10101c', '#1e2030', '#343848', '#545c6c', '#848e98', '#c8d0cc'], 18: ['#0c2c50', '#1868a0', '#38b0e0', '#a0f0ff', '#ffffff']
};
const LUCE = [1, 2, 11, 16, 18, 19].reduce((a, m) => a | 1 << m, 0), ARDE = 1 << 10 | 1 << 13;
const BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
/* luces: la principal arriba a la izquierda y un fuego cálido que llega de la derecha, por atrás */
const LUZ = { a: [-.42, .66, .62], b: [.84, .18, .1], ka: .80, kb: .80, am: .17 };
{ const n = v => { const l = Math.hypot(...v); return v.map(x => x / l); }; LUZ.a = n(LUZ.a); LUZ.b = n(LUZ.b); LUZ.ha = n([LUZ.a[0], LUZ.a[1], LUZ.a[2] + 1]); LUZ.hb = n([LUZ.b[0], LUZ.b[1], LUZ.b[2] + 1]); }
let ESPEJO = 1;   // −1 mientras se pinta a alguien volteado: así la luz cae siempre del mismo lado
class Relieve {
  constructor(w, h, k, ox, oy) { w = Math.ceil(w * k); h = Math.ceil(h * k); this.w = w; this.h = h; this.k = k; this.ox = Math.round(ox * k); this.oy = Math.round(oy * k); const n = w * h; this.m = new Uint8Array(n); this.nx = new Int8Array(n); this.ny = new Int8Array(n); this.q = new Uint8Array(n); this.g = new Uint8Array(n); }
  /* estampa una pieza en (x, y) unidades, girada a grados; v = −1 la voltea de arriba abajo; osc la aleja, g separa grupos de color, s la escala */
  pon(id, x = 0, y = 0, a = 0, { osc = 1, g = 0, s = 1, v: V = 1 } = {}) {
    const P = Arte.p[id]; if (!P) return this; const [px, py, pw, ph, ax, ay] = P, { w, h } = this, e = 2 / (this.k * s), c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180), X0 = this.ox + x * this.k, Y0 = this.oy + y * this.k, D = Arte.d, AN = Arte.an, AL = Arte.alto * AN;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let [u, v] of [[-ax, -ay], [pw - ax, -ay], [-ax, ph - ay], [pw - ax, ph - ay]]) { v *= V; const X = X0 + (u * c + v * n) / e, Y = Y0 + (-u * n + v * c) / e; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w - 1, Math.ceil(x1)); y1 = Math.min(h - 1, Math.ceil(y1)); const puesto = [];
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      let m0 = 0, n0 = 0, m1 = 0, n1 = 0, sx = 0, sy = 0, sq = 0, tx = 0, ty = 0, tq = 0;
      for (let t = 0; t < 4; t++) { const dx = (i + (t & 1 ? .75 : .25) - X0) * e, dy = (j + (t & 2 ? .75 : .25) - Y0) * e, u = Math.floor(dx * c - dy * n + ax), v = Math.floor((dx * n + dy * c) * V + ay); if (u < 0 || v < 0 || u >= pw || v >= ph) continue; const z = (py + v) * AN + px + u, m = (D[AL + z] & 255) >> 3; if (!m) continue; const r = D[z], X = (r & 255) - 127.5, Y = (r >> 8 & 255) - 127.5, Q = r >> 16 & 255; if (!m0 || m === m0) { m0 = m; n0++; sx += X; sy += Y; sq += Q; } else { m1 = m; n1++; tx += X; ty += Y; tq += Q; } }
      if (n0 + n1 < 2) continue; if (n1 > n0) { m0 = m1; n0 = n1; sx = tx; sy = ty; sq = tq; } const o = j * w + i; sx /= n0; sy /= n0 * V; this.m[o] = m0; this.nx[o] = Math.round(sx * c - sy * n); this.ny[o] = Math.round(sx * n + sy * c); this.q[o] = sq / n0 * osc; this.g[o] = g; puesto.push(o);
    }
    /* línea oscura donde una pieza tapa a otra */
    if (puesto.length) { const S = new Uint8Array(w * h); for (const o of puesto) S[o] = 1; for (const o of puesto) for (const d of [1, -1, w, -w]) { const z = o + d; if (z >= 0 && z < S.length && !S[z] && this.m[z]) { this.q[z] *= .3; S[z] = 2; } } }
    return this;
  }
  /* brazo entero: del hombro al codo y del codo a la mano, con su hombrera */
  brazo(T, sx, sy, ex, ey, hx, hy, a, b, hom, sin, o) { const y = sin ? 0 : -3; this.ox = Math.round((56 - sx) * this.k); this.oy = Math.round((52 - sy) * this.k); this.pon('a' + T, sx, sy + y, a, { ...o, s: 1.02 }).pon('b' + T, ex, ey, b, { ...o, s: 1.02 }); return sin || !hom ? this : this.pon(hom, 0, 0, 0, o); }
  /* alumbra, pone color, limpia píxeles sueltos y cierra con contorno */
  canvas(C, { linea = LINEA, ojos = 1, ex = 1, filo = 1 } = {}) {
    const { w, h, m, nx, ny, q, g } = this, n = w * h, I = new Int8Array(n), W = new Uint8Array(n), c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), O = new Uint32Array(im.data.buffer), { a, b, ha, hb } = LUZ, es = ESPEJO;
    for (let o = 0; o < n; o++) {
      const M = m[o]; if (!M) continue; const X = nx[o] / 127.5 * es, Y = ny[o] / 127.5, Z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y)), A = q[o] / 223, me = LUCE >> M & 1, sp = me ? 1.9 : M === 5 || M === 6 ? .36 : .10, po = me ? 26 : 10, di = me ? .52 : M === 5 ? 1.15 : .84, s = Math.min(1, A * 1.35);
      const d1 = Math.max(0, X * a[0] + Y * a[1] + Z * a[2]), d2 = Math.max(0, X * b[0] + Y * b[1] + Z * b[2]), e1 = Math.max(0, X * ha[0] + Y * ha[1] + Z * ha[2]) ** po, e2 = Math.max(0, X * hb[0] + Y * hb[1] + Z * hb[2]) ** po;
      const k1 = LUZ.ka * s * (d1 * di + sp * e1), k2 = LUZ.kb * s * (d2 * .8 * di + sp * .8 * e2), am = (LUZ.am + .16 * Y) * A + (me ? .10 * Math.max(0, Y) * A : 0), l = (k1 + k2 * .8 + am) * ex, t = (l / (l + 1)) * 1.56 * (.72 + .28 * Math.min(1, A * 1.1));
      I[o] = clamp(Math.round(t * 8.2 - .25 + BAY4[(o % w & 3) + ((o / w | 0) & 3) * 4] * .22), 0, 8); if (ARDE >> M & 1) I[o] = clamp(Math.round(3 + Z * 3 + (q[o] - 190) / 20), 1, 8); W[o] = Math.round(clamp(k2 / (k1 + k2 + am + .1), 0, 1) * 4);
    }
    for (let r = 0; r < 2; r++) { const J = I.slice(); for (let o = w; o < n - w; o++) { const M = m[o]; if (!M || ARDE >> M & 1 || M === 15) continue; const v = [o + 1, o - 1, o + w, o - w]; let ig = 0, f = 0; for (const z of v) if (m[z] === M) { f++; if (I[z] === I[o]) ig++; } if (!ig && f > 2) { const s = v.map(z => I[z]).sort((p, r) => p - r); J[o] = (s[1] + s[2]) >> 1; } } I.set(J); }
    const ca = (v, t) => { const k = t * .085, R = v & 255, G = v >> 8 & 255, B = v >> 16 & 255, L = (R + G + B) / 3 / 150; return (0xff000000 | Math.min(255, B + (Math.min(255, 84 * L) - B) * k) << 16 | Math.min(255, G + (Math.min(255, 158 * L) - G) * k) << 8 | Math.min(255, R + (Math.min(255, 255 * L) - R) * k)) >>> 0; };
    for (let o = 0; o < n; o++) { const M = m[o]; if (!M) continue; const T = C[g[o]] || C[0]; let v; if (M === 15) v = (ojos ? T.ojo : T[5])[clamp(I[o], 0, 8)]; else v = (T[M] || T[1])[I[o]]; O[o] = W[o] && !(ARDE >> M & 1) && M !== 15 ? ca(v, W[o]) : v; }
    /* filo de luz arriba y del lado del fuego */
    if (filo) for (let o = w; o < n - 1; o++) if (m[o] && !(ARDE >> m[o] & 1) && q[o] > 90) { const ar = !m[o - w], la = !m[o + es]; if (ar || la) O[o] = mezcla32(O[o], la ? 0xff80c8ff : 0xfff0e4d8, ar ? .26 : .34); }
    if (linea) { const L = u32(linea); for (let o = 0; o < n; o++) if (!m[o]) { const i = o % w; if (i && m[o - 1] || i < w - 1 && m[o + 1] || o >= w && m[o - w] || o < n - w && m[o + w]) O[o] = L; } }
    x.putImageData(im, 0, 0); c.ax = this.ox; c.ay = this.oy; return c;
  }
}
/* Armas: el dibujo plano de cada familia se vuelve metal. De las orillas de cada parte sale su relieve; luego la misma luz que a los personajes. */
function volumen(R, L = 13) {
  const { w, h, d } = R, N = w * h, l = new Float32Array(N).fill(-1), H = new Float32Array(N), { a, b, ha, hb } = LUZ, E = clamp(L * .55, 3, 11), es = ESPEJO; for (let n = 0; n < N; n++) if (d[n * 4 + 3]) l[n] = d[n * 4] * .3 + d[n * 4 + 1] * .59 + d[n * 4 + 2] * .11;
  const une = (n, m) => l[m] >= 0 && Math.abs(l[n] - l[m]) + Math.abs(d[n * 4] - d[m * 4]) * .4 + Math.abs(d[n * 4 + 2] - d[m * 4 + 2]) * .4 < 95;
  for (let n = 0; n < N; n++) H[n] = l[n] >= 0 ? 99 : 0; const V = [[-1, 1], [-w, 1], [-w - 1, 1.41], [-w + 1, 1.41]];
  for (let n = w; n < N - w; n++) if (l[n] >= 0) for (const [o, c] of V) H[n] = Math.min(H[n], (une(n, n + o) ? H[n + o] : 0) + c);
  for (let n = N - w - 1; n >= w; n--) if (l[n] >= 0) for (const [o, c] of V) H[n] = Math.min(H[n], (une(n, n - o) ? H[n - o] : 0) + c);
  for (let n = 0; n < N; n++) { const t = Math.min(1, H[n] / E); H[n] = E * .8 * Math.sqrt(t * (2 - t)); } for (let r = 0; r < 2; r++) { const S = H.slice(); for (let n = w; n < N - w; n++) if (l[n] >= 0) { let v = S[n] * 2, c = 2; for (const o of [1, -1, w, -w]) if (l[n + o] >= 0) { v += S[n + o]; c++; } H[n] = v / c; } }
  const I = new Float32Array(N), C = d.slice();
  for (let n = w; n < N - w; n++) { if (l[n] < 0) continue; const i = n % w, j = n / w | 0; let X = (H[n - 1] - H[n + 1]) * .62 * es, Y = (H[n + w] - H[n - w]) * .62; const q = 1 / Math.hypot(X, Y, 1); X *= q; Y *= q; const lz = d[n * 4] * .3 + d[n * 4 + 1] * .59 > 205 ? .5 : 1, D = Math.max(0, X * a[0] + Y * a[1] + q * a[2]), F = Math.max(0, X * b[0] + Y * b[1] + q * b[2]), e1 = Math.max(0, X * ha[0] + Y * ha[1] + q * ha[2]) ** 18, e2 = Math.max(0, X * hb[0] + Y * hb[1] + q * hb[2]) ** 18, ao = .62 + .38 * Math.min(1, H[n] / (E * .45)), ra = ((i * 7 + j * 13 + (i * j >> 3)) % 23 === 0 ? -.10 : 0);
    I[n] = ((.34 + D * .78 + ra) * ao - 1) * lz + e1 * .55; const g = (Math.round((I[n] + BAY4[(i & 3) + (j & 3) * 4] * .07) * 8) / 8), c = Math.round(F * 5) / 5 * .34 + Math.round(e2 * 4) / 4 * .3, k = n * 4, Z = g > 0 ? [255, 250, 226] : [14, 10, 32], f = Math.min(.85, Math.abs(g) * (g > 0 ? 1 : 1.15)); for (let e = 0; e < 3; e++) { let v = C[k + e]; v += (Z[e] - v) * f; v += ([255, 168, 92][e] - v) * Math.max(0, c * ao - .08); d[k + e] = v; } }
}
const mezcla32 = (a, b, t) => { const f = s => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t); return (0xff000000 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; };
/* colores de un personaje por material */
const _pal = new Map();
function paleta(l) {
  const k = lookKey(l); let P = _pal.get(k); if (P) return P; const T = tonos(l), E = l.err, V = !E && l.skin === PIELES; P = {}; for (const m in M9) P[m] = tono9(M9[m]);
  P[3] = de5(T.capa); P[5] = de5(T.piel); P[6] = de5(T.pelo); P[12] = de5(T.ropa); P[19] = de5([mix(T.ropa[0], '#e8f0f4', .4), mix(T.ropa[1], '#c0d0dc', .18), T.ropa[2], T.ropa[3], T.ropa[4]]); P[8] = de5(T.capa); if (l.tunic === 4 && !E) P[2] = P[1];
  P.ojo = E || V ? tono9(V ? ['#c01828', '#ff3848', '#ffb0a8'] : [TYPES[l.err].r[2], TYPES[l.err].r[1], '#ffffff']) : tono9(['#2c1a20', '#2c1a20', '#70a0b8', '#f0ece4', '#ffffff']); if (E) { const R = TYPES[l.err].r; P[10] = tono9([R[3], R[2], R[1], R[0], '#ffffff']); P[18] = P[10]; }
  /* un eco: la misma figura, hecha de la luz fría de su elemento */
  if (l.eco) { const R = TYPES[l.eco].r, F = tono9([mix(R[3], '#08060e', .93), mix(R[3], '#08060e', .74), mix(R[3], '#08060e', .42), R[3], R[2]]); for (const m in P) P[m] = P[m].map((c, i) => mezcla32(c, F[i] ?? c, .55 - i * .02)); P.ojo = tono9([R[1], '#ffffff', '#ffffff']); }
  _pal.set(k, P); return P;
}
const traje = l => l.cue ?? ({ ligero: 0, pesado: 1, tunica: 2, errante: 1 })[dorso(l)];
