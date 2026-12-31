/* ============================================================
   MÓDULO 20 · GUERREROS: personajes grandes que empuñan sus armas.
   Pixel art de sombras planas: cada pieza es un contorno relleno por
   zonas (luz, base, sombra, fondo), con línea negra y ribete.
   Todo mira a la derecha; quien está enfrente se voltea al pintar.
   Medidas en unidades: 100 = estatura, y negativa hacia arriba,
   (0,0) = entre los pies.
   ============================================================ */
const LINEA = '#130e1c';
/* rampa de 5 tonos: brillo, luz, base, sombra (se va al morado) y fondo */
const rampa = (a, b, c) => [mix(a, '#f0dcb0', .42), mix(a, b, .3), b, mix(c, '#1c1630', .2), mix(c, '#0c0a16', .6)];
const ACERO = ['#e8ecee', '#a4acb8', '#69707f', '#3d4250', '#1e2029'], ORO5 = ['#f0dca0', '#bd9550', '#836033', '#4e3522', '#271a17'], CUERO5 = ['#a88058', '#75523a', '#4c3429', '#2e2020', '#191216'], LINO5 = ['#8a8482', '#615c5e', '#434047', '#2a2831', '#17151d'], NOCHE5 = ['#6c7080', '#484b5a', '#2f313e', '#1e1f2a', '#121119'], LOBO = ['#a89a86', '#776a5e', '#4c433f', '#2c2629', '#17141a'], GEMA = ['#d8ecf4', '#9cc4d8', '#5888a8', '#305474', '#182c44'];
/* Escala larga: de 5 tonos clave salen 9 (la luz tira a cálido y la sombra a violeta) más uno de rebote */
const _esc = new Map();
function escala9(R) {
  const key = R.join(); let e = _esc.get(key); if (e) return e; const c = []; for (let i = 0; i < 9; i++) { const a = i >> 1, m = i & 1 ? mix(R[a], R[a + 1], .5) : R[a]; c.push(i & 1 ? mix(m, i < 4 ? '#e8c890' : '#28244c', i < 4 ? .1 : .1) : i === 6 ? mix(m, '#1c1c44', .12) : m); }
  e = c.map(u32); e.rebote = u32(mix(mix(R[2], R[3], .55), '#7c98c0', .34)); e.borde = u32(mix(R[4], LINEA, .5)); _esc.set(key, e); return e;
}
class Figura {
  constructor(w, h, k, ox, oy) { this.P = new Pin(Math.ceil(w), Math.ceil(h)); this.k = k; this.ox = ox; this.oy = oy; this.piso = oy > 20 * k; }
  px(p) { const z = this.z; return z ? [this.ox + (z[0] + (p[0] - z[0]) * z[2]) * this.k, this.oy + (z[1] + (p[1] + 80) * z[2]) * this.k] : [this.ox + p[0] * this.k, this.oy + p[1] * this.k]; }
  /* lo que se dibuje va en la cabeza: proporción de adulto (unas seis cabezas de alto) */
  testa(si = 1) { this.z = si ? [1, -82.6, .73] : null; return this; }
  /* o: suave (curva), so/lu alcance de sombra y luz, orla (rampa del ribete), donde(y) limita el ribete, ln null = sin línea, tono (aclara u oscurece la pieza anterior) */
  forma(pts, R, o = {}) {
    if (pts.length < 3) return this;
    const P = this.P, k = this.k; let q = pts.map(p => this.px(p)); if (o.suave) { const s = []; for (let i = 0, n = q.length; i < n; i++) { const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], d = q[(i + 2) % n]; for (let t = 0; t < 1; t += .2) { const u = t * t, v = u * t, f = z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * u + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * v); s.push([f(0), f(1)]); } } q = s; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of q) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, M = new Uint8Array(w * h), en = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x];
    for (let j = 0; j < h; j++) { const y = y0 + j + .5, c = []; for (let i = 0, l = q.length - 1; i < q.length; l = i++) { const [a, b] = q[i], [d, e] = q[l]; if ((b > y) !== (e > y)) c.push((d - a) * (y - b) / (e - b) + a); } c.sort((a, b) => a - b); for (let i = 0; i + 1 < c.length; i += 2) for (let x = Math.max(0, Math.ceil(c[i] - .5 - x0)); x < w && x0 + x + .5 <= c[i + 1]; x++) M[j * w + x] = 1; }
    const C = escala9(R), en_ = (X, Y) => X >= 0 && Y >= 0 && X < P.w && Y < P.h;
    /* mancha: mueve el tono de la pieza anterior, con orilla suave */
    if (o.tono != null) { const V = this.M; if (V) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!M[j * w + i]) continue; const X = x0 + i, Y = y0 + j, vi = (Y - V.y) * V.w + X - V.x; if (!en_(X, Y) || X < V.x || Y < V.y || X >= V.x + V.w || Y >= V.y + V.h || !V.m[vi] || V.m[vi] > 1) continue; const orilla = o.seco || en(i - 1, j) && en(i + 1, j) ? 1 : .5; V.t[vi] = clamp(V.t[vi] + o.tono * orilla, 0, 8); P.d[Y * P.w + X] = C[Math.round(V.t[vi])]; } return this; }
    /* cuánta pieza hay hacia la luz (a) y hacia la sombra (b) */
    const A = new Float32Array(w * h), B = new Float32Array(w * h), U = new Float32Array(w * h), D = new Float32Array(w * h), T = new Float32Array(w * h), L = Math.max(4, (o.so ?? 3) * 3.4 * k), lu = o.lu ?? 1.4, G = o.orla && escala9(o.orla);
    for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) { const n = j * w + i; if (M[n]) { A[n] = A[n - w - 1] + 1.4; U[n] = U[n - w] + 1; } } for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i >= 0; i--) { const n = j * w + i; if (M[n]) { B[n] = B[n + w + 1] + 1.4; D[n] = D[n + w] + 1; } }
    for (let n = 0; n < w * h; n++) if (M[n]) { const a = Math.min(L, A[n] * .62 + U[n] * .38), b = Math.min(L, B[n] * .62 + D[n] * .38); T[n] = a / (a + b); }
    for (let z = 0; z < 2; z++) { const s = T.slice(); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i; if (!M[n]) continue; let v = 0, c = 0; for (const m of [n, n - 1, n + 1, n - w, n + w]) if (M[m]) { v += s[m]; c++; } T[n] = v / c; } }
    /* sombra que esta pieza deja sobre lo que ya estaba */
    const sc = o.ln === null ? 0 : Math.max(1, Math.round(1.7 * k)); for (let j = 0; j < h + sc; j++) for (let i = 0; i < w + sc; i++) { const X = x0 + i, Y = y0 + j; if (!en_(X, Y) || en(i, j) || !P.d[Y * P.w + X]) continue; if (sc && en(i - Math.ceil(sc * .6), j - sc)) { const c = P.d[Y * P.w + X]; P.d[Y * P.w + X] = ((c & 0xff000000) | ((c >> 16 & 255) * .74 + 6) << 16 | (c >> 8 & 255) * .62 << 8 | (c & 255) * .64) >>> 0; } }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x0 + i, Y = y0 + j, n = j * w + i; if (!en_(X, Y)) continue; const z = Y * P.w + X;
      if (!M[n]) { if (o.ln !== null && (en(i - 1, j) || en(i + 1, j) || en(i, j - 1) || en(i, j + 1))) P.d[z] = P.d[z] ? C.borde : u32(LINEA); continue; }
      const filo = !en(i - 1, j) || !en(i + 1, j) || !en(i, j - 1) || !en(i, j + 1), ar = Math.min(A[n], U[n]) < 1.5 && T[n] < .5, ab = !en(i + 1, j + 1) || !en(i, j + 1); let t = .5 + T[n] ** .86 * 7.5 - (ar ? lu * .7 : 0); if (!lu) t = Math.max(2.2, t - .6); if (this.piso) t += clamp((Y - this.oy) / k / 60 + 1, 0, 1) * 1.1 - .3; t = clamp(t, 0, 8); T[n] = t;
      if (G && (!o.donde || o.donde((Y - this.oy) / k)) && filo) { M[n] = 2; P.d[z] = G[Math.round(clamp(t * 1.05 - .6, 0, 7))]; continue; }
      P.d[z] = ab && T[n] > 5 && A[n] + B[n] > 9 && lu ? C.rebote : C[Math.round(t)];
    }
    this.M = { m: M, t: T, x: x0, y: y0, w, h }; return this;
  }
  /* mancha de sombra (3, 4) o luz (0, 1) sobre la última pieza */
  mancha(pts, R, tono, suave = true) { return this.forma(pts, R, { tono: [-3, -1.8, 0, 1.7, 3][tono], suave, seco: this.k < 1 }); }
  linea(pts, c, g = 1) { for (let i = 0; i + 1 < pts.length; i++) { const a = this.px(pts[i]), b = this.px(pts[i + 1]); this.P.line(Math.floor(a[0]), Math.floor(a[1]), Math.floor(b[0]), Math.floor(b[1]), c, g); } return this; }
  /* ---- detalle fino: solo cuando hay pixeles suficientes ---- */
  get fino() { return this.k >= 1.4; }
  /* relleno liso */
  mota(pts, c) { c = u32(c); const q = pts.map(p => this.px(p)); let y0 = 1e9, y1 = -1e9; for (const [, y] of q) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } for (let y = Math.floor(y0); y <= y1; y++) { const e = []; for (let i = 0, l = q.length - 1; i < q.length; l = i++) { const [a, b] = q[i], [d, f] = q[l]; if ((b > y + .5) !== (f > y + .5)) e.push((d - a) * (y + .5 - b) / (f - b) + a); } e.sort((a, b) => a - b); for (let i = 0; i + 1 < e.length; i += 2) this.P.rect(Math.round(e[i]), y, Math.max(1, Math.round(e[i + 1]) - Math.round(e[i])), 1, c); } return this; }
  /* grabado: línea hundida con su filo de luz debajo */
  surco(pts, R, a = 3, b = 1) { if (!this.fino) return this; this.linea(pts.map(([x, y]) => [x, y + 1 / this.k]), R[b]); return this.linea(pts, mix(R[a], LINEA, .25)); }
  remache(l, R) { if (this.fino) for (const p of l) { const [x, y] = this.px(p).map(Math.floor); this.P.rect(x - 1, y - 1, 4, 4, mix(R[4], LINEA, .4)); this.P.rect(x, y, 2, 2, R[2]); this.P.set(x, y, R[0]); this.P.set(x + 1, y + 1, R[3]); } return this; }
  /* textura: mueve el tono de la última pieza según el pixel */
  trama(R, fn) { if (!this.fino) return this; const V = this.M, C = escala9(R), P = this.P; for (let j = 0; j < V.h; j++) for (let i = 0; i < V.w; i++) { const n = j * V.w + i, X = V.x + i, Y = V.y + j; if (V.m[n] !== 1 || X < 0 || Y < 0 || X >= P.w || Y >= P.h) continue; const d = fn(X, Y, (X - this.ox) / this.k, (Y - this.oy) / this.k); if (d) P.d[Y * P.w + X] = C[Math.round(clamp(V.t[n] + d, 0, 8))]; } return this; }
  /* mechones: hebras de luz y sombra desde la raíz hacia cada punta */
  hebras(pts, cx, cy, R) { if (!this.fino) return this; pts.forEach(([x, y], i) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; for (const [s, t0, t1, w, tn] of [[-1.5, .25, .9, .5, 1], [1.3, .3, .95, .55, 3], [.1, .45, .85, .35, 1], [2.7, .15, .7, .4, 3]]) this.mancha([[cx + dx * t0 + nx * s, cy + dy * t0 + ny * s], [cx + dx * (t0 + t1) / 2 + nx * (s + w), cy + dy * (t0 + t1) / 2 + ny * (s + w)], [cx + dx * t1 + nx * s * .25, cy + dy * t1 + ny * s * .25], [cx + dx * (t0 + t1) / 2 + nx * (s - w), cy + dy * (t0 + t1) / 2 + ny * (s - w)]], R, tn, false); }); return this; }
  /* puntos sueltos en píxeles, medidos desde una unidad */
  pix(x, y, l) { const [X, Y] = this.px([x, y]).map(Math.round); for (const [a, b, w, h, c] of l) this.P.rect(X + a, Y + b, w, h, c); return this; }
  /* contraluz frío en el canto de atrás */
  contra() { const { w, h, d } = this.P, L = u32(LINEA), z = d.slice(), n = this.fino ? 2 : 1; for (let y = 2; y < h; y++) for (let x = 2; x < w; x++) { const i = y * w + x, c = z[i]; if (!c || c === L) continue; let q = 0; for (let s = 0; s < n && !q; s++) if (z[i - 1 - s] === L && !z[i - 2 - s] || z[i - w * (1 + s)] === L && y > 1 + s && !z[i - w * (2 + s)]) q = s ? .22 : .5; if (q) d[i] = (0xff000000 | ((c >> 16 & 255) + (226 - (c >> 16 & 255)) * q) << 16 | ((c >> 8 & 255) + (198 - (c >> 8 & 255)) * q) << 8 | ((c & 255) + (168 - (c & 255)) * q)) >>> 0; } return this; }
  canvas(hd) { if (!hd && this.k > 1.01) this.contra(); if (this.fino) this.P.outline(LINEA); const c = this.P.canvas(); if (!hd) c.hd = 0; return c; }
}
const MALLA = (x, y) => { const f = y >> 1, q = (x + (f & 1) * 2) & 3; return y & 1 ? (q === 0 ? 2 : 0) : q === 1 ? -1.6 : q === 3 ? 1.4 : 0; }, CUERO_T = (x, y) => (x * 7 + y * 13) % 11 === 0 ? .9 : 0;
const _gt = new Map(), guarda = (k, f) => { let c = _gt.get(k); if (c) _gt.delete(k); else { if (_gt.size > 360) _gt.delete(_gt.keys().next().value); c = f(); } _gt.set(k, c); return c; };
const lookKey = l => [l.skin, l.style, l.hair, l.tunic, l.cape ?? '', l.err || ''].join();
function tonos(l) {
  if (l.err) { const T = TYPES[l.err].r, t = q => mix(q, T[3], .22); return { piel: NOCHE5, pelo: NOCHE5, ropa: rampa(t('#7c78a0'), t('#4c4870'), t('#2c2848')), capa: rampa(t('#5c5480'), t('#38325a'), t('#201c38')), forro: rampa(t('#3c3458'), t('#262040'), t('#161228')), pant: NOCHE5, orla: [T[0], T[0], T[1], T[2], T[3]], guante: ACERO.map(c => mix(c, '#4c4468', .55)), bota: NOCHE5 }; }
  const S = SKINS[l.skin], H = HAIRS[l.hair], U = TUNICS[l.tunic], Q = l.cape != null ? TUNICS[l.cape] : [mix(U[1], '#6c3838', .3), mix(U[2], '#3a1c28', .35), mix(U[2], '#0e0a14', .5)], cla = [4, 5, 6].includes(l.tunic);
  return { piel: [mix(S[0], '#fff0d8', .4), S[0], mix(S[0], S[1], .4), S[1], mix(S[1], '#24141c', .6)], lobo: l.err ? NOCHE5 : LOBO, pelo: rampa(mix(H[0], '#ffe0a0', .16), H[0], H[1]), ropa: rampa(U[0], U[1], U[2]), capa: rampa(Q[0], Q[1], Q[2]), forro: rampa(mix(Q[1], '#4c3430', .4), mix(Q[2], '#2c1a22', .45), mix(Q[2], '#0c0810', .6)), pant: cla ? NOCHE5 : LINO5, orla: l.tunic === 4 ? ACERO : ORO5, guante: l.style === 4 ? ACERO : CUERO5, bota: cla ? CUERO5 : rampa('#6c5c50', '#3c322f', '#1e191c') };
}
const dorso = l => l.err ? 'errante' : l.style === 4 ? 'pesado' : l.style === 5 ? 'tunica' : 'ligero';

