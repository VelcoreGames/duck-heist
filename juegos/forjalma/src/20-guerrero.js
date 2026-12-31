/* ============================================================
   MÓDULO 20 · GUERREROS: personajes grandes que empuñan sus armas.
   Se pintan por piezas con volumen (piernas, tronco, brazos) y las
   manos se mueven con articulación; el arma cuelga del puño.
   Medidas en unidades: 100 = estatura, y negativa hacia arriba,
   (0,0) = entre los pies.
   ============================================================ */
const r5 = (a, b, c, k = '#140c22') => [mix(a, '#fff6e0', .5), a, b, c, mix(c, k, .5)];
const ACERO = ['#ffffff', '#c4d0e4', '#8494b4', '#4c5878', '#262c48'], ORO5 = ['#fff8c8', '#f8cc58', '#c08828', '#7c4c18', '#40240f'], CUERO5 = ['#d8a070', '#a06c44', '#70442c', '#48281e', '#28141a'], PANT5 = ['#8890b0', '#5c6488', '#40466a', '#282c4a', '#16182e'];
class Figura {
  constructor(w, h, k, ox, oy, ln = '#180e1c') { this.P = new Pin(Math.ceil(w), Math.ceil(h)); this.k = k; this.ox = ox; this.oy = oy; this.ln = ln; this.nx = this.ny = 0; }
  /* dist devuelve la distancia al borde (negativa adentro) y deja la normal en nx, ny */
  forma(x0, y0, x1, y1, dist, R, o = {}) {
    const { P, k, ox, oy } = this, C = R.map(u32), g = o.g ?? 1.15, L = o.line === null ? 0 : u32(o.line || this.ln), rim = o.rim === null ? 0 : u32(o.rim || mix(R[1], '#a8c8ff', .5)), tex = o.tex ?? .12, m = g / k;
    const a = Math.max(0, Math.floor(ox + (x0 - m) * k)), b = Math.min(P.w - 1, Math.ceil(ox + (x1 + m) * k)), c = Math.max(0, Math.floor(oy + (y0 - m) * k)), d = Math.min(P.h - 1, Math.ceil(oy + (y1 + m) * k));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const x = (i + .5 - ox) / k, y = (j + .5 - oy) / k; if (o.clip && !o.clip(x, y)) continue; const e = dist(x, y); if (e > m) continue; if (e > 0) { if (L) P.d[j * P.w + i] = L; continue; }
      const nx = this.nx, ny = this.ny, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); let v = -nx * .5 - ny * .56 + nz * .52 + (rn(i, j) - .5) * tex + ((i + j) & 1 ? .025 : -.025); if (o.f) v += o.f(x, y, nx, ny);
      if (rim && nx > .55 && e > -1.7 / k && v < .4) { P.d[j * P.w + i] = rim; continue; }
      P.d[j * P.w + i] = C[v > .84 ? 0 : v > .56 ? 1 : v > .24 ? 2 : v > -.08 ? 3 : 4];
    } return this;
  }
  cap(x0, y0, r0, x1, y1, r1, R, o) {
    const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, r = Math.max(r0, r1);
    return this.forma(Math.min(x0 - r, x1 - r), Math.min(y0 - r, y1 - r), Math.max(x0 + r, x1 + r), Math.max(y0 + r, y1 + r), (x, y) => { const t = clamp(((x - x0) * dx + (y - y0) * dy) / l, 0, 1), a = x - x0 - dx * t, b = y - y0 - dy * t, q = r0 + (r1 - r0) * t; this.nx = a / q; this.ny = b / q; return Math.hypot(a, b) - q; }, R, o);
  }
  ell(cx, cy, rx, ry, R, o = {}) { const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a), r = Math.max(rx, ry), n = Math.min(rx, ry); return this.forma(cx - r, cy - r, cx + r, cy + r, (x, y) => { const X = ((x - cx) * c + (y - cy) * s) / rx, Y = ((y - cy) * c - (x - cx) * s) / ry; this.nx = X * c - Y * s; this.ny = X * s + Y * c; return (Math.hypot(X, Y) - 1) * n; }, R, o); }
  poly(p, R, o = {}) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } const mx = (a + c) / 2, my = (b + d) / 2, bu = o.bulto ?? .75;
    return this.forma(a, b, c, d, (x, y) => { let q = 1e9, inn = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [x1, y1] = p[i], [x2, y2] = p[j], ex = x2 - x1, ey = y2 - y1, t = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1), 0, 1); q = Math.min(q, Math.hypot(x - x1 - ex * t, y - y1 - ey * t)); if ((y1 > y) !== (y2 > y) && x < ex * (y - y1) / (ey || 1e-6) + x1) inn = !inn; } this.nx = (x - mx) / (c - a || 1) * 2 * bu; this.ny = (y - my) / (d - b || 1) * 2 * bu * .6; return inn ? -q : q; }, R, o);
  }
  /* mechón o punta: tira curva que se afina */
  mecha(x0, y0, x1, y1, g, R, c = 0, o) { const mx = (x0 + x1) / 2 - (y1 - y0) * c, my = (y0 + y1) / 2 + (x1 - x0) * c; this.cap(x1, y1, .25, mx, my, g * .7, R, o); this.cap(mx, my, g * .7, x0, y0, g, R, { ...o, line: null }); return this; }
  pt(x, y, w, h, c) { this.P.rect(Math.round(this.ox + x * this.k), Math.round(this.oy + y * this.k), Math.max(1, Math.round(w * this.k)), Math.max(1, Math.round(h * this.k)), c); return this; }
  canvas() { return this.P.canvas(); }
}
const _gt = new Map(), guarda = (k, f) => { let c = _gt.get(k); if (c) _gt.delete(k); else { if (_gt.size > 700) _gt.delete(_gt.keys().next().value); c = f(); } _gt.set(k, c); return c; };
const lookKey = l => [l.skin, l.style, l.hair, l.tunic, l.cape ?? '', l.err || ''].join();
function tonos(l) {
  if (l.err) { const T = TYPES[l.err].r, t = q => mix(q, T[3], .28); return { piel: ['#3c3450', '#2c2440', '#1c1830', '#120e20', '#0a0814'], pelo: r5(t('#5c5878'), t('#3c3854'), t('#262238')), ropa: r5(t('#686488'), t('#444060'), t('#2a2640')), capa: r5(t('#5c5478'), t('#3a3454'), t('#221e36')), met: ACERO.map((c, i) => mix(mix(c, '#4c4468', .5), T[2], .18)), oro: [T[0], T[1], T[2], T[3], mix(T[3], '#100818', .5)] }; }
  const S = SKINS[l.skin], H = HAIRS[l.hair], U = TUNICS[l.tunic], Q = l.cape != null ? TUNICS[l.cape] : [mix(U[1], '#fff0c0', .2), mix(U[2], '#803020', .25), mix(U[2], '#201020', .5)];
  return { piel: [mix(S[0], '#fff4e0', .55), S[0], mix(S[0], S[1], .55), S[1], mix(S[1], '#401828', .5)], pelo: r5(H[0], mix(H[0], H[1], .55), H[1]), ropa: r5(U[0], U[1], U[2]), capa: r5(Q[0], Q[1], Q[2]), met: ACERO, oro: ORO5 };
}
const pliegue = (n, a, f = 0) => (x, y) => Math.sin(x * n + f + Math.sin(y * .11 + f) * 1.1) * a;