/* Capa y cintas: 4 fases de viento */
function manto(l, k, f) {
  return guarda('m' + lookKey(l) + k + f, () => {
    const F = new Figura(100 * k, 128 * k, k, Math.round(64 * k), Math.round(120 * k)), T = tonos(l), v = Math.sin(f * 1.5708) * 2.6, w = Math.cos(f * 1.5708) * 2, E = l.err, or = { orla: T.orla, donde: y => y > -34 };
    F.forma([[4, -78], [13, -72], [19, -54], [26 + v * .5, -34], [30 + v, -20 + w], [23 + v, -25], [19 + v, -15 + w], [12, -26], [6, -44]], T.forro, { suave: 0, so: 5 }).mancha([[14, -66], [18, -50], [20, -28], [15, -44]], T.forro, 4);
    if (E) F.forma([[-8, -80], [8, -80], [8, -50], [4, -22], [-3, -4 + w], [-6, -15], [-13 + v, 1], [-17, -12], [-26 + v, -2 + w], [-27, -17], [-39 + v, -11], [-35, -26], [-47 + v, -26 + w], [-34, -44], [-20, -66]], T.capa, { so: 6 });
    else F.forma([[-8, -80], [6, -80], [5, -58], [0, -32], [-3 + v * .4, -13 + w], [-9 + v * .6, -17], [-14 + v * .8, -8 - w], [-20 + v, -14], [-27 + v, -6 + w], [-32 + v, -14], [-41 + v, -10 - w], [-43 + v, -19], [-53 + v, -23 + w], [-45, -35], [-34, -50], [-21, -68]], T.capa, { so: 5, ...or });
    if (F.fino) { for (let i = 0; i < 9; i++) { const q = i / 8, x0 = -5 - q * 15, x1 = -8 - q * 36 + v, y1 = -13 - q * 9 - Math.sin(i * 2) * 3; F.mancha([[x0, -72 + q * 4], [(x0 + x1) / 2 - 2.4 - q * 3, -44 + q], [x1, y1], [(x0 + x1) / 2 - .9 - q * 3, -43 + q]], T.capa, i & 1 ? 3 : 1); } }
    F.mancha([[-6, -74], [-13, -50], [-20 + v, -12], [-16 + v, -11], [-8, -44]], T.capa, 3).mancha([[-14, -70], [-26, -46], [-37 + v, -14], [-32 + v, -13], [-20, -44]], T.capa, 3).mancha([[-10, -70], [-17, -52], [-27 + v, -16], [-25 + v, -15], [-14, -48]], T.capa, 1).mancha([[-20, -66], [-34, -46], [-46 + v, -22], [-40 + v, -26], [-28, -48]], T.capa, 1).mancha([[-4, -66], [-10, -40], [-12 + v, -12], [-9 + v, -14], [-5, -40]], T.capa, 4);
    if (!E) F.forma([[2, -62], [4, -42], [0, -26], [-3 + v * .4, -14 + w], [-9 + v * .6, -18], [-11, -30], [-7, -50]], T.forro, { so: 4 }).mancha([[-2, -54], [-7, -34], [-8 + v * .5, -18], [-3, -30]], T.forro, 4);
    F.testa(); if (l.style === 6 || l.style === 2) { const R = l.style === 6 ? T.orla : T.capa; for (const [a, b, c] of [[0, 1, 0], [6, .75, 1.6]]) { const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([-7 - t * 36 * b, -96 + a * t * 2 - Math.sin(t * 5.2 + f * 1.57 + c) * (2 + t * 5) + t * 4]); } const g = t => 1.7 - t * .8, up = p.map(([x, y], i) => [x, y - g(i / 9)]), dn = p.map(([x, y], i) => [x, y + g(i / 9)]).reverse(); F.forma(up.concat(dn), R, { so: 1.4, lu: 1 }); } }
    if (l.style === 3) F.forma([[-6, -103], [-15, -107], [-25, -103 + w * .5], [-30 + v, -91], [-37 + v, -81 + w], [-28 + v, -84], [-31 + v, -72 + w], [-23 + v, -80], [-19, -92], [-11, -96]], T.pelo, { so: 3 }).mancha([[-12, -103], [-22, -99], [-28 + v, -85], [-21, -95]], T.pelo, 1);
    if (l.style === 4) F.forma([[2, -106], [-6, -114], [-17, -114 + w * .5], [-27 + v, -106], [-31 + v, -95 + w], [-22 + v, -100], [-20 + v, -92], [-13, -101], [-7, -102]], rampa(HAIRS[l.hair][0], mix(HAIRS[l.hair][0], HAIRS[l.hair][1], .5), HAIRS[l.hair][1]), { so: 3 });
    return F.canvas();
  });
}
/* Piernas. pose 0 guardia, 1 zancada, 2 rodilla en tierra */
const PASOS = [{ l: [[6, -50], [16, -28], [17, -5]], c: [[-4, -50], [-10, -28], [-17, -5]] }, { l: [[7, -46], [24, -31], [24, -5]], c: [[-4, -46], [-15, -25], [-31, -7]] }, { l: [[6, -34], [19, -25], [18, -5]], c: [[-4, -34], [-7, -7], [-24, -5]] }];
function piernas(l, k, pose = 0) {
  return guarda('p' + lookKey(l) + k + pose, () => {
    const F = new Figura(84 * k, 62 * k, k, Math.round(44 * k), Math.round(56 * k)), T = tonos(l), pes = dorso(l) === 'pesado', J = PASOS[pose];
    for (const n of ['l', 'c']) {
      const [h, r, p] = J[n], osc = n === 'l', O = R => osc ? [R[1], R[2], R[2], R[3], R[4]] : R, tira = (a, b, g) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, x = -dy / d, y = dx / d, m = t => [a[0] + dx * t, a[1] + dy * t], q = (t, w) => { const [X, Y] = m(t); return [X + x * w, Y + y * w]; }; return [q(-.04, g[0]), q(.4, g[1]), q(1, g[2]), q(1.02, -g[2]), q(.4, -g[1]), q(-.04, -g[0])]; };
      F.forma(tira(h, r, [6, 6.4, 4.6]), O(T.pant), { suave: 1, so: 3.4 }).mancha([[h[0] - 1, h[1] + 4], [(h[0] + r[0]) / 2 + 1, (h[1] + r[1]) / 2], [r[0] + 1, r[1] - 3], [(h[0] + r[0]) / 2 + 3, (h[1] + r[1]) / 2 + 2]], O(T.pant), 3);
      if (pes) { const m = [h[0] + (r[0] - h[0]) * .45, h[1] + (r[1] - h[1]) * .45]; F.forma([[m[0] - 6, m[1] - 5], [m[0] + 6, m[1] - 5], [m[0] + 5, m[1] + 6], [m[0], m[1] + 8], [m[0] - 5, m[1] + 6]], O(T.ropa), { orla: T.orla }); }
      F.forma(tira(r, p, [5, 5.2, 3.8]), O(T.bota), { suave: 1, so: 3 }).trama(O(T.bota), CUERO_T); const d = pose === 2 && n === 'c';
      if (d) F.forma([[p[0] - 8, -8], [p[0] - 1, -9], [p[0] + 1, .5], [p[0] - 7, .5]], O(T.bota)); else F.forma([[p[0] - 4.6, p[1] - 3], [p[0] + 3.4, p[1] - 3], [p[0] + 5, -3.6], [p[0] + 10.5, -1.6], [p[0] + 10.5, .5], [p[0] - 5, .5]], O(T.bota), { so: 2 }).linea([[p[0] - 4.6, -.4], [p[0] + 10, -.4]], T.bota[4]);
      if (!d) { const m = t => [r[0] + (p[0] - r[0]) * t, r[1] + (p[1] - r[1]) * t], [a, b] = m(.3), [c, e] = m(.86); F.forma([[a - 2, b - 1], [a + 5, b - 1], [c + 4.4, e - 2], [c + 1.6, e + 2], [c - 1.6, e - 2]], O(ACERO), { orla: O(T.orla), so: 2 }); F.surco([[a + 1.4, b + 1.5], [c + 1.5, e - 2]], O(ACERO)).surco([[a - 1 + (c - a) * .3, b + (e - b) * .3], [a + 1.4 + (c - a) * .3, b + (e - b) * .3 + 1.2], [a + 4 + (c - a) * .3, b + (e - b) * .3]], O(ACERO)).surco([[a - .8 + (c - a) * .55, b + (e - b) * .5], [a + 1.4 + (c - a) * .55, b + (e - b) * .5 + 1.2], [a + 3.6 + (c - a) * .55, b + (e - b) * .5]], O(ACERO)); if (F.fino) for (const t of [.62, .8]) { const [x, y] = m(t); F.linea([[x - 4.2, y], [x - 1.4, y + .6]], O(CUERO5)[1]).linea([[x - 4.2, y + .6], [x - 1.4, y + 1.2]], O(CUERO5)[3]); } F.remache([[a + 1.4, b + .6]], O(T.orla)); }
      if (F.fino) F.linea([[p[0] - 4.6, -5.4], [p[0] + 4, -5]], O(CUERO5)[1]).linea([[p[0] - 4.6, -4.8], [p[0] + 4.4, -4.4]], O(CUERO5)[3]).pix(p[0] + 1, -6, [[0, 0, 3, 3, O(T.orla)[1]], [1, 1, 1, 1, LINEA]]);
      F.forma([[r[0] - 4.6, r[1] - 4], [r[0] + 1, r[1] - 7], [r[0] + 5.6, r[1] - 3], [r[0] + 4.6, r[1] + 3], [r[0] + .6, r[1] + 6], [r[0] - 4, r[1] + 2]], O(pes ? T.ropa : ACERO), { orla: O(T.orla), so: 2 }); { const R = O(pes ? T.ropa : ACERO); F.surco([[r[0] + .8, r[1] - 5], [r[0] + .4, r[1] + 4]], R).surco([[r[0] - 3.4, r[1] - 1], [r[0] + 4.4, r[1] - .4]], R).remache([[r[0] + .3, r[1] - 1]], O(T.orla)); }
    } return F.canvas();
  });
}
/* Cabello por peinado: masa de atrás y flequillo (contornos con puntas) */
const PELOS = {
  0: { m: [[10.5, -96], [12, -101], [7, -103], [5, -107], [0, -104.5], [-5, -106], [-7, -102], [-12, -101], [-10.5, -95], [-13, -90], [-9, -89], [-9, -83], [-5, -85], [-2, -89], [0, -95]], f: [[-3, -102], [7, -103], [12.4, -97], [11.6, -91.5], [9.4, -95], [6.6, -92], [4.4, -95.6], [1.6, -90.5], [0, -94], [-2, -86.5], [-4.6, -92]] },
  1: { m: [[10, -97], [9, -102.5], [2, -105.5], [-6, -104], [-11, -98], [-12.5, -88], [-12, -76], [-16, -64], [-11.5, -66], [-12, -57], [-7, -62], [-4, -59], [-3, -72], [-1, -88]], f: [[-3, -102], [6, -104], [12, -98], [12.4, -90], [12, -82], [10, -89], [8, -96], [4, -97.5], [1, -92], [0, -83], [-1.6, -76], [-4.6, -86]] },
  2: { m: [[10, -96], [11, -101], [7, -105], [2, -107.5], [-4, -107], [-10, -110], [-9, -105.4], [-15.6, -106], [-12.6, -101.6], [-19.6, -100], [-14, -96.6], [-19, -91], [-13, -91.6], [-15, -84], [-9.8, -86.4], [-8, -79], [-4.6, -85], [-1, -91], [1, -96]], f: [[-3, -102], [5, -104.5], [11.6, -100], [12.6, -92.6], [10.6, -96.4], [9, -91.4], [7, -97], [3.4, -97.4], [1, -90.6], [-.4, -95], [-2, -84], [-4.6, -92]] }
}; PELOS[3] = { m: [[10, -97], [8.5, -102.5], [2, -105], [-6, -104], [-10.5, -98], [-10.5, -91], [-7, -86], [-3, -88], [0, -95]], f: [[-4, -101], [6, -103.5], [12, -98], [12.4, -90], [10.4, -84], [9.6, -91], [7.4, -96], [3, -97], [0, -92], [-1.6, -83], [-4, -91]] }; PELOS[6] = PELOS[2];
const mix4 = (R, c, t) => R.map(q => mix(q, c, t));
function cabeza(F, l, T, ojos) {
  F.testa();
  const E = l.err, st = l.style, P = T.piel, H = T.pelo;
  if (E) {
    F.forma([[-6, -100], [-13, -112], [-3, -105], [2, -114], [5, -105], [13, -111], [10, -99]], T.orla, { so: 2 }); F.forma([[12, -92], [11, -101], [4, -107], [-6, -106], [-14, -98], [-14, -86], [-10, -78], [2, -75], [11, -80]], T.capa, { suave: 1, so: 4 }).mancha([[-8, -102], [-11, -90], [-7, -80], [-5, -90]], T.capa, 3); F.forma([[11, -92], [9, -99], [3, -101], [-3, -96], [-4, -87], [0, -80], [7, -79], [11, -85]], ['#241c3c', '#1a142e', '#100c1e', '#0a0814', '#06050c'], { suave: 1, so: 3 });
    const G = TYPES[E].r; if (F.fino) return void F.mota([[.4, -93.4], [6, -91], [5.4, -88.6], [2, -89.4]], G[2]).mota([[1.2, -92.6], [5.4, -90.8], [5, -89.2], [2.4, -89.8]], G[0]).mota([[2.8, -91.6], [4.6, -90.8], [4.2, -89.8], [3, -90.2]], '#ffffff').mota([[10.6, -93], [7.8, -91], [8, -88.8], [10.2, -89.4]], G[2]).mota([[10.2, -92], [8.4, -90.8], [8.6, -89.4], [9.8, -89.8]], G[0]); F.pix(3, -91, [[-2, -1, 1, 1, G[1]], [-1, 0, 3, 1, G[0]], [-1, 1, 3, 1, G[1]], [0, 0, 1, 1, '#ffffff']]).pix(9, -91, [[0, 0, 2, 1, G[0]], [-1, 1, 2, 1, G[1]], [1, -1, 1, 1, G[1]]]); return;
  }
  const pl = PELOS[st]; if (pl) { F.forma(pl.m, H, { so: 3.2, lu: 1.8 }); F.hebras(pl.m.filter((_, i) => st === 1 ? i % 2 === 0 : i & 1), st === 1 ? -3 : -1, st === 1 ? -101 : -96, H); if (st === 1) F.mancha([[-7, -98], [-9, -80], [-9, -62], [-6, -80]], H, 3); else F.mancha([[-6, -103], [-9, -95], [-7, -86], [-4, -94]], H, 3); }
  F.forma([[-3, -98], [7, -99], [10.4, -95], [10.2, -91], [12.4, -87.2], [10.6, -86], [10.4, -83], [9.6, -79.8], [6.4, -78], [2.4, -79.6], [-2.8, -85.6]], P, { so: 2.6, lu: 0 }).mancha([[-3, -98], [11, -99], [11, -94.6], [-2, -92.6]], P, 3, false).mancha([[1.6, -92.4], [7.4, -91.8], [7, -88.4], [2.2, -88.2]], P, 3, false).mancha([[-2.6, -87], [1.4, -86], [5.4, -82], [6, -78], [2.4, -79.4], [-2.8, -85.4]], P, 3, false);
  if (st !== 4 && st !== 5) F.forma([[-4, -91.4], [-1.6, -92], [-1.4, -87.4], [-3.4, -87]], P, { so: 1 });
  const iris = ['#8cb4cc', '#90b080', '#c89858', '#a488bc', '#b87458'][(l.hair + l.tunic) % 5], z = '#1c1424', bl = '#ffffff', c = H[3];
  /* cejas, ojos, nariz y boca: píxel a píxel */
  if (F.fino) {
    /* rostro adulto: ojos angostos bajo una ceja dura, nariz recta, pómulo y quijada marcados */
    if (ojos) { F.mota([[2.6, -91.4], [6.8, -90.8], [6.2, -89], [3.4, -89]], '#cfc6bc').mota([[4.3, -91.2], [6.1, -91], [5.9, -88.9], [4.5, -88.9]], mix(iris, z, .3)).mota([[4.9, -90.9], [5.7, -90.9], [5.7, -89.3], [4.9, -89.3]], z); F.mota([[8.7, -90.8], [10.3, -91.2], [10.1, -89.1], [8.9, -89.1]], '#cfc6bc').mota([[9, -90.9], [9.9, -91], [9.9, -89.1], [9, -89.1]], mix(iris, z, .45)); } else F.linea([[2.8, -89], [6.6, -88.9]], z).linea([[8.7, -89], [10.2, -89.1]], z);
    F.mota([[1.4, -93.2], [3.6, -93.8], [7.6, -91.8], [7.4, -90.9], [3.4, -92.2]], ojos ? z : c).mota([[8.5, -91.8], [10.6, -93.4], [10.8, -92.4], [8.6, -90.9]], ojos ? z : c); F.linea([[3, -88], [6, -87.8]], P[3]);
    F.linea([[8, -90.6], [8.4, -87.6]], P[3]).linea([[8.6, -86.4], [11, -86.2]], P[4]).linea([[10, -90.4], [11.4, -87.6]], P[1]); F.linea([[6.4, -83.2], [10, -83.6]], mix(P[4], '#3c1418', .4)).linea([[7.2, -81.8], [9.2, -82]], P[3]);
    F.linea([[2, -86.6], [5, -84.4]], P[3]).linea([[-2.8, -90.6], [-2.4, -88.6]], P[4]);
  } else {
  if (ojos) F.pix(4.6, -91, [[-2, 0, 4, 1, z], [-1, 1, 1, 2, bl], [0, 1, 1, 2, mix(iris, z, .45)], [1, 1, 1, 2, iris], [0, 3, 2, 1, P[3]]]).pix(9.4, -91, [[-1, 0, 2, 1, z], [-1, 1, 1, 2, mix(iris, z, .35)], [0, 1, 1, 2, bl]]); else F.pix(4.6, -91, [[-2, 2, 4, 1, z]]).pix(9.4, -91, [[-1, 2, 2, 1, z]]);
  F.pix(4.6, -91, [[-2, -2, 2, 1, c], [0, -1 - (F.k > 1.05 ? 1 : 0), 2, 1, c]]).pix(9.4, -91, [[-1, -1 - (F.k > 1.05 ? 1 : 0), 2, 1, c]]).pix(8.4, -85.4, [[-2, 0, 3, 1, mix(P[4], '#a03848', .35)]]).pix(10, -88.6, [[-1, 0, 1, 1, P[3]]]);
  }
  if (pl) F.forma(pl.f, H, { so: 2, lu: 1.6 }).hebras(pl.f.filter(([, y]) => y > -93), 4, -103, H).mancha([[-1, -100], [5, -102], [9, -99], [3, -99]], H, 0);
  if (st === 6) { F.forma([[-10.4, -97.6], [1, -97], [12.4, -98.2], [12.6, -95.8], [1, -94.4], [-10.4, -95]], T.orla, { so: 1.6, lu: 1 }); F.forma([[7.6, -100], [9.8, -96.6], [7.6, -93], [5.4, -96.6]], GEMA, { so: 2 }); }
  if (st === 4) { F.forma([[12.4, -94], [11.4, -102], [4, -107.6], [-5, -106.6], [-11.6, -100], [-12, -89], [-9, -81.6], [-3, -80.6], [-1.4, -87], [1, -92.6]], T.ropa, { suave: 0, so: 4, lu: 2.4, orla: T.orla }); F.forma([[1, -96.6], [12.8, -96.4], [13.6, -92.8], [1, -92.4], [-1.6, -87.6], [-3.6, -90]], ACERO, { so: 1.6 }).remache([[2, -94.6], [7, -95], [11.4, -94.8], [-1.4, -90.6]], T.orla).surco([[-8, -100], [-4, -90], [-6, -82]], T.ropa).surco([[-3, -105], [2, -98]], T.ropa).surco([[6, -105.4], [10, -98]], T.ropa); F.forma([[-6, -100], [-13, -108], [-14, -117], [-7, -110], [-1, -104]], T.orla, { so: 2 }); F.linea([[5, -107], [9, -97]], T.orla[1]); }
  if (st === 5) { F.forma([[12.6, -95], [10, -103], [3, -107.4], [-6, -107], [-17, -111], [-13, -102], [-13.6, -90], [-10, -80], [-2, -78.6], [-2.6, -87], [0, -94], [5, -98.6]], T.ropa, { so: 4, lu: 2, orla: T.orla }).mancha([[-6, -103], [-10, -92], [-7, -81], [-5, -92]], T.ropa, 3); if (F.fino) for (const [a, b, c, t] of [[-9, -8, -4, 1], [-12, -11, -8, 3], [2, -4, -4.6, 1], [5, -2, -3.4, 3], [-3, -7, -5, 1]]) F.mancha([[a, -105], [b, -94], [c, -82], [b + 1, -94]], T.ropa, t); }
}
/* Tronco, faldón y cabeza */
function tronco(l, k, ojos = 1) {
  return guarda('t' + lookKey(l) + k + ojos, () => {
    const F = new Figura(64 * k, 126 * k, k, Math.round(32 * k), Math.round(120 * k)), T = tonos(l), D = dorso(l), O = T.orla, pes = D === 'pesado', E = l.err;
    if (D === 'errante') { F.forma([[-10, -54], [9, -54], [15, -30], [19, -12], [12, -17], [9, -3], [3, -15], [-3, -1], [-7, -14], [-15, -5], [-16, -28]], T.ropa, { so: 4 }).mancha([[-3, -52], [-7, -26], [-5, -8], [0, -28]], T.ropa, 4).mancha([[5, -52], [8, -28], [9, -10], [12, -28]], T.ropa, 3); if (F.fino) for (const [a, b, t] of [[-8, -13, 1], [0, 0, 1], [3, 5, 3], [-5, -10, 3], [7, 14, 1]]) F.mancha([[a, -52], [(a + b) / 2 + .6, -30], [b, -10], [(a + b) / 2 - .6, -30]], T.ropa, t); }
    else if (D === 'tunica') { F.forma([[2, -54], [9, -54], [16, -32], [20, -14], [10, -17], [5, -34]], T.ropa, { so: 4, orla: O }).mancha([[5, -50], [10, -32], [14, -17], [8, -32]], T.ropa, 1).mancha([[8, -50], [14, -32], [18, -16], [12, -32]], T.ropa, 3); F.forma([[-10, -54], [4, -54], [2, -34], [-3, -14], [-20, -11], [-16, -32]], T.ropa, { so: 5, orla: O }).mancha([[-7, -50], [-12, -28], [-14, -14], [-8, -30]], T.ropa, 3); if (F.fino) for (const [a, b, t] of [[-9, -17, 1], [-4, -9, 1], [-1, -5, 3], [-7, -13, 3], [1, -1, 1]]) F.mancha([[a, -51], [(a + b) / 2 + .7, -32], [b, -16], [(a + b) / 2 - .7, -32]], T.ropa, t); }
    else {
      F.forma([[5, -53], [10, -53], [18, -40], [14, -33], [8, -38]], T.ropa, { orla: O }); F.forma([[-1, -53], [7, -53], [8, -40], [4, -29], [-1, -36]], pes ? LINO5 : T.capa, { so: 2.6, orla: O });
      F.forma(pes ? [[-11, -54], [1, -54], [1, -41], [-6, -31], [-18, -37]] : [[-10, -53], [0, -53], [-1, -41], [-8, -35], [-16, -40]], T.ropa, { so: 3.6, lu: 2, orla: O }); if (pes) F.linea([[-14, -45], [0, -46]], O[2]); F.surco([[-12.6, -42], [-8, -38.4], [-2.4, -42.6]], T.ropa).surco([[-8, -51], [-9, -40]], T.ropa).surco([[9, -48], [14.6, -39]], T.ropa).remache([[-5, -49], [-12, -44], [10.6, -44]], O); if (F.fino) F.mota([[3, -45], [4.8, -42], [3, -38], [1.4, -42]], O[2]).mota([[3, -44], [3.9, -42], [2.4, -41]], O[0]);
    }
    F.forma([[-8, -64], [8, -64], [8, -52], [-9, -52]], E ? T.capa : pes ? T.ropa : NOCHE5, { so: 3 }).trama(E ? T.capa : pes ? T.ropa : NOCHE5, MALLA).linea([[-7, -59], [7, -59]], E ? T.capa[4] : pes ? T.ropa[4] : NOCHE5[4]);
    /* peto en tres cuartos: el centro queda hacia el frente */
    F.forma([[-12, -76], [-5, -80], [7, -80], [12, -75], [12, -68], [8.4, -61], [3.4, -58.6], [-6, -61], [-11.6, -67]], T.ropa, { so: 4.4, lu: 2.2, orla: O }).mancha([[-9, -74], [-3, -76], [1, -72], [-3, -69], [-8, -70]], T.ropa, 1).mancha([[6, -76], [9, -74], [10, -70], [7, -70]], T.ropa, 1).linea([[4.4, -78], [4, -60]], T.ropa[4]).linea([[-10, -67.4], [-2, -64.4], [4, -65], [10, -68]], T.ropa[4]); if (pes || l.style === 6) F.linea([[-10, -66], [-2, -63], [4, -63.6], [9.4, -66.6]], O[2]);
    F.surco([[-10, -72], [-7, -76], [-2, -77.4]], T.ropa).surco([[-9, -69.4], [-5, -66.8], [0, -66], [3, -67]], T.ropa).surco([[-7, -64.6], [-2, -61.4], [3.6, -61]], T.ropa).surco([[6, -66.6], [9.6, -69]], T.ropa).surco([[5.4, -62.4], [8.6, -65]], T.ropa).surco([[-7, -72.6], [-4, -74], [-2, -72.4], [-4, -70.8], [-7, -72.6]], T.orla, 3, 1).remache([[-10, -74], [-9.6, -67.6], [-5, -62.4], [10.4, -74], [8.4, -63.6]], O); if (F.fino && !E) F.forma([[4, -77], [8, -71.6], [4, -65.6], [0, -71.6]], O, { so: 1.6 });
    F.forma([[4, -75.6], [7, -71.6], [4, -67], [1, -71.6]], E ? [TYPES[E].r[0], TYPES[E].r[0], TYPES[E].r[1], TYPES[E].r[2], TYPES[E].r[3]] : GEMA, { so: 1.6, lu: 1.6 });
    F.forma([[-9.4, -56], [8.6, -56], [9.4, -51], [-10, -51]], CUERO5, { so: 1.6, lu: 1 }).trama(CUERO5, CUERO_T); if (F.fino) for (let x = -8.6; x < 8.6; x += 1.6) F.pix(x, -55, [[0, 0, 2, 1, CUERO5[0]]]).pix(x, -52.2, [[0, 0, 2, 1, CUERO5[1]]]); F.forma([[1.6, -57], [6.6, -57], [6.6, -50], [1.6, -50]], O, { so: 2 }).pix(4, -54, [[0, 0, 1, 2, CUERO5[4]]]); if (!E) F.forma([[-9, -52], [-4.6, -52], [-4.4, -45.6], [-9.4, -45.6]], CUERO5, { so: 1.6 }).surco([[-9, -49.4], [-6.8, -48.4], [-4.6, -49.4]], CUERO5).remache([[-7, -48.6]], O);
    /* cuello alto */
    /* piel de lobo sobre los hombros, abierta al frente; gorguera de cuero en el cuello */
    if (D === 'ligero') { const Q = [[-16.6, -70], [-12, -67], [-8, -68], [-4.4, -70.6], [-1.6, -73.4]], Q2 = [[7.4, -74.6], [10, -70.8], [14, -70], [17, -73.4]]; F.forma([[-1, -84], [-7, -86.4], [-13, -83], [-16.4, -77], ...Q.flatMap(([x, y], i) => [[x, y], [x + 2.2, y - 5.4 + i * .4]]), [1.4, -77]], LOBO, { so: 3.4, lu: 2 }).hebras(Q, -4, -90, LOBO).hebras(Q.map(([x, y]) => [x + 2, y - 4]), -3, -91, LOBO); F.forma([[5, -83], [10, -83.4], [15, -80], ...Q2.slice().reverse().flatMap(([x, y]) => [[x, y], [x - 1.8, y - 4.4]]), [4.6, -78]], LOBO, { so: 2.8, lu: 2 }).hebras(Q2, 6, -90, LOBO); F.forma([[-2.4, -82], [6.4, -82], [7.4, -76.6], [3.6, -73.6], [-2.8, -76.4]], CUERO5, { so: 1.8 }).surco([[-2.2, -79], [3.4, -77.4], [6.8, -79.4]], CUERO5); }
    if (!E) F.forma([[-1, -88], [6, -86], [6, -80.6], [-2, -80.6]], T.piel, { so: 2 }).mancha([[-1, -88], [7, -86], [6, -81], [-1, -83]], T.piel, 3, false); if (D !== 'ligero') F.forma([[-12, -78], [-8, -84], [-2, -82.6], [5, -79.6], [9, -82], [12, -77], [6, -73], [-2, -73.6], [-9, -74]], T.capa, { so: 2.6, lu: 1.6 }).mancha([[-10, -78], [-5, -82], [0, -80], [-5, -80.6]], T.capa, 1).mancha([[-9, -76], [-3, -75], [6, -76.4], [-2, -76]], T.capa, 1).mancha([[2, -79], [7, -79.8], [10, -78], [6, -78.4]], T.capa, 1).mancha([[-6, -80], [0, -78], [4, -76], [-2, -76]], T.capa, 3);
    cabeza(F, l, T, ojos); return F.canvas();
  });
}
/* Brazo articulado: i 0 = cercano, 1 = lejano. Incluye la hombrera */
const HOMBRO = [[-9, -73], [10, -73]], LB = 15.5, LA = 15;
function brazo(l, k, i, hx, hy) {
  const [sx, sy] = HOMBRO[i]; let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || .01; const e = d > LB + LA - .6 ? (LB + LA - .6) / d : d < 8 ? 8 / d : 1; hx = Math.round(sx + dx * e); hy = Math.round(sy + dy * e);
  const c = guarda('b' + lookKey(l) + k + i + '|' + hx + '|' + hy, () => {
    dx = hx - sx; dy = hy - sy; d = Math.hypot(dx, dy); const a = (LB * LB - LA * LA + d * d) / (2 * d), h = Math.sqrt(Math.max(0, LB * LB - a * a)), bx = sx + dx * a / d, by = sy + dy * a / d, [ex, ey] = [[bx - dy * h / d, by + dx * h / d], [bx + dy * h / d, by - dx * h / d]].sort((p, q) => (q[1] - q[0] * .5) - (p[1] - p[0] * .5))[0];
    const xa = Math.min(sx - 21, ex - 8, hx - 8), ya = Math.min(sy - 25, ey - 8, hy - 8), xb = Math.max(sx + 15, ex + 8, hx + 8), yb = Math.max(sy + 16, ey + 8, hy + 8), ox = Math.round(-xa * k), oy = Math.round(-ya * k), F = new Figura((xb - xa) * k + 2, (yb - ya) * k + 2, k, ox, oy), T = tonos(l), pes = dorso(l) === 'pesado', osc = i === 1, O = R => osc ? [R[1], R[2], R[2], R[3], R[4]] : R, tira = (a, b, g, t0 = 0, t1 = 1) => { const X = b[0] - a[0], Y = b[1] - a[1], D = Math.hypot(X, Y) || 1, x = -Y / D, y = X / D, q = (t, w) => [a[0] + X * t + x * w, a[1] + Y * t + y * w]; return [q(t0, g[0]), q((t0 + t1) / 2, g[1]), q(t1, g[2]), q(t1, -g[2]), q((t0 + t1) / 2, -g[1]), q(t0, -g[0])]; }, S = [sx, sy], C = [ex, ey], M = [hx, hy];
    F.forma(tira(S, C, [4.4, 5, 4], 0, 1.08), O(l.style === 5 || l.err || pes ? T.ropa : l.style === 2 ? T.piel : T.pant), { suave: 1, so: 2.6 }); F.forma(tira(C, M, [3.6, 4, 3], -.08, 1), O(l.err ? T.ropa : T.piel), { suave: 1, so: 2.4 });
    F.forma(tira(C, M, [4.2, 4.8, 3.6], .14, .84), O(pes ? T.ropa : ACERO), { orla: O(T.orla), so: 2.6 }); if (F.fino) { const R = O(pes ? T.ropa : ACERO), m = (t, w) => [ex + (hx - ex) * t - (hy - ey) / LA * w, ey + (hy - ey) * t + (hx - ex) / LA * w]; for (const t of [.32, .5, .68]) F.surco([m(t, -3.6), m(t + .04, 0), m(t, 3.6)], R); F.remache([m(.41, 0), m(.59, 0)], O(T.orla)); } if (pes) F.forma([[ex - 4, ey - 3], [ex + 1, ey - 5], [ex + 5, ey], [ex, ey + 5], [ex - 5, ey + 2]], O(ACERO), { orla: O(T.orla), so: 2 });
    const g = pes ? 1.36 : l.style === 5 ? .95 : 1.16, p = q => q.map(([x, y]) => [sx + x * g, sy + y * g]);
    if (osc) F.forma(p([[-3, -7], [4, -8.6], [9.6, -4], [9, 4], [1, 4.6], [-3, 1]]), O(T.ropa), { orla: T.orla, so: 3 });
    else { F.forma(p([[-9.4, 2], [5, 2.4], [4, 8], [-1, 10.6], [-7.6, 8.4]]), T.ropa, { orla: T.orla, so: 2.6 }); F.forma(p([[-11, 1], [-9, -6.6], [-2, -10.4], [5, -7.4], [7.6, -1], [4, 4], [-5, 4.6]]), T.ropa, { orla: T.orla, so: 4, lu: 2.4 }).mancha(p([[-6, -5], [-1, -7.6], [2, -5], [-3, -2]]), T.ropa, 1).surco(p([[-9, -2], [-5, -7], [0, -8.4], [5, -5.6]]), T.ropa).surco(p([[-9, 1], [-3, 1.6], [3.4, 1], [6, -1.6]]), T.ropa).surco(p([[-6.6, 6.4], [-1, 8], [3.4, 5.6]]), T.ropa).remache(p([[-8.6, .6], [-3, 2.4], [3, 1.8], [-5.4, 4.8], [1.6, 5.2]]), T.orla); if (F.fino) F.mota(p([[-2, -6.6], [-.4, -3.6], [-2, -.4], [-3.6, -3.6]]), T.orla[2]).mota(p([[-2, -5.6], [-1.2, -3.8], [-2.6, -3]]), T.orla[0]); if (l.err) F.forma(p([[-7, -7], [-13, -18], [-1, -9]]), T.orla, { so: 2 }); if (pes) F.forma(p([[-10, -4], [-15, -13], [-4, -9.6]]), T.orla, { so: 2 }); }
    return { c: F.canvas(), ox, oy };
  }); return { ...c, x: hx, y: hy };
}
const puno = (l, k, i) => guarda('u' + lookKey(l) + k + i, () => { const F = new Figura(14 * k, 14 * k, k, Math.round(7 * k), Math.round(7 * k)), G = tonos(l).guante, R = i ? [G[1], G[2], G[2], G[3], G[4]] : G; F.forma([[-3.4, -2.6], [0, -3.8], [3.4, -2.4], [3.8, 1.4], [1, 3.8], [-3, 3]], R, { so: 2.2, lu: 1.4 }).linea([[-.6, -.4], [-1, 2]], R[4]).linea([[1.8, -.6], [1.4, 1.6]], R[4]); if (F.fino) { for (let q = 0; q < 4; q++) { const y = -2.6 + q * 1.5; F.mota([[-.6, y], [3, y + .1], [3.2, y + 1.1], [-.4, y + 1.1]], R[2]).linea([[-.4, y], [2.8, y + .1]], R[1]).linea([[-.4, y + 1.1], [3, y + 1.2]], R[4]); } F.mota([[-2.8, -1.6], [.6, -.6], [.8, .6], [-2.4, .4]], R[1]).linea([[-2.4, .6], [.8, .8]], R[4]).linea([[-3, 1.8], [-1, 2.8]], ACERO[2]); } return F.canvas(); });