/* Piernas: van aparte para que el tronco respire sin mover los pies */
function piernas(l, k, espalda) {
  return guarda('p' + lookKey(l) + k + espalda, () => {
    const F = new Figura(64 * k, 60 * k, k, 32 * k, 55 * k), T = tonos(l); if (l.err) return F.canvas();
    for (const q of espalda ? [-1, 1] : [1, -1]) {
      const h = q * 6.4, r = q * 11, p = q * 14.5; F.cap(h, -45, 6.6, r, -25, 5, PANT5, { f: pliegue(.9, .12, q) }).cap(r, -25, 4.8, p, -9, 3.8, PANT5);
      F.cap(r + q * .8, -20, 5.4, p, -6, 4.4, CUERO5).ell(p + q * (espalda ? .6 : 2), -2.6, 6.4, 3.4, CUERO5); F.poly([[p - 5, -20], [p + 4, -20], [p + 3.4, -8], [p, -5.6], [p - 4, -8]].map(([x, y]) => [x - q * 1.4, y]), T.met, { bulto: .95 }); F.ell(r, -24.5, 4.6, 4.4, T.met); F.pt(r - 1.2, -26, 2, 1, T.met[0]); F.cap(p - 5 - q, -18.6, .7, p + 4 - q, -18.6, .7, T.oro, { line: null });
    } return F.canvas();
  });
}
function peinado(F, l, T, back, hx, hy) {
  const st = l.style, H = T.pelo, M = (a, b, c, d, g, q = 0) => F.mecha(hx + a, hy + b, hx + c, hy + d, g, H, q), casco = (rx, ry, clip, R = H, o) => F.ell(hx, hy - 1.5, rx, ry, R, { clip: (x, y) => clip(x - hx, y - hy), ...o }), hebra = (x, y) => (rn(Math.floor((x - hx) * 1.7 + (y - hy) * .15) + 40, 9) - .5) * .55;
  if (st === 7) return;
  if (st === 4) {
    F.mecha(hx, hy - 9, hx + (back ? -13 : 15), hy - 5, 4, r5(HAIRS[l.hair][0], mix(HAIRS[l.hair][0], HAIRS[l.hair][1], .5), HAIRS[l.hair][1]), .5).mecha(hx, hy - 10, hx + (back ? -9 : 11), hy - 14, 3.6, r5(HAIRS[l.hair][0], HAIRS[l.hair][0], HAIRS[l.hair][1]), .4);
    casco(9.8, 11.4, back ? (x, y) => y < 8 : (x, y) => y < -1.4 || (Math.abs(x) > 4.6 && y < 8.5) || Math.abs(x) < 1.2 && y < 3, T.met); F.cap(hx - 9, hy - 2.4, 1.2, hx + 9, hy - 2.4, 1.2, T.oro); F.cap(hx, hy - 12.5, 1, hx, hy - 3, .9, T.oro); for (const q of [-1, 1]) F.mecha(hx + q * 8.6, hy - 4, hx + q * 15, hy - 14, 2.6, T.oro, -q * .25); return;
  }
  if (st === 5) { F.mecha(hx, hy - 9, hx + (back ? -10 : 11), hy - 14, 5, T.ropa, .2); F.ell(hx, hy - .5, 11.4, 13, T.ropa, { clip: back ? null : (x, y) => Math.hypot((x - hx) / 7.2, (y - hy - 1.6) / 8.8) > 1, f: pliegue(.7, .14, 1) }); if (!back) for (const q of [-1, 1]) F.cap(hx + q * 6.6, hy - 4, 1.1, hx + q * 6.4, hy + 7, 1, T.oro, { line: null }); return; }
  const largo = back ? 8.5 : 0;
  if (back) {
    if (st === 1) { F.poly([[hx - 9.6, hy - 2], [hx + 9.6, hy - 2], [hx + 11, hy + 22], [hx + 5, hy + 28], [hx - 1, hy + 25], [hx - 6, hy + 29], [hx - 11, hy + 22]], H, { f: hebra }); }
    casco(10, 11.6, (x, y) => y < largo, H, { f: hebra }); for (let i = -3; i <= 3; i++) M(i * 2.7, 5, i * 3.1, 10 + (i & 1 ? 2.4 : 0) - Math.abs(i) * .7, 2.2);
    if (st === 3) { F.cap(hx, hy - 4, 3, hx, hy, 2.6, T.oro); F.mecha(hx, hy, hx - 7, hy + 30, 5.4, H, .12).mecha(hx + 1, hy + 1, hx + 3, hy + 24, 4, H, -.1); }
    if (st === 2 || st === 6) for (const [a, b, c, d] of [[-5, -4, -9, 4], [4, -5, 9, 3], [0, -6, -1, 5]]) M(a, b, c, d, 3.4);
  } else {
    casco(9.8, 11.2, (x, y) => y < -4.6 || Math.abs(x) > 6.8 && y < 1, H, { f: hebra });
    if (st === 1) for (const q of [-1, 1]) { M(q * 7.6, -4, q * 9.6, 22, 3.6, q * .05); M(q * 6.6, -5, q * 7.6, 12, 2.4); }
    const fl = st === 1 ? [[-1, -9, -7.6, 1], [1, -9, 7.6, 1], [-1, -9, -4, -3]] : st === 3 ? [[2, -9, -7, -1], [2, -9, -2.5, -2], [3, -9, 7.4, -1]] : st === 0 ? [[3, -9, -6.4, -1], [3, -9, -1.8, -1.6], [2, -9, 3, -2], [3, -8, 7.6, 0]] : [[-3, -9, -7.6, 1], [-1, -9, -3, -.6], [1, -9, 2, -1.4], [3, -9, 7.6, 1]]; for (const [a, b, c, d] of fl) M(a, b, c, d, 3);
    if (st === 3) { F.ell(hx + 7.4, hy - 10, 3.6, 3.6, H); F.ell(hx + 5, hy - 8.4, 1.6, 1.8, T.oro); }
  }
  if (st === 6) {
    F.forma(hx - 10.4, hy - 7.6, hx + 10.4, hy - 3.6, (x, y) => { this_nx(F, (x - hx) / 10.4); return Math.max(Math.abs(y - hy + 5.6 + (back ? 1 : -1) * (1 - ((x - hx) / 10.4) ** 2) * .8) - 1.6, Math.abs(x - hx) - 10); }, T.oro);
    if (back) F.mecha(hx, hy - 4, hx - 13, hy + 15, 2.6, T.oro, .14).mecha(hx, hy - 4, hx + 5, hy + 18, 2.6, T.oro, -.12).ell(hx, hy - 4.6, 2.4, 2.4, T.oro);
    else { F.mecha(hx + 9, hy - 5, hx + 20, hy + 4, 2.2, T.oro, .2); F.poly([[hx, hy - 9.6], [hx + 1.5, hy - 6.2], [hx + 4, hy - 5], [hx + 1.5, hy - 3.8], [hx, hy - .6], [hx - 1.5, hy - 3.8], [hx - 4, hy - 5], [hx - 1.5, hy - 6.2]], ['#ffffff', '#e8f8ff', '#a8d8f8', '#68a0d8', '#385c98']); }
  }
}
/* picos del cabello: salen de dentro de la cabeza, así que van antes que la cara */
function picos(F, l, T, hx, hy) { if (l.style === 2 || l.style === 6) for (const [a, c, d] of [[.5, -14, 5], [.5, 14.5, 5], [0, -18, -4], [0, 18, -5], [-2, -15.5, -13], [-2, 16, -14], [-3, -9, -20], [-3, 11, -20], [-3, 1.5, -24]]) F.mecha(hx + c * .22, hy + a, hx + c, hy + d, 5.6, T.pelo, c * .006); }
const this_nx = (F, a) => { F.nx = a; F.ny = 0; };
/* Tronco, capa y cabeza. fase 0-3 mueve la capa con el viento */
function tronco(l, k, back, fase = 0, ojos = 1, capa = false) {
  return guarda('t' + lookKey(l) + k + back + fase + (capa || ojos) + capa, () => {
    const F = new Figura(84 * k, 124 * k, k, 42 * k, 119 * k), T = tonos(l), v = Math.sin(fase * 1.5708) * 2.4, w = Math.cos(fase * 1.5708) * 1.8, hx = back ? 1.5 : -1, hy = -89, fp = pliegue(.62, .34, fase * 1.5708), E = l.err, G = E && TYPES[E].r;
    const vuelo = E ? [[-13, -78], [13, -78], [20, -50], [26 + v, -16], [21 + v, -20], [19, -5 + w], [13, -14], [9 + v, 1], [4, -9], [-1 + w, 3], [-6, -9], [-11 + v, 1], [-15, -13], [-20, -4 + w], [-22, -19], [-27 + v, -15], [-20, -50]] : [[-13, -79], [13, -79], [19, -52], [25 + v, -14 + w], [18 + v, -10], [11 + v * .8, -13 - w], [3 + v * .6, -9], [-5 + v * .8, -12 + w], [-13 + v, -8], [-22 + v, -13 - w], [-18, -52]];
    const orla = (x, y) => y > -19 + Math.sin(x * .5 + fase) * 2 ? .3 : 0;
    if (capa) {
      F.poly(vuelo, T.capa.map(c => mix(c, '#100818', .22)), { f: fp, bulto: .5 }); if (l.style === 1) F.poly([[hx - 10, hy], [hx + 10, hy], [hx + 12, hy + 28], [hx, hy + 31], [hx - 12, hy + 28]], T.pelo.map(c => mix(c, '#100818', .3))); if (l.style === 3) F.mecha(hx + 7, hy - 9, hx + 21, hy + 20, 5, T.pelo, .2);
      picos(F, l, T, hx, hy); return F.canvas();
    }
    if (!back) {
      /* faldón, peto con dos placas, banda y cinturón */
      if (E) F.poly([[-11, -56], [11, -56], [15, -28], [9, -12 + w], [4, -22], [-2, -6 + w], [-7, -21], [-14, -14]], T.ropa, { f: pliegue(.8, .3, fase) });
      else { F.poly([[-10.5, -52], [10.5, -52], [15, -33], [8, -29], [2.5, -35], [-2.5, -35], [-8, -29], [-15, -33]], T.ropa, { f: pliegue(.8, .26) }); for (const q of [-1, 1]) F.poly([[q * 4, -50], [q * 12.4, -50], [q * 15, -38], [q * 9, -34]], T.met, { bulto: .8 }); }
      F.poly([[-9.6, -58], [9.6, -58], [10.6, -48], [-10.6, -48]], T.ropa, { f: pliegue(.9, .2) }); F.poly([[-13, -77], [-5, -79], [5, -79], [13, -77], [13.6, -66], [9.6, -56.5], [0, -53.5], [-9.6, -56.5], [-13.6, -66]], T.met, { bulto: .7, f: (x, y) => { const q = Math.hypot((Math.abs(x) - 6) / 6.6, (y + 69) / 7.4); return (q < 1 ? .16 - q * .3 : -.12) - (Math.abs(x) < .5 ? .5 : 0); } });
      F.cap(-12.5, -76.5, .9, -9.4, -57, .8, T.oro, { line: null }).cap(12.5, -76.5, .9, 9.4, -57, .8, T.oro, { line: null }).cap(-9.4, -57, .8, 0, -54, .9, T.oro, { line: null }).cap(9.4, -57, .8, 0, -54, .9, T.oro, { line: null });
      F.ell(0, -68, 3, 3.4, E ? [G[0], G[0], G[1], G[2], G[3]] : T.oro); if (E) F.pt(-.6, -69, 1.2, 1.4, '#ffffff'); else F.ell(0, -68, 1.5, 1.8, T.ropa, { line: null });
      F.poly([[-11, -51.6], [11, -51.6], [11.4, -47], [-11.4, -47]], CUERO5); F.poly([[-3.2, -52.6], [3.2, -52.6], [3.2, -46], [-3.2, -46]], T.oro); F.pt(-1.4, -50.4, 2.8, 2.2, T.oro[4]); F.poly([[7, -48], [11.6, -48], [11.8, -41], [7.2, -41]], CUERO5);
      if (!E) F.cap(hx + .6, -82, 4.2, 0, -77, 4.6, T.piel.slice(1).concat(T.piel[4]));
      F.poly([[-11, -79], [0, -82], [11, -79], [8, -74], [0, -71.5], [-8, -74]], T.capa, { f: pliegue(.7, .3, 2) });
    } else {
      F.poly([[-10, -58], [10, -58], [13, -34], [-13, -34]], T.ropa, { f: pliegue(.8, .2) }); F.poly([[-13, -78], [13, -78], [11, -52], [-11, -52]], T.met);
      F.poly(vuelo, T.capa, { f: (x, y) => fp(x, y) + (y < -68 ? .12 : 0) + orla(x, y), bulto: .62 }); if (!E) { const p = [[25 + v, -14 + w], [18 + v, -10], [11 + v * .8, -13 - w], [3 + v * .6, -9], [-5 + v * .8, -12 + w], [-13 + v, -8], [-22 + v, -13 - w]]; for (let i = 0; i < p.length - 1; i++) F.cap(p[i][0] * .97, p[i][1] - 2.4, .75, p[i + 1][0] * .97, p[i + 1][1] - 2.4, .75, T.oro, { line: null, rim: null }); }
      /* emblema del yunque en la capa */
      if (!E) { const e = { line: null, rim: null, f: (x, y) => fp(x, y) * .7 }; F.poly([[-7, -59], [6, -59], [6, -56], [2.4, -54.6], [2.4, -51], [5, -48.4], [-5, -48.4], [-2.4, -51], [-2.4, -54.6], [-5.4, -56]], T.oro, e); F.poly([[0, -70], [1.8, -65.6], [5, -64], [1.8, -62.6], [0, -61], [-1.8, -62.6], [-5, -64], [-1.8, -65.6]], T.oro, e); }
      F.poly([[-11, -81], [0, -83], [11, -81], [12, -75], [0, -72], [-12, -75]], T.capa, { f: pliegue(.7, .3, 1) });
    }
    /* hombreras de dos placas */
    for (const q of [-1, 1]) { const x = q * 15.4; F.ell(x + q * 1.8, -70, 6.6, 5.6, T.met).ell(x, -74.6, 8.2, 6.4, T.met, { rot: q * .3 }); F.cap(x - 7.4, -73 + (q > 0 ? -2 : 2), .8, x + 7.4, -73 + (q > 0 ? 2 : -2), .8, T.oro, { line: null }); F.mecha(x + q * 4, -79, x + q * 11, -87, 2.8, T.oro, -q * .2); F.pt(x - 3.4, -78.6, 2.4, 1, '#ffffff'); }
    /* cabeza */
    if (E) {
      F.mecha(hx, hy - 8, hx + 8, hy - 18, 5, T.capa, .2).mecha(hx - 6, hy - 6, hx - 15, hy - 16, 3, T.oro, .2).mecha(hx + 6, hy - 6, hx + 15, hy - 16, 3, T.oro, -.2); F.ell(hx, hy, 11, 12.6, T.capa, { f: pliegue(.7, .16) });
      if (!back) { F.ell(hx, hy + 1.6, 7.4, 9, ['#1c1430', '#140e24', '#0c0818', '#080510', '#05030a'], { rim: null }); for (const q of [-1, 1]) { F.poly([[hx + q * 1.4, hy + 1.6], [hx + q * 5.8, hy - 1.6], [hx + q * 5.2, hy + 2.2], [hx + q * 2.6, hy + 3]], [G[0], G[0], G[1], G[1], G[2]], { line: G[3], rim: null }); F.pt(hx + q * 3.7 - .4, hy, 1, 1, '#ffffff'); } }
    } else if (!back) {
      if (l.style < 4 || l.style === 6) for (const q of [-1, 1]) F.ell(hx + q * 8, hy + 1, 1.8, 2.8, T.piel); F.poly([[hx - 8, hy - 8], [hx + 8, hy - 8], [hx + 8.2, hy + 2], [hx + 5.6, hy + 7.4], [hx + 1.4, hy + 9.8], [hx - 1.4, hy + 9.8], [hx - 5.6, hy + 7.4], [hx - 8.2, hy + 2]], T.piel, { bulto: .62, tex: .04, f: (x, y) => y < hy - 3 ? -.2 : .14 });
      const iris = ['#6cc8f8', '#8ce08c', '#f0b050', '#c890f8', '#e07040'][(l.hair + l.tunic) % 5]; for (const q of [-1, 1]) { const x = hx - .8 + q * 3.7; if (ojos) { F.pt(x - 1.9, hy - .8, 3.8, 3, '#fffaf4'); F.pt(x - .9 - (q > 0 ? .3 : -.1), hy - .8, 1.9, 3, mix(iris, '#101830', .6)); F.pt(x - .5, hy + .6, 1.1, 1.4, iris); F.pt(x - .9, hy - .8, .7, .8, '#ffffff'); } F.pt(x - 2.2, hy - 1.7, 4.4, 1.1, '#241420'); F.pt(x + (q < 0 ? -2.4 : 1.6), hy - 1, .8, 1.4, '#241420'); F.pt(x - 2.2 + (q > 0 ? .4 : 0), hy - 4 + (q < 0 ? 0 : .3), 4, 1, T.pelo[3]); F.pt(x + q * -1.6 - .7, hy - 3.4, 1.4, 1, T.pelo[3]); }
      F.pt(hx - 1.4, hy + 3.4, .9, 1.2, T.piel[3]); F.pt(hx - 2.6, hy + 6, 3.8, .7, mix(T.piel[4], '#a03838', .3)); F.pt(hx - 1.6, hy + 7.2, 2, .6, T.piel[3]);
      peinado(F, l, T, false, hx, hy);
    } else { F.cap(hx, -84, 4.4, 0, -79, 5, T.piel); F.ell(hx, hy, 8.6, 10, T.piel); picos(F, l, T, hx, hy); peinado(F, l, T, true, hx, hy); F.poly([[-9, -80], [0, -81.4], [9, -80], [8, -76], [0, -74], [-8, -76]], T.capa, { f: pliegue(.7, .3, 1) }); }
    return F.canvas();
  });
}
/* Brazo con codo: recibe hombro y mano, devuelve la imagen y dónde quedó el puño */
const LB = 15.5, LA = 15;
function brazo(l, k, lado, hx, hy, q = .5) {
  const sx = lado * 15.4, sy = -72; let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || .01; const mx = LB + LA - .6; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } if (d < 7) { dx *= 7 / d; dy *= 7 / d; d = 7; } hx = Math.round((sx + dx) / q) * q; hy = Math.round((sy + dy) / q) * q; dx = hx - sx; dy = hy - sy; d = Math.hypot(dx, dy);
  const r = guarda('b' + lookKey(l) + k + lado + '|' + hx + '|' + hy, () => {
    const a = (LB * LB - LA * LA + d * d) / (2 * d), h = Math.sqrt(Math.max(0, LB * LB - a * a)), bx = sx + dx * a / d, by = sy + dy * a / d, c = [[bx - dy * h / d, by + dx * h / d], [bx + dy * h / d, by - dx * h / d]].sort((p, q) => (q[0] * lado * .7 + q[1]) - (p[0] * lado * .7 + p[1]))[0], [ex, ey] = c;
    const x0 = Math.min(sx, ex, hx) - 9, y0 = Math.min(sy, ey, hy) - 9, x1 = Math.max(sx, ex, hx) + 9, y1 = Math.max(sy, ey, hy) + 9, ox = Math.round(-x0 * k), oy = Math.round(-y0 * k), F = new Figura((x1 - x0) * k, (y1 - y0) * k, k, ox, oy), T = tonos(l), tr = t => [ex + (hx - ex) * t, ey + (hy - ey) * t];
    F.cap(sx, sy, 5.2, ex, ey, 4.3, T.ropa, { f: pliegue(.8, .16, 1) }); F.cap(ex, ey, 4.4, ...tr(.8), 3.6, T.ropa); F.cap(...tr(.22), 4.9, ...tr(.8), 4, T.met); F.cap(...tr(.2), 5, ...tr(.24), 5, T.oro, { line: null }); F.cap(...tr(.8), 4.2, ...tr(.84), 4.2, T.oro, { line: null }); F.ell(ex, ey, 3.8, 3.8, T.met); return { c: F.canvas(), ox, oy };
  }); return { ...r, x: hx, y: hy };
}
const puno = (l, k) => guarda('u' + lookKey(l) + k, () => { const F = new Figura(12 * k, 12 * k, k, 6 * k, 6 * k), T = tonos(l), R = l.err ? T.met : T.piel; F.ell(0, 0, 4.2, 3.9, R); for (let i = -1; i < 2; i++) F.pt(i * 2.1 - .3, -.6, .6, 2.6, R[3]); F.pt(-2.8, -2.6, 2.2, .8, R[0]); return F.canvas(); });