/* ---------- Arma en la mano: se dibuja en el ángulo pedido con el puño como ancla ---------- */
const EMPUNE = { espada: -20, katana: -21, dagas: -16, guadana: -8, hacha: -18, mazo: -20, mandoble: -24, guanteletes: -4, lanza: -8, escudo: 0, arco: 13, baston: -10 };
const PESO_V = { espada: 1.02, katana: 1.02, dagas: 1.02, guadana: 1.04, hacha: 1, mazo: .98, mandoble: 1.14, guanteletes: .52, lanza: 1.16, escudo: .74, arco: .92, baston: 1.04 }, ANCHO_V = { guadana: 34, escudo: 40, arco: 38, mazo: 30, hacha: 28, baston: 25, mandoble: 24, dagas: 16, guanteletes: 18 };
function armaMano(w, k, ang, shut = false, hd = false) {
  ang = Math.round(ang); k = Math.round(k * PESO_V[w.f] * 20) / 20;
  return guarda(['a', w.f, w.t.join('+'), w.st, w.relic ? 1 : 0, k, ang, shut ? 1 : 0, hd].join('|'), () => {
    const a = ang * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), sc = [.82, .88, .92][w.st], kk = k * sc, g = EMPUNE[w.f], V = ANCHO_V[w.f] || 21, U = w.f === 'dagas' ? [-30, 34] : w.f === 'guanteletes' ? [-28, 34] : w.f === 'escudo' ? [-40, 42] : [-49, 52]; let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (const u of U) for (const v of [-V, V]) { const x = ((u - g) * cs + v * sn) * kk, y = (-(u - g) * sn + v * cs) * kk; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const ax = Math.ceil(4 - x0), ay = Math.ceil(4 - y0);
    const R = new Raster(Math.ceil(ax + x1 + 4), Math.ceil(ay + y1 + 4)); R.mano = 1; R.grp(ax - g * cs * kk, ay + g * sn * kk, ang, kk); const m = matiz(w), an = SHAPE[w.f](R, m, w.st, shut); if (kk > 1.1) adornos(R, w, an); volumen(R, clamp(12 * kk, 9, 26)); R.outline(LINEA); if (kk > 1.4) R.outline(LINEA); const c = R.canvas(); c.hd = hd ? 1 : 0; return { c, ax, ay, ang };
  });
}
/* Guardia [cercana, lejana]: mano en unidades y ángulo del arma, con el rival a la derecha */
const GUARDIA = {
  espada: [[-26, -53, 126], [32, -58, 58]], katana: [[-27, -58, 140], [32, -62, 38]], dagas: [[-24, -60, 146], [32, -63, 40]], guadana: [[-27, -54, 106], [31, -58, 72]], hacha: [[-27, -52, 120], [31, -56, 62]], mazo: [[-27, -50, 126], [31, -54, 56]], mandoble: [[-27, -50, 128], [30, -54, 52]], guanteletes: [[-20, -62, 122], [30, -68, 50]], lanza: [[-27, -52, 100], [30, -56, 32]], escudo: [[-25, -56, 90], [30, -58, 90]], arco: [[-26, -62, 146], [33, -66, 18]], baston: [[-27, -53, 98], [32, -56, 82]]
};
const claseArma = f => FILO.includes(f) ? 'tajo' : PESADO.includes(f) ? 'mazazo' : f === 'lanza' ? 'estocada' : f === 'arco' ? 'tiro' : f === 'baston' ? 'conjuro' : 'golpe';
/* el peleador se dibuja en pixel fino: dos por unidad de pantalla */
const escala = u => Math.round(u * 40) / 20;
class Luchador {
  constructor(look, s) { this.l = look; this.s = s; this.m = s ? -1 : 1; this.ox = this.oy = this.sx = 0; this.vis = 1; this.cae = 0; this.golpe = -1; this.t = s * 900; this.h = [0, 1].map(() => ({ x: 0, y: 0, a: 0 })); this.g = [null, null]; this.est = [[], []]; }
  guardia(i, w) { return GUARDIA[w ? w.f : 'guanteletes'][i]; }
  /* la guardia cambia poco a poco cuando cambia el arma */
  update(dt, W) { const q = Math.min(1, dt / 110); for (const i of [0, 1]) { const t = this.guardia(i, W[i]), g = this.g[i] ||= [...t]; for (let k = 0; k < 3; k++) g[k] += (t[k] - g[k]) * q; } }
  /* posición de la mano i en unidades y ángulo del arma */
  mano(i, w, T = Clock.t) { const t = this.guardia(i, w), g = this.g[i] || t, h = this.h[i], br = OPTS.calm ? 0 : Math.sin((T + this.t) / 430 + i * .7) * .9; return { x: g[0] + h.x, y: g[1] + h.y + br + this.cae * 6, a: g[2] + h.a, base: t[2] }; }
  /* lleva la mano i a un gesto {x, y, a} */
  mueve(i, to, ms, f = t => t) { const h = this.h[i], a = { ...h }; return tween(ms / (G.opts.fast ? 1.6 : 1), t => { const q = f(t); for (const k of ['x', 'y', 'a']) h[k] = lerp(a[k], to[k] ?? 0, q); }); }
  /* deja listas las piezas para que el primer cuadro no se trabe */
  prepara(u) { const k = escala(u); if (!this.l.err) for (const p of [0, 1]) piernas(this.l, k, p); for (let f = 0; f < 4; f++) manto(this.l, k, f); tronco(this.l, k, true); tronco(this.l, k, false); }
  dibuja(cx, X, Y, u, W, D) {
    if (this.vis <= 0) return; const k = escala(u), E = !!this.l.err, T = Clock.t + this.t, fase = OPTS.calm ? 0 : Math.floor(T / 190) & 3, corre = Math.abs(this.ox) > 8, pose = this.cae > .4 ? 2 : corre ? 1 : 0, br = OPTS.calm ? 0 : Math.sin(T / 430) * .7 + (E ? Math.sin(T / 620) * 2.4 - 3 : 0), ba = Math.round((br + (corre && !E ? 4 : 0) + this.cae * 16) * k);
    X = par(X + this.ox + this.sx); Y = par(Y + this.oy); cx.save(); cx.globalAlpha = clamp(this.vis, 0, 1); if (this.cae > 0) { cx.beginPath(); cx.rect(X - 200, Y - 300, 400, 302); cx.clip(); } cx.translate(X, Y); cx.scale(this.m / 2, .5); const pon = (c, ox, oy, dy) => cx.drawImage(c, -Math.round(ox * k), dy - Math.round(oy * k));
    pon(manto(this.l, k, corre ? (fase | 1) : fase), 64, 120, ba); if (!E) pon(piernas(this.l, k, pose), 44, 56, 0);
    for (const i of [1, 0]) {
      const w = W[i], p = this.mano(i, w), b = brazo(this.l, k, i, p.x, p.y), d = w && D[i], hx = Math.round(b.x * k), hy = Math.round(b.y * k) + ba, funda = w && (w.f === 'guanteletes' || w.f === 'escudo'), arma = () => { if (w && d && d.vis > 0 && d.sc > 0) this.arma(cx, w, k, p, hx + (d.ox || 0) * this.m * 2, hy + (d.oy || 0) * 2, d, i); }, pu = () => { const c = puno(this.l, k, i); cx.drawImage(c, hx - Math.round(7 * k), hy - Math.round(7 * k)); };
      if (!i) pon(tronco(this.l, k, T % 3800 > 130), 32, 120, ba); if (!funda) arma(); cx.drawImage(b.c, -b.ox, ba - b.oy); pu(); if (funda) arma();
    } cx.restore();
  }
  arma(cx, w, k, p, x, y, d, i) {
    const S = armaMano(w, k, p.base, (d.blink || 0) % 4200 < 130), gira = p.a - p.base + (d.gira || 0), pinta = (im, gr, al) => { cx.save(); cx.globalAlpha *= al; cx.translate(Math.round(x), Math.round(y)); if (gr) cx.rotate(-gr * Math.PI / 180); if (d.sc < 1) cx.scale(d.sc, d.sc); cx.drawImage(im, -S.ax, -S.ay); cx.restore(); };
    /* estela del golpe */
    const e = this.est[i]; if (this.golpe === i && !OPTS.calm) { const c = silhouette(S.c, TYPES[w.t[0]].r[1]); e.forEach((g, n) => pinta(c, g, .12 + n * .1)); e.push(gira); if (e.length > 5) e.shift(); } else if (e.length) e.length = 0;
    pinta(d.sc < 1 || (d.fl > 0 && !OPTS.calm && Math.floor(d.fl / 45) & 1) ? silhouette(S.c, '#ffffff') : S.c, gira, clamp(d.vis, 0, 1));
  }
}
/* Retrato de cuerpo entero (menús, creación, presentación). view 'back' = mirando al otro lado; armas = [arma, arma] opcional */
const _bp = new Map();
function bigPerson(look, view = 'front', size = 64, armas = []) {
  const key = lookKey(look) + view + size + armas.map(w => w ? [w.f, w.t, w.st].join() : '').join('/'); let c = _bp.get(key); if (c) return c; if (_bp.size > 60) _bp.clear();
  const q = size * 2, k = Math.floor((q - 3) / 108 * 20) / 20, x = (c = mk(q, q)).getContext('2d'); c.hd = 1; x.translate(Math.round(q * .53), q - 2); if (view === 'back') { x.translate(-Math.round(q * .06), 0); x.scale(-1, 1); } const pon = (im, ox, oy) => x.drawImage(im, -Math.round(ox * k), -Math.round(oy * k));
  pon(manto(look, k, 0), 64, 120); if (!look.err) pon(piernas(look, k), 44, 56); for (const i of [1, 0]) { const w = armas[i], g = w ? GUARDIA[w.f][i] : [[-21, -49], [26, -50]][i], b = brazo(look, k, i, g[0], g[1]), hx = Math.round(b.x * k), hy = Math.round(b.y * k); if (!i) pon(tronco(look, k), 32, 120); if (w) { const a = armaMano(w, k, g[2]); x.drawImage(a.c, hx - a.ax, hy - a.ay); } x.drawImage(b.c, -b.ox, -b.oy); x.drawImage(puno(look, k, i), hx - Math.round(7 * k), hy - Math.round(7 * k)); } _bp.set(key, c); return c;
}