/* ---------- Arma en la mano: se dibuja en el ángulo pedido con el puño como ancla ---------- */
const EMPUNE = { espada: -20, katana: -21, dagas: -16, guadana: -8, hacha: -18, mazo: -20, mandoble: -24, guanteletes: -4, lanza: -8, escudo: 0, arco: 13, baston: -10 };
const PESO_V = { espada: 1.02, katana: 1.02, dagas: 1.02, guadana: 1.04, hacha: 1, mazo: .98, mandoble: 1.14, guanteletes: .52, lanza: 1.16, escudo: .74, arco: .92, baston: 1.04 }, ANCHO_V = { guadana: 34, escudo: 40, arco: 38, mazo: 30, hacha: 28, baston: 25, mandoble: 24, dagas: 16, guanteletes: 18 };
function armaMano(w, k, ang, shut = false) {
  ang = Math.round(ang); k = Math.round(k * PESO_V[w.f] * 20) / 20;
  return guarda(['a', w.f, w.t.join('+'), w.st, w.relic ? 1 : 0, k, ang, shut ? 1 : 0].join('|'), () => {
    const a = ang * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), sc = [.82, .88, .92][w.st], kk = k * sc, g = EMPUNE[w.f], V = ANCHO_V[w.f] || 21, U = w.f === 'dagas' ? [-30, 34] : w.f === 'guanteletes' ? [-28, 34] : w.f === 'escudo' ? [-40, 42] : [-49, 52]; let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (const u of U) for (const v of [-V, V]) { const x = ((u - g) * cs + v * sn) * kk, y = (-(u - g) * sn + v * cs) * kk; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const ax = Math.ceil(4 - x0), ay = Math.ceil(4 - y0);
    const R = new Raster(Math.ceil(ax + x1 + 4), Math.ceil(ay + y1 + 4)); R.mano = 1; R.grp(ax - g * cs * kk, ay + g * sn * kk, ang, kk); const m = matiz(w), an = SHAPE[w.f](R, m, w.st, shut); if (kk > .9) adornos(R, w, an); relieve(R, .07); R.outline(m.o); const c = R.canvas(); c.hd = 1; return { c, ax, ay, ang };
  });
}
/* Ángulos y manos en guardia, con el rival a la derecha: [mano cercana, mano lejana] */
const GUARDIA = {
  espada: [[30, -56, 62], [-27, -52, 118]], katana: [[29, -62, 28], [-28, -60, 128]], dagas: [[31, -60, 40], [-24, -60, 142]], guadana: [[29, -58, 72], [-29, -54, 104]], hacha: [[29, -54, 66], [-29, -52, 118]], mazo: [[28, -50, 58], [-29, -50, 124]], mandoble: [[27, -52, 52], [-28, -50, 126]], guanteletes: [[27, -67, 58], [-24, -66, 118]], lanza: [[27, -54, 34], [-29, -52, 98]], escudo: [[27, -58, 90], [-28, -56, 90]], arco: [[31, -64, 24], [-30, -60, 142]], baston: [[30, -54, 84], [-29, -52, 97]]
};
const claseArma = f => FILO.includes(f) ? 'tajo' : PESADO.includes(f) ? 'mazazo' : f === 'lanza' ? 'estocada' : f === 'arco' ? 'tiro' : f === 'baston' ? 'conjuro' : 'golpe';
class Luchador {
  constructor(look, s) { this.l = look; this.s = s; this.m = s ? -1 : 1; this.ox = this.oy = this.sx = 0; this.vis = 1; this.cae = 0; this.golpe = -1; this.t = s * 900; this.h = [0, 1].map(() => ({ x: 0, y: 0, a: 0 })); this.g = [null, null]; this.est = [[], []]; }
  guardia(i, w) { return GUARDIA[w ? w.f : 'guanteletes'][i]; }
  /* la guardia cambia poco a poco cuando cambia el arma */
  update(dt, W) { const q = Math.min(1, dt / 110); for (const i of [0, 1]) { const t = this.guardia(i, W[i]), g = this.g[i] ||= [...t]; for (let k = 0; k < 3; k++) g[k] += (t[k] - g[k]) * q; } }
  /* posición de la mano i en unidades y ángulo del arma */
  mano(i, w, T = Clock.t) { const t = this.guardia(i, w), g = this.g[i] || t, h = this.h[i], br = OPTS.calm ? 0 : Math.sin((T + this.t) / 430 + i * .7) * .9, a = g[2] + h.a; return { x: this.m * (g[0] + h.x), y: g[1] + h.y + br + this.cae * 8, a: this.m > 0 ? a : 180 - a, base: this.m > 0 ? t[2] : 180 - t[2] }; }
  /* lleva la mano i a un gesto {x, y, a} */
  mueve(i, to, ms, f = t => t) { const h = this.h[i], a = { ...h }; return tween(ms / (G.opts.fast ? 1.6 : 1), t => { const q = f(t); for (const k of ['x', 'y', 'a']) h[k] = lerp(a[k], to[k] ?? 0, q); }); }
  /* deja listas las piezas para que el primer cuadro no se trabe */
  prepara(u) { const k = Math.round(u * 40) / 20, back = !this.s; if (!this.l.err) piernas(this.l, k, back); for (let f = 0; f < 4; f++) { if (!back) tronco(this.l, k, false, f, 1, true); tronco(this.l, k, back, f, true); } }
  dibuja(cx, X, Y, u, W, D) {
    if (this.vis <= 0) return; const k = Math.round(u * 40) / 20, f = k / 2, E = !!this.l.err, back = !this.s, T = Clock.t + this.t, fase = OPTS.calm ? 0 : Math.floor(T / 210) & 3, br = OPTS.calm ? 0 : Math.sin(T / 430) * .7 + (E ? Math.sin(T / 620) * 2.4 - 3 : 0), ba = br * f + this.cae * 15 * f;
    X = par(X + this.ox + this.sx); Y = par(Y + this.oy); cx.save(); cx.globalAlpha = clamp(this.vis, 0, 1); const pon = (c, ox, oy, dy) => cx.drawImage(c, par(X - ox / 2), par(Y - oy / 2 + dy));
    const manto = Math.round(42 * k); if (!back) pon(tronco(this.l, k, false, fase, 1, true), manto, Math.round(119 * k), ba);
    if (!E) pon(piernas(this.l, k, back), Math.round(32 * k), Math.round(55 * k), 0); const cuerpo = () => pon(tronco(this.l, k, back, fase, T % 3800 > 130), Math.round(42 * k), Math.round(119 * k), ba);
    if (!back) cuerpo();
    for (const i of back ? [1, 0] : [1, 0]) {
      const w = W[i], p = this.mano(i, w), b = brazo(this.l, k, this.m * (i ? -1 : 1), p.x, p.y, this.golpe >= 0 ? 1.5 : .5), d = w && D[i], hx = X + b.x * f, hy = Y + b.y * f + ba;
      const arma = () => { if (!w || !d || d.vis <= 0 || d.sc <= 0) return; this.arma(cx, w, k, p, hx + (d.ox || 0), hy + (d.oy || 0), d, i); }, funda = w && (w.f === 'guanteletes' || w.f === 'escudo');
      if (!funda) arma(); if (!funda || back) pon(puno(this.l, k), Math.round(6 * k) - b.x * k, Math.round(6 * k) - b.y * k, ba); pon(b.c, b.ox, b.oy, ba); if (funda) arma(); if (!funda && !back) pon(puno(this.l, k), Math.round(6 * k) - b.x * k, Math.round(6 * k) - b.y * k, ba);
    }
    if (back) cuerpo(); cx.restore();
  }
  arma(cx, w, k, p, x, y, d, i) {
    const S = armaMano(w, k, p.base, (d.blink || 0) % 4200 < 130), gira = p.a - p.base + (d.gira || 0), pinta = (im, gr, al) => { cx.save(); cx.globalAlpha *= al; cx.translate(par(x), par(y)); if (gr) cx.rotate(-gr * Math.PI / 180); if (d.sc < 1) cx.scale(d.sc, d.sc); cx.drawImage(im, -S.ax / 2, -S.ay / 2); cx.restore(); };
    /* estela del golpe */
    const e = this.est[i]; if (this.golpe === i && !OPTS.calm) { const c = silhouette(S.c, TYPES[w.t[0]].r[1]); e.forEach((g, n) => pinta(c, g, .12 + n * .1)); e.push(gira); if (e.length > 5) e.shift(); } else if (e.length) e.length = 0;
    pinta(d.sc < 1 || (d.fl > 0 && !OPTS.calm && Math.floor(d.fl / 45) & 1) ? silhouette(S.c, '#ffffff') : S.c, gira, clamp(d.vis, 0, 1));
  }
}
/* Retrato de cuerpo entero (menús, creación, presentación). armas = [arma, arma] opcional */
const _bp = new Map();
function bigPerson(look, view = 'front', size = 64, armas = []) {
  const key = lookKey(look) + view + size + armas.map(w => w ? [w.f, w.t, w.st].join() : '').join('/'); let c = _bp.get(key); if (c) return c; if (_bp.size > 60) _bp.clear();
  const k = Math.round(size * 2 / 113 * 20) / 20, back = view === 'back', q = size * 2, X = size, Y = q - 3, x = (c = mk(q, q)).getContext('2d'); c.hd = 1; const pon = (im, ox, oy) => x.drawImage(im, Math.round(X - ox), Math.round(Y - oy), im.width, im.height), cu = () => pon(tronco(look, k, back), Math.round(42 * k), Math.round(119 * k));
  if (!back) pon(tronco(look, k, false, 0, 1, true), Math.round(42 * k), Math.round(119 * k)); pon(piernas(look, k, back), Math.round(32 * k), Math.round(55 * k)); if (!back) cu(); for (const i of [1, 0]) { const m = (back ? 1 : -1) * (i ? -1 : 1), b = brazo(look, k, m, m * 24, -46), w = armas[i]; if (w) { const a = armaMano(w, k, m > 0 ? 62 : 118); pon(a.c, a.ax - b.x * k, a.ay - b.y * k); } if (back) pon(puno(look, k), 6 * k - b.x * k, 6 * k - b.y * k); pon(b.c, b.ox, b.oy); if (!back) pon(puno(look, k), 6 * k - b.x * k, 6 * k - b.y * k); } if (back) cu(); _bp.set(key, c); return c;
}