/* ---------- Armas en las manos sobre el mapa ---------- */
const MANO_MAPA = { down: [[3.2, 8.4, 122], [12.8, 8.4, 58]], up: [[12.8, 8.4, 58], [3.2, 8.4, 122]], left: [[7.6, 8.8, 142], [11.5, 8.4, 46]], right: [[8.4, 8.8, 38], [4.5, 8.4, 134]] };
function armasMapa(cx, look, W, dir, fr, X, Y, atras) {
  const P = MANO_MAPA[dir], lado = dir === 'left' || dir === 'right'; for (const i of [1, 0]) { const w = W[i]; if (!w || (lado ? (i === 1) !== atras : atras !== (dir === 'up'))) continue; const p = P[i], paso = fr === 1 ? 1 : fr === 2 ? -1 : 0, mx = lado ? (dir === 'left' ? -1 : 1) * paso * (i ? -1.5 : 1.5) : 0, x = par(X + p[0] + mx), y = par(Y + p[1] - (fr ? .5 : 0)), a = armaMano(w, .68, w.f === 'escudo' ? 90 : p[2], false, true); cx.drawImage(a.c, x - Math.round(a.ax) / 2, y - Math.round(a.ay) / 2); if (!atras && w.f !== 'escudo' && w.f !== 'guanteletes') { const S = SKINS[look.skin]; cx.fillStyle = '#2c1a20'; cx.fillRect(x - 1.5, y - 1.5, 3, 3); cx.fillStyle = S[0]; cx.fillRect(x - 1, y - 1, 2, 2); cx.fillStyle = S[1]; cx.fillRect(x - 1, y + .5, 2, .5); } }
}