/* ---------- Armas en las manos sobre el mapa ---------- */
const MANO_MAPA = { down: [[3.2, 8.4, 122], [12.8, 8.4, 58]], up: [[12.8, 8.4, 58], [3.2, 8.4, 122]], left: [[7.6, 8.8, 142], [10, 8, 112]], right: [[8.4, 8.8, 38], [6, 8, 68]] };
function armasMapa(cx, look, W, dir, fr, X, Y, atras) {
  const P = MANO_MAPA[dir], lado = dir === 'left' || dir === 'right'; for (const i of [1, 0]) { const w = W[i]; if (!w || (lado ? (i === 1) !== atras : atras !== (dir === 'up'))) continue; const p = P[i], paso = fr === 1 ? 1 : fr === 2 ? -1 : 0, mx = lado ? (dir === 'left' ? -1 : 1) * paso * (i ? -1.5 : 1.5) : 0, x = par(X + p[0] + mx), y = par(Y + p[1] - (fr ? .5 : 0)), a = armaMano(w, .68, w.f === 'escudo' ? 90 : p[2]); cx.drawImage(a.c, x - Math.round(a.ax) / 2, y - Math.round(a.ay) / 2); if (!atras && w.f !== 'escudo' && w.f !== 'guanteletes') { const S = SKINS[look.skin]; cx.fillStyle = '#2c1a20'; cx.fillRect(x - 1.5, y - 1.5, 3, 3); cx.fillStyle = S[0]; cx.fillRect(x - 1, y - 1, 2, 2); cx.fillStyle = S[1]; cx.fillRect(x - 1, y + .5, 2, .5); } }
}
