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
  testa(si = 1) { this.z = si ? [1, -82.2, .79] : null; return this; }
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
      if (!M[n]) { if (o.ln !== null && (en(i - 1, j) || en(i + 1, j) || en(i, j - 1) || en(i, j + 1))) P.d[z] = P.d[z] ? o.sua ? C[6] : C.borde : u32(LINEA); continue; }
      const filo = !en(i - 1, j) || !en(i + 1, j) || !en(i, j - 1) || !en(i, j + 1), ar = Math.min(A[n], U[n]) < 1.5 && T[n] < .5, ab = !en(i + 1, j + 1) || !en(i, j + 1); let t = .5 + T[n] ** .86 * 7.5 - (ar ? lu * .7 : 0); if (!lu) t = Math.max(2.2, t - .6); if (this.piso) t += clamp((Y - this.oy) / k / 60 + 1, 0, 1) * 1.1 - .3; t = clamp(t, 0, 8); T[n] = t;
      if (G && (!o.donde || o.donde((Y - this.oy) / k)) && filo) { M[n] = 2; P.d[z] = G[Math.round(clamp(t * 1.05 - .6, 0, 7))]; continue; }
      P.d[z] = ab && T[n] > 5 && A[n] + B[n] > 9 && lu ? C.rebote : C[Math.round(t)];
    }
    this.M = { m: M, t: T, x: x0, y: y0, w, h }; return this;
  }
  /* mancha de sombra (3, 4) o luz (0, 1) sobre la última pieza */
  mancha(pts, R, tono, suave = true) { return this.forma(pts, R, { tono: [-3, -1.8, 0, 1.7, 3][tono], suave, seco: this.k < 1 }); }
  /* plano de color liso, recortado a la última pieza (para rostros: planos limpios en vez de degradado) */
  plano(pts, c) { const V = this.M, P = this.P, L = u32(c), q = pts.map(p => this.px(p)); for (let j = 0; j < V.h; j++) { const y = V.y + j + .5, e = []; if (y < 0 || y >= P.h) continue; for (let i = 0, l = q.length - 1; i < q.length; l = i++) { const [a, b] = q[i], [d, f] = q[l]; if ((b > y) !== (f > y)) e.push((d - a) * (y - b) / (f - b) + a); } e.sort((a, b) => a - b); for (let i = 0; i + 1 < e.length; i += 2) for (let x = Math.max(0, Math.ceil(e[i] - .5)); x + .5 <= e[i + 1] && x < P.w; x++) { const n = j * V.w + x - V.x; if (x >= V.x && x < V.x + V.w && V.m[n] === 1) P.d[(V.y + j) * P.w + x] = L; } } return this; }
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
  hebras(pts, cx, cy, R, g = 0) { if (!this.fino) return this; pts.forEach(([x, y], i) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; for (const [s, t0, t1, w, tn] of g ? [[-.9, .3, .97, .8, 1], [1.5, .2, .98, .8, 3]] : [[-1.5, .25, .9, .5, 1], [1.3, .3, .95, .55, 3], [.1, .45, .85, .35, 1], [2.7, .15, .7, .4, 3]]) this.mancha([[cx + dx * t0 + nx * s, cy + dy * t0 + ny * s], [cx + dx * (t0 + t1) / 2 + nx * (s + w), cy + dy * (t0 + t1) / 2 + ny * (s + w)], [cx + dx * t1 + nx * s * .25, cy + dy * t1 + ny * s * .25], [cx + dx * (t0 + t1) / 2 + nx * (s - w), cy + dy * (t0 + t1) / 2 + ny * (s - w)]], R, tn, false); }); return this; }
  /* puntos sueltos en píxeles, medidos desde una unidad */
  pix(x, y, l) { const [X, Y] = this.px([x, y]).map(Math.round); for (const [a, b, w, h, c] of l) this.P.rect(X + a, Y + b, w, h, c); return this; }
  /* contraluz frío en el canto de atrás */
  contra() { const { w, h, d } = this.P, L = u32(LINEA), z = d.slice(), n = this.fino ? 2 : 1; for (let y = 2; y < h; y++) for (let x = 2; x < w; x++) { const i = y * w + x, c = z[i]; if (!c || c === L) continue; let q = 0; for (let s = 0; s < n && !q; s++) if (z[i - 1 - s] === L && !z[i - 2 - s] || z[i - w * (1 + s)] === L && y > 1 + s && !z[i - w * (2 + s)]) q = s ? .22 : .5; if (q) d[i] = (0xff000000 | ((c >> 16 & 255) + (226 - (c >> 16 & 255)) * q) << 16 | ((c >> 8 & 255) + (198 - (c >> 8 & 255)) * q) << 8 | ((c & 255) + (168 - (c & 255)) * q)) >>> 0; } return this; }
  canvas(hd) { if (!hd && this.k > 1.01) this.contra(); if (this.fino) this.P.outline(LINEA); const c = this.P.canvas(); if (!hd) c.hd = 0; return c; }
}
const MALLA = (x, y) => { const f = y >> 1, q = (x + (f & 1) * 2) & 3; return y & 1 ? (q === 0 ? 2 : 0) : q === 1 ? -1.6 : q === 3 ? 1.4 : 0; }, CUERO_T = (x, y) => (x * 7 + y * 13) % 11 === 0 ? .9 : 0;
const _gt = new Map(), guarda = (k, f) => { let c = _gt.get(k); if (c) _gt.delete(k); else { if (_gt.size > 640) _gt.delete(_gt.keys().next().value); c = f(); } _gt.set(k, c); return c; };
const lookKey = l => [l.skin, l.style, l.hair, l.tunic, l.cape ?? '', l.err || '', l.dor || '', l.tinte || ''].join();
function tonos(l) {
  if (l.err) { const T = TYPES[l.err].r, t = q => mix(q, T[l.tinte ? 2 : 3], l.tinte || .22); return { piel: NOCHE5, lobo: NOCHE5, pelo: NOCHE5, ropa: rampa(t('#7c78a0'), t('#4c4870'), t('#2c2848')), capa: rampa(t('#5c5480'), t('#38325a'), t('#201c38')), forro: rampa(t('#3c3458'), t('#262040'), t('#161228')), pant: NOCHE5, orla: [T[0], T[0], T[1], T[2], T[3]], guante: ACERO.map(c => mix(c, '#4c4468', .55)), bota: NOCHE5 }; }
  const S = SKINS[l.skin], H = HAIRS[l.hair], U = TUNICS[l.tunic], Q = l.cape != null ? TUNICS[l.cape] : [mix(U[1], '#6c3838', .3), mix(U[2], '#3a1c28', .35), mix(U[2], '#0e0a14', .5)], cla = [4, 5, 6].includes(l.tunic);
  return { piel: [mix(S[0], '#fff0d8', .4), S[0], mix(S[0], S[1], .4), S[1], mix(S[1], '#24141c', .6)], lobo: l.err ? NOCHE5 : LOBO, pelo: rampa(mix(H[0], '#ffe0a0', .16), H[0], H[1]), ropa: rampa(U[0], U[1], U[2]), capa: rampa(Q[0], Q[1], Q[2]), forro: rampa(mix(Q[1], '#4c3430', .4), mix(Q[2], '#2c1a22', .45), mix(Q[2], '#0c0810', .6)), pant: cla ? NOCHE5 : LINO5, orla: l.tunic === 4 ? ACERO : ORO5, guante: l.style === 4 ? ACERO : CUERO5, bota: cla ? CUERO5 : rampa('#6c5c50', '#3c322f', '#1e191c') };
}
const dorso = l => l.err ? 'errante' : l.style === 4 ? 'pesado' : l.style === 5 ? 'tunica' : 'ligero';

/* Capa y cintas: 4 fases de viento */
/* vuelo de la capa: f trae el cuadro del viento (0-3) y, de 4 en 4, cuánto la levanta el movimiento (0 quieta, 1 al correr, 2 en el aire o al caer, 3 barrida al frente) */
const VUELO = [0, .42, .8, -.42], LM = 86, LE = 86;
const vuelo = (f, px, py) => { const g = VUELO[f >> 2]; return g ? l => l.map(([x, y]) => { const d = Math.max(0, y - py) / 70, a = g * Math.min(1.15, d ** .8), c = Math.cos(a), s = Math.sin(a), X = x - px, Y = y - py; return [px + X * c - Y * s, py + X * s + Y * c + (g > 0 ? Math.sin(d * 5 + f * 1.57) * 2.4 * d : 0)]; }) : l => l; };
function manto(l, k, f) {
  return guarda('m' + lookKey(l) + k + f, () => {
    const F = new Figura(124 * k, 128 * k, k, Math.round(LM * k), Math.round(120 * k)), T = tonos(l), v = Math.sin(f * 1.5708) * 2.6, w = Math.cos(f * 1.5708) * 2, E = l.err, Q = vuelo(f, -4, -74), or = { orla: T.orla, donde: y => y > (f > 7 ? -64 : f > 3 ? -50 : -34) };
    F.forma(Q([[4, -78], [13, -72], [19, -54], [26 + v * .5, -34], [30 + v, -20 + w], [23 + v, -25], [19 + v, -15 + w], [12, -26], [6, -44]]), T.forro, { suave: 0, so: 5 }).mancha(Q([[14, -66], [18, -50], [20, -28], [15, -44]]), T.forro, 4);
    if (E) F.forma(Q([[-8, -80], [8, -80], [8, -50], [4, -22], [-3, -4 + w], [-6, -15], [-13 + v, 1], [-17, -12], [-26 + v, -2 + w], [-27, -17], [-39 + v, -11], [-35, -26], [-47 + v, -26 + w], [-34, -44], [-20, -66]]), T.capa, { so: 6 });
    else F.forma(Q([[-8, -80], [6, -80], [5, -58], [0, -32], [-3 + v * .4, -13 + w], [-9 + v * .6, -17], [-14 + v * .8, -8 - w], [-20 + v, -14], [-27 + v, -6 + w], [-32 + v, -14], [-41 + v, -10 - w], [-43 + v, -19], [-53 + v, -23 + w], [-45, -35], [-34, -50], [-21, -68]]), T.capa, { so: 5, ...or });
    if (F.fino) { for (let i = 0; i < 9; i++) { const q = i / 8, x0 = -5 - q * 15, x1 = -8 - q * 36 + v, y1 = -13 - q * 9 - Math.sin(i * 2) * 3; F.mancha(Q([[x0, -72 + q * 4], [(x0 + x1) / 2 - 2.4 - q * 3, -44 + q], [x1, y1], [(x0 + x1) / 2 - .9 - q * 3, -43 + q]]), T.capa, i & 1 ? 3 : 1); } }
    F.mancha(Q([[-6, -74], [-13, -50], [-20 + v, -12], [-16 + v, -11], [-8, -44]]), T.capa, 3).mancha(Q([[-14, -70], [-26, -46], [-37 + v, -14], [-32 + v, -13], [-20, -44]]), T.capa, 3).mancha(Q([[-10, -70], [-17, -52], [-27 + v, -16], [-25 + v, -15], [-14, -48]]), T.capa, 1).mancha(Q([[-20, -66], [-34, -46], [-46 + v, -22], [-40 + v, -26], [-28, -48]]), T.capa, 1).mancha(Q([[-4, -66], [-10, -40], [-12 + v, -12], [-9 + v, -14], [-5, -40]]), T.capa, 4);
    if (!E) F.forma(Q([[2, -62], [4, -42], [0, -26], [-3 + v * .4, -14 + w], [-9 + v * .6, -18], [-11, -30], [-7, -50]]), T.forro, { so: 4 }).mancha(Q([[-2, -54], [-7, -34], [-8 + v * .5, -18], [-3, -30]]), T.forro, 4);
    F.testa(); if (l.style === 6 || l.style === 2) { const R = l.style === 6 ? T.orla : T.capa; for (const [a, b, c] of [[0, 1, 0], [6, .75, 1.6]]) { const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([-7 - t * 36 * b, -96 + a * t * 2 - Math.sin(t * 5.2 + f * 1.57 + c) * (2 + t * 5) + t * 4]); } const g = t => 1.7 - t * .8, up = p.map(([x, y], i) => [x, y - g(i / 9)]), dn = p.map(([x, y], i) => [x, y + g(i / 9)]).reverse(); F.forma(up.concat(dn), R, { so: 1.4, lu: 1 }); } }
    if (l.style === 3) F.forma([[-6, -103], [-15, -107], [-25, -103 + w * .5], [-30 + v, -91], [-37 + v, -81 + w], [-28 + v, -84], [-31 + v, -72 + w], [-23 + v, -80], [-19, -92], [-11, -96]], T.pelo, { so: 3 }).mancha([[-12, -103], [-22, -99], [-28 + v, -85], [-21, -95]], T.pelo, 1);
    if (l.style === 4) F.forma([[2, -106], [-6, -114], [-17, -114 + w * .5], [-27 + v, -106], [-31 + v, -95 + w], [-22 + v, -100], [-20 + v, -92], [-13, -101], [-7, -102]], rampa(HAIRS[l.hair][0], mix(HAIRS[l.hair][0], HAIRS[l.hair][1], .5), HAIRS[l.hair][1]), { so: 3 });
    return F.canvas();
  });
}
/* Piernas: 0 firme, 1 y 2 zancada y rodilla, 3 guardia abierta, 4 carga, 5 a fondo, 6 salto, 7 remate bajo, 8 otra zancada, 9 cede */
const PASOS = [{ l: [[6, -50], [18.5, -30], [17.5, -5]], c: [[-4, -50], [-11, -29], [-20, -5]] }, { l: [[7, -46], [25, -31], [24, -5]], c: [[-4, -46], [-15, -25], [-32, -7]] }, { l: [[6, -34], [19, -25], [18, -5]], c: [[-4, -34], [-7, -7], [-24, -5]] },
  { l: [[6, -46], [22, -29], [24, -5]], c: [[-4, -46], [-17, -26], [-30, -5]] }, { l: [[4, -45], [20, -28], [31, -5]], c: [[-6, -45], [-20, -26], [-20, -5]] }, { l: [[8, -38], [31, -30], [33, -5]], c: [[-3, -38], [-21, -22], [-41, -5]] }, { l: [[6, -50], [25, -37], [15, -16]], c: [[-4, -50], [-17, -30], [-35, -20]] },
  { l: [[6, -34], [28, -28], [28, -5]], c: [[-4, -34], [-16, -12], [-37, -5]] }, { l: [[6, -47], [15, -25], [3, -5]], c: [[-4, -47], [-3, -24], [-23, -17]] }, { l: [[4, -47], [22, -32], [30, -5]], c: [[-6, -47], [-22, -29], [-25, -5]] },
  { l: [[6, -48], [14, -27], [7, -5]], c: [[-4, -48], [-1, -26], [-13, -7]] }, { l: [[7, -50], [25, -45], [17, -26]], c: [[-3, -50], [11, -39], [-5, -25]] }, { l: [[10, -33], [35, -31], [38, -5]], c: [[-2, -33], [-23, -18], [-46, -5]] }, { l: [[7, -48], [28, -47], [39, -29]], c: [[-4, -48], [-22, -39], [-41, -31]] }, { l: [[6, -43], [25, -29], [33, -5]], c: [[-4, -43], [-24, -27], [-34, -5]] },
  /* 15 patada, 16 paso cruzado */
  { l: [[6, -49], [24, -41], [43, -44]], c: [[-4, -49], [-10, -27], [-15, -5]] }, { l: [[6, -44], [16, -22], [-6, -5]], c: [[-4, -44], [14, -29], [27, -5]] },
  /* 17 patada en el aire, 18 barrida a ras de suelo, 19 rodilla en alto */
  { l: [[7, -47], [27, -46], [43, -41]], c: [[-3, -47], [10, -33], [-11, -26]] }, { l: [[8, -31], [28, -18], [45, -5]], c: [[-4, -31], [15, -26], [-6, -5]] }, { l: [[6, -47], [27, -44], [23, -22]], c: [[-4, -47], [-9, -27], [-16, -5]] }];
/* la cadera de cada postura mueve al tronco */
const CADERA = PASOS.map(({ l, c }) => [(l[0][0] + c[0][0]) / 2 - 1, l[0][1] + 50]);
function piernas(l, k, pose = 0) {
  return guarda('p' + lookKey(l) + k + pose, () => {
    const F = new Figura(108 * k, 62 * k, k, Math.round(56 * k), Math.round(56 * k)), T = tonos(l), pes = dorso(l) === 'pesado', J = PASOS[pose];
    for (const n of ['l', 'c']) {
      const [h, r, p] = J[n], osc = n === 'l', O = R => osc ? [R[1], R[2], R[2], R[3], R[4]] : R, tira = (a, b, g) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, x = -dy / d, y = dx / d, m = t => [a[0] + dx * t, a[1] + dy * t], q = (t, w) => { const [X, Y] = m(t); return [X + x * w, Y + y * w]; }; return [q(-.04, g[0]), q(.4, g[1]), q(1, g[2]), q(1.02, -g[2]), q(.4, -g[1]), q(-.04, -g[0])]; };
      /* muslo ancho que se cierra en la rodilla; pantorrilla con curva y tobillo delgado */
      const eje = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1; return (t, w) => [a[0] + dx * t + dy / q * w, a[1] + dy * t - dx / q * w]; }, U = eje(h, r), V = eje(r, p), PT = O(T.pant), BT = O(T.bota), AC = O(ACERO), OR = O(T.orla), PL = O(pes ? T.ropa : ACERO), d = pose === 2 && n === 'c';
      F.forma([U(-.05, 6.4), U(.35, 7.4), U(.75, 5.6), U(1.05, 4.2), U(1.05, -4), U(.7, -5.4), U(.3, -6.8), U(-.05, -6)], PT, { suave: 1, so: 3.8 }).mancha([U(.1, -1), U(.5, -.4), U(.95, -.6), U(.9, -3), U(.4, -4.6)], PT, 3).mancha([U(.2, 5), U(.5, 5.2), U(.8, 3.6), U(.5, 3)], PT, 1); if (F.fino) F.linea([U(.62, 5), U(.7, 1), U(.66, -3)], PT[4]).linea([U(.8, 4.4), U(.86, .6)], PT[4]);
      /* quijote: placa sobre el muslo */
      F.forma([U(.3, 5), U(.36, 7.2), U(.78, 5.6), U(.9, 2), U(.8, -2.4), U(.44, -3.4), U(.34, .6)], PL, { orla: OR, so: 3 }).mancha([U(.42, 5.6), U(.76, 4.2), U(.78, 2.4), U(.42, 3)], PL, 1);
      F.forma([V(-.04, 4), V(.22, 4.6), V(.5, 4), V(.86, 2.9), V(1.04, 3), V(1.04, -3), V(.84, -2.9), V(.5, -4.4), V(.26, -5.2), V(-.04, -4)], BT, { suave: 1, so: 3 }).trama(BT, CUERO_T);
      if (d) F.forma([[p[0] - 8, -8], [p[0] - 1, -9], [p[0] + 1, .5], [p[0] - 7, .5]], BT);
      else {
        /* bota: talón, empeine y punta; escarpe de láminas encima */
        const [x, y] = p, g = y < -12 ? .75 : y < -6 ? .3 : 0, co = Math.cos(g), se = Math.sin(g), Z = l => l.map(([a, b]) => { a -= 0; b += 5; return [x + a * co - b * se, y + a * se + b * co]; }); F.forma(Z([[-3.6, -7], [3.2, -7], [4.4, -4.6], [8.6, -3], [11.8, -.8], [11.6, .5], [-4.4, .5], [-4.8, -2.4]]), BT, { so: 2 }); F.forma(Z([[-.4, -6.4], [3.4, -7], [5, -4.8], [9, -3.1], [11.6, -1], [7, -.9], [3, -1.4], [.4, -2.6]]), AC, { orla: OR, so: 1.6 }); if (F.fino) F.linea(Z([[3.2, -4.4], [4, -1.4]]), AC[4]).linea(Z([[6.4, -3.8], [6.6, -1.2]]), AC[4]).linea(Z([[3.9, -4.4], [4.7, -1.8]]), AC[1]).linea(Z([[-4.6, -.4], [11, -.4]]), BT[4]);
        /* greba: sigue la espinilla, con cresta y correas detrás */
        F.forma([V(.12, 5), V(.3, 5.4), V(.6, 4.6), V(.92, 3.6), V(.98, .8), V(.9, -1.6), V(.5, -2.4), V(.14, -2.4)], PL, { orla: OR, so: 2.8, lu: 1.8 }).mancha([V(.2, .4), V(.9, .6), V(.88, -1), V(.5, -1.8), V(.2, -1.8)], PL, 3).mancha([V(.24, 4.4), V(.6, 3.8), V(.84, 3), V(.84, 2), V(.24, 2.6)], PL, 1);
        if (F.fino) { F.linea([V(.16, 1.4), V(.92, 1.2)], PL[4]).linea([V(.16, 2), V(.92, 1.8)], PL[1]); for (const t of [.46, .72]) F.linea([V(t, -2.4), V(t + .02, -4.6)], O(CUERO5)[1]).linea([V(t + .04, -2.4), V(t + .06, -4.6)], O(CUERO5)[4]); }
      }
      /* rodillera con aleta */
      const [a, b] = r; F.forma([[a - 6.6, b - 2.6], [a - 2, b - 3], [a - 2, b + 2.4], [a - 5.6, b + 2.6]], PL, { orla: OR, so: 1.6 }); F.forma([[a - 3.4, b - 3], [a + .8, b - 6.2], [a + 4.8, b - 2.6], [a + 4.6, b + 1.6], [a + 1, b + 5.2], [a - 3, b + 2]], PL, { orla: OR, so: 2.2, lu: 1.8 }).mancha([[a - 2, b - 2.6], [a + .8, b - 4.6], [a + .8, b - .6], [a - 2.2, b - .4]], PL, 1); if (F.fino) F.linea([[a + 1, b - 4.8], [a + 1, b + 3.8]], PL[4]).linea([[a - 2.6, b], [a + 4, b - .2]], PL[4]).linea([[a - 2.4, b + .5], [a + 3.8, b + .3]], PL[1]);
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
  const pl = PELOS[st]; if (pl) { F.forma(pl.m, H, { so: 3.2, lu: 1.8 }); F.hebras(pl.m.filter((_, i) => st === 1 ? i % 2 === 0 : i & 1), st === 1 ? -3 : -1, st === 1 ? -101 : -96, H, 1); if (st === 1) F.mancha([[-7, -98], [-9, -80], [-9, -62], [-6, -80]], H, 3); else F.mancha([[-6, -103], [-9, -95], [-7, -86], [-4, -94]], H, 3); }
  /* rostro en tres cuartos: contorno de frente, pómulo, mejilla hundida, mentón y quijada; se pinta por planos lisos */
  const fina = st === 1 || st === 3, z = '#17101a', mal = l.skin === PIELES, iris = mal ? '#ff2c3c' : ['#8fc0e0', '#94c07c', '#dca458', '#b490d4', '#cc7c54'][(l.hair + l.tunic) % 5], c = mix(H[3], z, .35), bl = mal ? '#ff9c90' : '#ffffff', S1 = P[1], S2 = P[2], S3 = mix(P[3], P[4], .1), S4 = mix(P[3], P[4], .55), LZ = mix(P[0], P[1], .3);
  F.forma(fina ? [[-3, -98], [6, -99.4], [10, -97], [10.7, -93.4], [10, -91.2], [10.5, -88.8], [9.8, -85], [8.2, -81.2], [6, -79.4], [4, -80], [-1.2, -85], [-3, -90]] : [[-3, -98], [6, -99.4], [10, -97], [10.9, -93.4], [10.1, -91.2], [10.8, -88.8], [10, -85], [9.4, -80.6], [7.6, -78.6], [4, -78.8], [-1.6, -83.8], [-3, -90]], P, { so: 2.6, lu: 0 });
  F.plano([[-6, -102], [14, -102], [14, -74], [-6, -74]], S1)
    .plano([[-6, -102], [14, -102], [14, -95], [6, -94.4], [1.6, -95.4], [-6, -92]], S2)
    .plano([[-6, -94], [.4, -94], [1, -89], [2.4, -85.6], [5.4, -81], [5.6, -76], [-6, -76]], S2)
    .plano([[-6, -92], [-1, -92], [-.6, -87], [2, -83.4], [4.4, -80.2], [9.4, -79.4], [9.4, -76], [-6, -76]], S3)
    .plano([[1.6, -92.6], [6.8, -92.6], [7, -90], [6, -88.6], [2.4, -88.8]], S2).plano([[8, -92.6], [12, -92.8], [12, -89.6], [8.4, -89.4]], S2)
    .plano([[9.6, -87.6], [12, -88], [12, -82], [9.4, -83.4]], S2)
    .plano([[2.8, -88], [5.6, -88], [6, -86.8], [4.4, -86]], LZ).plano([[3, -94.6], [9.6, -95], [9.4, -93.8], [4, -93.6]], LZ).plano([[5.8, -81], [8, -81], [7.8, -79.8], [6.2, -79.8]], fina ? S1 : LZ);
  if (st !== 4 && st !== 5) F.forma([[-4.2, -91.6], [-2, -92.4], [-1.2, -90], [-1.8, -87], [-3.2, -87]], P, { so: 1 }).plano([[-3, -91], [-2, -91], [-2, -88], [-2.8, -88]], S3);
  /* cejas, ojos, nariz y boca */
  if (F.fino) {
    /* nariz recta: lomo iluminado, costado en sombra y base */
    F.mota([[7, -92.4], [7.8, -92.4], [8, -87.4], [6.8, -86.8]], S2).mota([[7.7, -92.6], [8.5, -92.4], [9.3, -87.4], [8, -87]], LZ).linea([[7, -86.4], [9.2, -86.4]], S4).linea([[6.8, -87.2], [7, -86.4]], S3);
    /* ojos rasgados: párpado de tinta, iris claro y pupila */
    if (ojos) {
      F.mota([[2.3, -91], [6.5, -91], [6.3, -89.6], [5.2, -88.9], [3.2, -89.2]], '#ded6cc').mota([[4, -91.2], [5.9, -91.2], [5.8, -89.3], [4.2, -89.3]], mix(iris, z, .3)).mota([[4.3, -90.3], [5.7, -90.3], [5.5, -89.3], [4.5, -89.3]], iris).mota([[4.7, -91], [5.4, -91], [5.4, -89.8], [4.7, -89.8]], z);
      F.mota([[8.8, -91], [10.3, -91], [10.1, -89.4], [9, -89.2]], '#ded6cc').mota([[9, -91.2], [9.9, -91.2], [9.8, -89.4], [9.1, -89.4]], mix(iris, z, .12)).mota([[9.2, -91], [9.7, -91], [9.7, -90], [9.2, -90]], z);
      F.linea([[1.8, -90.6], [2.8, -91.4], [5.6, -91.6], [6.6, -91]], z).linea([[8.6, -91.2], [10.4, -91.5]], z).linea([[3.2, -88.6], [5.4, -88.4]], S3); if (fina) F.linea([[1.2, -91.4], [2.6, -91.4]], z);
    } else F.linea([[2.2, -89.8], [3.4, -89.2], [6.2, -89.2]], z).linea([[8.8, -89.3], [10.2, -89.5]], z);
    /* cejas: gruesas y bajas hacia el entrecejo */
    F.mota(fina ? [[1.6, -93.4], [4, -94.2], [6.8, -93.2], [6.8, -92.7], [4, -93.3], [1.6, -92.9]] : [[1.4, -93.4], [3.6, -94.4], [7.2, -92.9], [7, -92], [3.8, -93], [1.6, -92.8]], c).mota([[8.4, -92.8], [10.4, -94], [10.6, -93.2], [8.5, -92.1]], c);
    /* boca firme y sombra bajo el labio */
    const bo = mix(S4, '#4c1420', .4); F.linea([[5.4, -83], [6.4, -83.6], [8.2, -83.6], [9.2, -83.1]], bo); if (fina) F.mota([[6.2, -84.4], [8.6, -84.4], [8.4, -83.6], [6.4, -83.6]], mix(P[2], '#a04048', .4)).mota([[6.4, -83], [8.4, -83], [7.8, -82.2], [6.8, -82.2]], mix(P[1], '#c06060', .4)); else F.linea([[6.4, -82], [8.2, -82]], S3).linea([[3.4, -85.4], [4.4, -84]], S2);
  } else {
  if (ojos) F.pix(4.6, -91, [[-2, 0, 4, 1, z], [-1, 1, 1, 2, bl], [0, 1, 1, 2, mix(iris, z, .45)], [1, 1, 1, 2, iris], [0, 3, 2, 1, P[3]]]).pix(9.4, -91, [[-1, 0, 2, 1, z], [-1, 1, 1, 2, mix(iris, z, .35)], [0, 1, 1, 2, bl]]); else F.pix(4.6, -91, [[-2, 2, 4, 1, z]]).pix(9.4, -91, [[-1, 2, 2, 1, z]]);
  if (mal) F.pix(4.6, -91, [[-3, 1, 1, 1, '#7c2444'], [2, 1, 2, 1, '#7c2444'], [0, 3, 1, 2, '#8c2040'], [1, 5, 1, 2, '#5c2444'], [-2, 3, 1, 3, '#5c2444'], [3, 2, 1, 3, '#54304c'], [4, 4, 1, 2, '#54304c']]).pix(9.4, -91, [[0, 3, 1, 3, '#7c2444']]);   // venas oscuras de los Corrompidos
  F.pix(4.6, -91, [[-2, -2, 2, 1, c], [0, -1 - (F.k > 1.05 ? 1 : 0), 2, 1, c]]).pix(9.4, -91, [[-1, -1 - (F.k > 1.05 ? 1 : 0), 2, 1, c]]).pix(8.4, -85.4, [[-2, 0, 3, 1, mix(P[4], '#a03848', .35)]]).pix(10, -88.6, [[-1, 0, 1, 1, P[3]]]);
  }
  if (pl) { F.forma(pl.f, H, { so: 2.4, lu: 1.4, sua: 1 }).hebras(pl.f.filter(([, y]) => y > -92), 3, -104, H, 1);
    /* corona de luz sobre el cabello y sombra en la raíz del fleco */
    if (F.fino) F.mancha([[-8, -99], [-3, -102.6], [3, -103.4], [9, -101], [8.4, -99.6], [3, -101.4], [-3, -100.6], [-7.4, -97]], H, 0).linea([[-3, -101], [-4.4, -96], [-4, -91]], H[3]); }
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
    if (!E && D !== 'tunica') for (const [y, w] of [[-58.4, 7.6], [-61.6, 7.8]]) F.forma([[-w, y - .4], [2.6, y + 1.4], [w - .4, y - .8], [w, y + 2.8], [2.8, y + 5], [-w - .4, y + 3]], T.ropa, { orla: O, so: 1.8 });
    F.forma([[-9, -55.6], [8.4, -55.6], [9, -51.4], [-9.6, -51.4]], CUERO5, { so: 1.6, lu: 1 }).trama(CUERO5, CUERO_T); if (F.fino) for (let x = -8.6; x < 8.6; x += 1.6) F.pix(x, -55, [[0, 0, 2, 1, CUERO5[0]]]).pix(x, -52.2, [[0, 0, 2, 1, CUERO5[1]]]); F.forma([[2, -56.4], [6.2, -56.4], [6.2, -50.6], [2, -50.6]], O, { so: 2 }).pix(4, -54, [[0, 0, 1, 2, CUERO5[4]]]); if (!E) F.forma([[-9, -52], [-4.6, -52], [-4.4, -45.6], [-9.4, -45.6]], CUERO5, { so: 1.6 }).surco([[-9, -49.4], [-6.8, -48.4], [-4.6, -49.4]], CUERO5).remache([[-7, -48.6]], O);
    /* cuello alto */
    /* piel de lobo sobre los hombros, abierta al frente; gorguera de cuero en el cuello */
    if (D === 'ligero') { const Q = [[-16.6, -70], [-12, -67], [-8, -68], [-4.4, -70.6], [-1.6, -73.4]], Q2 = [[7.4, -74.6], [10, -70.8], [14, -70], [17, -73.4]]; F.forma([[-1, -84], [-7, -86.4], [-13, -83], [-16.4, -77], ...Q.flatMap(([x, y], i) => [[x, y], [x + 2.2, y - 5.4 + i * .4]]), [1.4, -77]], LOBO, { so: 3.4, lu: 2 }).hebras(Q, -4, -90, LOBO).hebras(Q.map(([x, y]) => [x + 2, y - 4]), -3, -91, LOBO); F.forma([[5, -83], [10, -83.4], [15, -80], ...Q2.slice().reverse().flatMap(([x, y]) => [[x, y], [x - 1.8, y - 4.4]]), [4.6, -78]], LOBO, { so: 2.8, lu: 2 }).hebras(Q2, 6, -90, LOBO); F.forma([[-2.4, -82], [6.4, -82], [7.4, -76.6], [3.6, -73.6], [-2.8, -76.4]], CUERO5, { so: 1.8 }).surco([[-2.2, -79], [3.4, -77.4], [6.8, -79.4]], CUERO5); }
    if (!E) F.forma([[-1, -88], [6, -86], [6, -80.6], [-2, -80.6]], T.piel, { so: 2 }).mancha([[-1, -88], [7, -86], [6, -81], [-1, -83]], T.piel, 3, false); if (D !== 'ligero') F.forma([[-12, -78], [-8, -84], [-2, -82.6], [5, -79.6], [9, -82], [12, -77], [6, -73], [-2, -73.6], [-9, -74]], T.capa, { so: 2.6, lu: 1.6 }).mancha([[-10, -78], [-5, -82], [0, -80], [-5, -80.6]], T.capa, 1).mancha([[-9, -76], [-3, -75], [6, -76.4], [-2, -76]], T.capa, 1).mancha([[2, -79], [7, -79.8], [10, -78], [6, -78.4]], T.capa, 1).mancha([[-6, -80], [0, -78], [4, -76], [-2, -76]], T.capa, 3);
    cabeza(F, l, T, ojos); return F.canvas();
  });
}
/* Brazo articulado: i 0 = cercano, 1 = lejano. Incluye la hombrera */
const HOMBRO = [[-9, -73], [10, -73]], HOMBRO_E = [[11.5, -72], [-11, -72]], LB = 17, LA = 16.5;
function brazo(l, k, i, hx, hy, atras = false) {
  const [sx, sy] = (atras ? HOMBRO_E : HOMBRO)[i]; let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || .01; const e = d > LB + LA - .6 ? (LB + LA - .6) / d : d < 8 ? 8 / d : 1; hx = Math.round(sx + dx * e); hy = Math.round(sy + dy * e);
  const c = guarda((atras ? 'e' : 'b') + lookKey(l) + k + i + '|' + hx + '|' + hy, () => {
    dx = hx - sx; dy = hy - sy; d = Math.hypot(dx, dy); const a = (LB * LB - LA * LA + d * d) / (2 * d), h = Math.sqrt(Math.max(0, LB * LB - a * a)), bx = sx + dx * a / d, by = sy + dy * a / d, [ex, ey] = [[bx - dy * h / d, by + dx * h / d], [bx + dy * h / d, by - dx * h / d]].sort((p, q) => { const v = atras && !i ? -.8 : .5; return (q[1] - q[0] * v) - (p[1] - p[0] * v); })[0];
    const xa = Math.min(sx - 24, ex - 10, hx - 9), ya = Math.min(sy - 25, ey - 10, hy - 9), xb = Math.max(sx + 24, ex + 10, hx + 9), yb = Math.max(sy + 18, ey + 10, hy + 9), ox = Math.round(-xa * k), oy = Math.round(-ya * k), F = new Figura((xb - xa) * k + 2, (yb - ya) * k + 2, k, ox, oy), T = tonos(l), D = dorso(l), pes = D === 'pesado', tela = D === 'tunica' || D === 'errante', osc = i === 1 && !atras, der = atras ? !i : osc, O = R => osc ? [R[1], R[2], mix(R[2], R[3], .4), R[3], R[4]] : R, S = [sx, sy], C = [ex, ey], M = [hx, hy];
    /* punto sobre el hueso a→b: t a lo largo, w hacia el lado de afuera */
    const eje = (a, b) => { const X = b[0] - a[0], Y = b[1] - a[1], n = Math.hypot(X, Y) || 1, s = (-Y * (a[0] - (sx + hx) / 2) + X * (a[1] - (sy + hy) / 2)) >= 0 ? 1 : -1; return (t, w) => [a[0] + X * t - Y / n * w * s, a[1] + Y * t + X / n * w * s]; }, A = eje(S, C), B = eje(C, M), pieza = (q, l1, l2) => [...l1.map(([t, w]) => q(t, w)), ...l2.slice().reverse().map(([t, w]) => q(t, -w))];
    /* brazo: hombro ancho, bíceps marcado y codo delgado */
    const RB = O(l.style === 2 ? T.piel : tela || pes ? T.ropa : T.pant); F.forma(pieza(A, [[-.05, 4], [.3, 4.8], [.65, 4.4], [1.04, 3]], [[-.05, 4], [.3, 5], [.6, 5.2], [.85, 3.8], [1.04, 3]]), RB, { suave: 1, so: 3 }).mancha([A(.35, -4.4), A(.6, -4.6), A(.86, -2.6), A(.62, -1.4)], RB, l.style === 2 ? 1 : 3); if (l.style !== 2) F.linea([A(.62, 3.6), A(.72, .4), A(.7, -2)], RB[4]).linea([A(.84, 3), A(.88, .2)], RB[4]).linea([A(.66, 3.4), A(.75, .8)], RB[1]);
    if (tela) { /* manga ancha que se recoge en la muñeca */
      F.forma(pieza(B, [[-.1, 3.6], [.3, 5.4], [.62, 6.6], [.72, 4.2]], [[-.1, 3.4], [.3, 4.4], [.6, 5], [.72, 3.6]]), O(T.ropa), { so: 3.4, orla: O(T.orla), donde: () => false }).mancha([B(0, 1), B(.3, 2.4), B(.64, 3.4), B(.62, .8), B(.3, .4)], O(T.ropa), 3).mancha([B(.1, -2.4), B(.4, -3.4), B(.6, -3.2), B(.4, -1.6)], O(T.ropa), 1);
    } else F.forma(pieza(B, [[-.06, 3], [.18, 4.3], [.45, 4], [.8, 2.8], [1, 2.6]], [[-.06, 3], [.2, 4], [.5, 3.6], [.8, 2.6], [1, 2.6]]), RB, { suave: 1, so: 2.6 });
    /* avambrazo: placa que se afila hacia la muñeca, con cresta, filo de luz y correas */
    const RA = O(pes ? T.ropa : ACERO), OR = O(T.orla); F.forma(pieza(B, tela ? [[.7, 3.6], [.96, 2.9]] : [[.1, 4.4], [.24, 5.5], [.55, 4.4], [.94, 3]], tela ? [[.7, 3.4], [.96, 2.9]] : [[.24, 3.8], [.34, 4.4], [.6, 3.8], [.94, 3]]), RA, { so: 2.8, lu: 1.8, orla: OR });
    if (!tela) { F.mancha([B(.22, 1.4), B(.24, 4.4), B(.86, 2.4), B(.88, 1.2)], RA, 1).mancha([B(.34, -1.4), B(.4, -3.6), B(.86, -2.4), B(.86, -.8)], RA, 3); if (F.fino) F.linea([B(.3, 2.9), B(.66, 2.2)], RA[0]).linea([B(.26, -.6), B(.68, -.4)], mix(RA[2], RA[3], .6)).linea([B(.28, 4.6), B(.3, -3.4)], RA[3]).linea([B(.72, 3), B(.75, -3)], OR[3]).linea([B(.76, 3), B(.79, -3)], OR[1]); }
    /* puño del guante */
    F.forma(pieza(B, [[.86, 3], [1.02, 2.8]], [[.86, 3], [1.02, 2.8]]), O(T.guante), { so: 1.4 });
    /* codera: rombo de acero con punta hacia afuera */
    if (!tela && l.style !== 2) { const u = Math.hypot(ex - (sx + hx) / 2, ey - (sy + hy) / 2) || 1, nx = (ex - (sx + hx) / 2) / u, ny = (ey - (sy + hy) / 2) / u, q = (a, b) => [ex + nx * a - ny * b, ey + ny * a + nx * b], g = pes ? 1.1 : .86; F.forma([q(6.4 * g, 0), q(2, 3.9 * g), q(-2.2, 2.9 * g), q(-2.8, 0), q(-2.2, -2.9 * g), q(2, -3.9 * g)], O(ACERO), { orla: OR, so: 2.2, lu: 1.8 }); if (F.fino) F.linea([q(5, 0), q(-2.4, 0)], O(ACERO)[4]).linea([q(4.4, -.6), q(-2, -.6)], O(ACERO)[0]); }
    /* hombrera de láminas: dos fajas que siguen el brazo y una placa alta con cresta y pico hacia atrás */
    const g = pes ? 1.12 : l.style === 5 ? .84 : .94, m = der ? -1 : 1, p = q => q.map(([x, y]) => [sx + x * g * m + (osc ? -1 : 0), sy + y * g]), R = O(T.ropa);
    for (const [y, w] of osc ? [[4, 5.2]] : pes ? [[6.8, 5.6], [3.2, 6.8]] : [[4.4, 6]]) F.forma(p([[-w - 1.6, y - 3], [-1.4, y - .6], [w - .6, y - 3.4], [w - .8, y + .8], [-1.2, y + 4], [-w - 1, y + 1.4]]), R, { orla: OR, so: 2 });
    F.forma(p([[-13.6, -4.6], [-9.4, -7.6], [-3.4, -9.8], [2.6, -8.6], [6.6, -4.4], [6.4, .8], [-1.6, 4.4], [-8.6, 2.2], [-10, -1.4]]), R, { orla: OR, so: 3.6, lu: 2.4 }).mancha(p([[-8.6, -5.8], [-3.4, -8.2], [1.6, -7], [-2.4, -4]]), R, 1).mancha(p([[-8.6, 1], [-1.6, 3], [5.4, -.2], [5, -2.6], [-1.6, .4], [-9, -1.4]]), R, 3);
    if (F.fino) { F.linea(p([[-12, -4.4], [-6, -3.4], [-1.6, -2], [5.8, -4]]), R[4]).linea(p([[-11.6, -4.9], [-6, -4], [-1.6, -2.6], [5.4, -4.6]]), R[1]); if (!osc) F.mota(p([[-2, -5.8], [-.6, -3.6], [-2, -.8], [-3.4, -3.6]]), OR[3]).mota(p([[-2, -5.2], [-1, -3.6], [-2, -1.6], [-3, -3.6]]), OR[1]).mota(p([[-2, -5], [-1.6, -3.6], [-2.6, -3]]), OR[0]); }
    if (l.err && !osc) F.forma(p([[-7, -7], [-13, -18], [-1, -9]]), T.orla, { so: 2 }); if (pes && !osc) F.forma(p([[-10, -4], [-15, -13], [-4, -9.6]]), T.orla, { so: 2 });
    return { c: F.canvas(), ox, oy, ex, ey };
  }); return { ...c, x: hx, y: hy };
}
/* Mano cerrada sobre el mango: los dedos rodean el arma (ang) y los nudillos quedan del lado contrario a la muñeca */
function puno(l, k, i, ang = 70, b = null) {
  ang = ((Math.round(ang / 15) * 15) % 360 + 360) % 360; const a = ang * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), s = b && (b.ex - b.x) * sn + (b.ey - b.y) * cs > 0 ? -1 : 1;
  return guarda(['u', lookKey(l), k, i, ang, s].join('|'), () => {
    const F = new Figura(14 * k, 14 * k, k, Math.round(7 * k), Math.round(7 * k)), G = tonos(l).guante, R = i ? [G[1], G[2], mix(G[2], G[3], .4), G[3], G[4]] : G, q = l => l.map(([u, v]) => [u * cs + v * s * sn, -u * sn + v * s * cs]);
    F.forma(q([[-3.4, -2.6], [-3.6, 1], [-2.6, 2.6], [2.8, 2.8], [3.6, 1], [3.4, -2.2], [1.4, -3.6], [-1.8, -3.6]]), R, { so: 2, lu: 1.2 });
    if (F.fino) { [2.9, 3.5, 3.6, 3.1].forEach((v, n) => { const u = -3.5 + n * 1.75; F.forma(q([[u, -1], [u + 1.7, -1], [u + 1.7, v - .7], [u + 1.2, v], [u + .4, v], [u, v - .7]]), R, { so: .9, lu: 1.2 }); }); F.forma(q([[.6, -3.2], [3.2, -2.8], [4, -1.2], [2.8, .4], [.4, .2], [-.6, -1.4]]), R, { so: 1.3, lu: 1.6 }); }
    return F.canvas();
  });
}

/* ---------- De espaldas: así se ve al Portador en combate, con el rival al frente ---------- */
const NUCA = {
  0: [[10, -93], [12.4, -99], [8, -103], [6, -107.4], [0, -105], [-5, -107], [-7, -102.6], [-12.4, -101.4], [-10.8, -95.4], [-13.4, -90.4], [-10, -89.4], [-10.4, -83.4], [-6.4, -84.8], [-4, -79.4], [-.4, -83.6], [3, -79.6], [5, -84.4], [8.6, -82.6], [8.2, -87.6], [11, -88.6]],
  1: [[10, -96], [8.6, -102.6], [2, -105.6], [-6, -104.4], [-11, -98.6], [-12.4, -88], [-13, -76], [-15.4, -63], [-10.4, -65.4], [-9, -56], [-4.6, -61.6], [-1, -54], [2.4, -61.4], [6, -57], [7, -65], [10.6, -64], [9.4, -76], [10, -87]],
  2: [[10, -95], [12.6, -101], [7.6, -104], [4, -109], [-1, -106.6], [-6, -111], [-8, -105.6], [-14.6, -106.6], [-12.6, -101], [-19, -99], [-14, -95.6], [-18.4, -89.6], [-12.6, -90.4], [-14, -82.6], [-8.6, -85], [-6, -77.6], [-2.4, -82.8], [2, -77.6], [4, -83.8], [9, -80.6], [8.4, -87], [12, -88.4]],
  3: [[9.6, -96], [8, -102.6], [2, -105], [-6, -104], [-10.6, -98], [-11, -90], [-8.4, -84], [-4, -81.6], [-1, -83.4], [3, -81.6], [6.6, -84], [9, -89]]
}; NUCA[6] = NUCA[2];
function espalda(l, k, f) {
  return guarda('E' + lookKey(l) + k + f, () => {
    const F = new Figura(140 * k, 128 * k, k, Math.round(LE * k), Math.round(120 * k)), T = tonos(l), O = T.orla, D = dorso(l), pes = D === 'pesado', st = l.style, v = Math.sin(f * 1.5708) * 2.4, w = Math.cos(f * 1.5708) * 1.8, H = T.pelo, Q = vuelo(f, -1, -74);
    /* faldones y cinturón */
    if (D === 'tunica') F.forma([[-11, -56], [10, -56], [16, -34], [19, -12], [8, -15], [-6, -11], [-19, -14], [-16, -34]], T.ropa, { so: 5, orla: O });
    else { F.forma([[2, -55], [10.4, -55], [17, -41], [13, -33], [5, -38]], T.ropa, { orla: O, so: 3 }).surco([[6, -50], [12, -37]], T.ropa); F.forma([[-10, -55], [-1, -55], [-3, -38], [-10, -33], [-17, -41]], T.ropa, { orla: O, so: 3 }); F.forma([[-4, -54], [5, -54], [5, -36], [0, -29], [-4, -36]], pes ? LINO5 : CUERO5, { orla: O, so: 2.6 }); }
    F.forma([[-9, -66], [9.4, -66], [9, -52], [-9, -52]], pes ? T.ropa : NOCHE5, { so: 3 }).trama(pes ? T.ropa : NOCHE5, MALLA);
    /* espaldar: omóplatos, columna de láminas y lomo */
    F.forma([[-13, -76], [-5, -80], [7, -80], [13.4, -75], [13, -67], [9.4, -60], [1, -57.4], [-8, -60], [-12.4, -67]], T.ropa, { so: 4.6, lu: 2.2, orla: O }).mancha([[2.6, -76], [9, -74], [10.6, -68], [4, -66]], T.ropa, 1).mancha([[1, -78], [2, -58], [-1, -58], [-1.4, -78]], T.ropa, 4).surco([[3, -65], [8, -63], [11.4, -68]], T.ropa).surco([[4, -61], [9, -60]], T.ropa).remache([[10.6, -74], [11, -67.6], [7.4, -61.6]], O);
    F.forma([[-9.6, -56], [9.6, -56], [10, -51.4], [-10, -51.4]], CUERO5, { so: 1.6, lu: 1 }).trama(CUERO5, CUERO_T); F.forma([[4.6, -53], [10, -53], [10.4, -45], [5, -45]], CUERO5, { so: 1.8 }).surco([[4.8, -50], [7.4, -48.6], [10, -50]], CUERO5).remache([[7.4, -48.8]], O);
    /* capa: cae de los hombros y el viento la lleva a la izquierda */
    const C = Q([[-12.6, -80], [8, -80.6], [12, -75], [10.4, -60], [8 + v * .2, -42], [7 + v * .4, -26], [9 + v * .6, -13 + w], [3 + v * .7, -16], [-2 + v * .8, -7 - w], [-9 + v, -13], [-16 + v, -4 + w], [-22 + v, -12], [-31 + v, -6 - w], [-33 + v, -16], [-42 + v, -16 + w], [-33, -34], [-22, -56], [-15, -72]]);
    F.forma(C, T.capa, { so: 6, lu: 2.4, orla: O, donde: y => y > (f > 7 ? -62 : f > 3 ? -48 : -30) });
    for (const [x0, x1, y1, t] of [[7, 6, -18, 1], [3.6, 1, -14, 3], [0, -4, -12, 1], [-3.6, -9, -14, 3], [-6.6, -15, -9, 1], [-9, -20, -14, 3], [-11, -26, -12, 1], [-12.4, -33, -18, 3]]) F.mancha(Q([[x0, -74], [(x0 + x1) / 2 + 1.7, -44], [x1 + v, y1], [(x0 + x1) / 2 - 1.3, -43]]), T.capa, t);
    F.mancha(Q([[-12, -72], [-20, -50], [-36 + v, -20], [-30 + v, -18], [-17, -48]]), T.capa, 3); F.mancha(Q([[9, -72], [7.6, -44], [6 + v * .4, -18], [8.6 + v * .5, -16], [10, -56]]), T.capa, 0);
    /* blasón bordado: la hoja viva */
    if (F.fino) { const q = p => Q(p.map(([x, y]) => [x - 3.4 - (-54 - y) * -.16, y])); F.mota(q([[0, -68], [1.7, -64.4], [1.2, -50], [0, -47], [-1.2, -50], [-1.7, -64.4]]), O[1]).mota(q([[0, -67], [.7, -64], [.5, -50.6], [0, -48.4]]), O[0]).mota(q([[-6.4, -52.4], [6.4, -52.4], [5, -50.4], [-5, -50.4]]), O[2]).mota(q([[-6, -52.2], [6, -52.2], [5.6, -51.6], [-5.6, -51.6]]), O[0]).mota(q([[-1, -49], [1, -49], [.9, -44.4], [-.9, -44.4]]), CUERO5[1]).mota(q([[0, -45.4], [1.6, -43.6], [0, -41.8], [-1.6, -43.6]]), O[1]); for (const s of [-1, 1]) F.linea(q([[3.4 * s, -63], [6 * s, -59.6], [5.4 * s, -55.4]]), O[2]).linea(q([[4 * s, -62], [6.4 * s, -59.4], [5.8 * s, -55.6]]), O[0]); }
    /* cuello y hombros */
    if (st !== 4 && st !== 5) F.forma([[-4.4, -88], [5.4, -88], [6, -79], [-5, -79]], T.piel, { so: 2.2 }).mancha([[-5, -88], [6, -88], [5, -84.6], [-4, -84.6]], T.piel, 4, false);
    if (D === 'ligero') { const Q = [[-17, -71], [-13.4, -67.6], [-9.4, -66.6], [-5.4, -65.4], [-1, -64.8], [3.4, -65.4], [7.6, -66.6], [12, -67.8], [16.4, -71.4]]; F.forma([[-6, -84.6], [-13, -83], [-17, -77.6], ...Q.flatMap(([x, y], i) => i < Q.length - 1 ? [[x, y], [x + 2.2, y - 3.8]] : [[x, y]]), [17, -77.6], [13, -83], [6, -84.6], [0, -82.8]], LOBO, { so: 3.8, lu: 2 }).hebras(Q, 0, -88, LOBO).hebras(Q.map(([x, y]) => [x * .86 + 1.6, y - 5]), 0, -89, LOBO).hebras(Q.slice(1, -1).map(([x, y]) => [x * .7, y - 9.6]), 0, -92, LOBO); }
    else F.forma([[-13.4, -77], [-9, -84.6], [0, -82.4], [9, -84.6], [13.4, -77], [8, -71.6], [0, -69.6], [-8, -71.6]], T.capa, { so: 3, lu: 1.8, orla: O, donde: y => y > -74 }).mancha([[-10, -78], [-4, -81], [4, -80.4], [-3, -78]], T.capa, 1).mancha([[-8, -74.6], [0, -72.4], [8, -75], [0, -75.4]], T.capa, 1).mancha([[-9, -80], [0, -77.6], [9, -80], [0, -79.4]], T.capa, 3);
    /* cabeza de espaldas, apenas girada al rival: oreja, mejilla y nuca */
    F.testa();
    if (st === 4) { F.forma([[11, -93], [9.4, -102], [3, -107.4], [-5, -106.8], [-11, -101], [-12, -90], [-9.6, -81.6], [-2, -78.6], [6, -80.4], [10, -86]], T.ropa, { so: 4.6, lu: 2.4, orla: O }).surco([[-1, -107], [-2.6, -94], [-1.4, -80]], T.ropa).surco([[-11, -92], [-2, -89.6], [10.4, -92]], T.ropa).remache([[-9, -88], [-5, -86.4], [2, -86.2], [7, -87.6]], O); F.forma([[-9.6, -84], [-2, -81], [6.4, -83], [8, -78], [-2, -74.6], [-11, -79]], ACERO, { so: 1.8, orla: O }); const R = rampa(HAIRS[l.hair][0], mix(HAIRS[l.hair][0], HAIRS[l.hair][1], .5), HAIRS[l.hair][1]); F.forma([[2, -106], [-2, -113.6], [-10, -115 + w * .5], [-18 + v, -109], [-23 + v, -98 + w], [-25 + v, -86], [-18 + v, -91 + w], [-15 + v, -82], [-11, -93], [-7, -102]], R, { so: 3.4 }).hebras([[-24 + v, -88], [-17 + v, -84], [-20 + v, -98], [-12, -90]], -1, -109, R, 1); return F.canvas(); }
    if (st === 5) { F.forma([[11, -92], [9, -101.6], [3, -106.6], [-4, -107], [-15, -113], [-12, -103], [-13.4, -91], [-12, -80], [-6, -74.6], [4, -75.4], [10, -81.6]], T.ropa, { so: 5, lu: 2.2, orla: O, donde: y => y > -84 }); if (F.fino) for (const [a, b, c, t] of [[-11, -11, -8, 3], [-7, -7, -5, 1], [-3, -4, -2, 3], [2, 1, 1, 1], [5, 5, 4, 3], [8, 8.4, 7, 1]]) F.mancha([[a, -105], [b + .8, -92], [c, -79], [b - .8, -92]], T.ropa, t); return F.canvas(); }
    F.forma([[2, -98], [9.4, -97], [10.8, -93], [10.6, -88], [9.2, -83], [6.6, -80], [0, -82]], T.piel, { so: 2.4 }).mancha([[2, -98], [7.6, -97], [7.8, -83], [2, -82]], T.piel, 3, false);
    F.forma(NUCA[st] || NUCA[0], H, { so: 4, lu: 2 }).hebras((NUCA[st] || NUCA[0]).filter((_, i) => i & 1 || st === 1 && i > 6), 0, st === 1 ? -101 : -97, H, 1);
    if (F.fino) { /* remolino: mechones que nacen en la coronilla */ F.mancha([[-9, -99], [-4, -103], [3, -103.6], [8, -100.6], [3, -101.4], [-4, -100.6]], H, 0); for (const [a, b, c, d, t] of [[-6, -99, -8.6, -88, 3], [-3, -98, -4.4, -86, 1], [0, -98, -.4, -85, 3], [3, -98, 3.6, -86, 1], [6, -98, 7, -88, 3]]) F.mancha([[a, b], [(a + c) / 2 + .9, (b + d) / 2], [c, d], [(a + c) / 2 - .5, (b + d) / 2]], H, t, false); }
    if (st !== 1) F.forma([[8, -92.4], [10.4, -92.8], [10.8, -89.6], [9, -87]], T.piel, { so: 1 });
    if (st === 3) { F.forma([[-4, -97], [2, -97], [2.4, -92.4], [-4.4, -92.4]], O, { so: 1.4 }); F.forma([[-3.4, -93.4], [2, -93.4], [2 + v * .3, -82], [-2 + v * .6, -72], [-8 + v, -60 + w], [-9.6 + v, -68], [-14 + v, -66], [-9 + v * .5, -78]], H, { so: 2.8 }).hebras([[-8 + v, -61 + w], [-12 + v, -67], [-2 + v * .5, -73]], -1, -94, H, 1); }
    if (st === 6) { F.forma([[-12.4, -98], [-1, -95.6], [10.6, -98], [10.8, -95.4], [-1, -92.8], [-12.6, -95.2]], O, { so: 1.6, lu: 1 }); for (const [y, b, c] of [[0, 1, 0], [4.4, .74, 1.6]]) { const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([-3 - t * 36 * b, -94.6 + y * t * 2.2 - Math.sin(t * 5.2 + f * 1.57 + c) * (1.6 + t * 4.6) + t * 8]); } const g = t => 1.6 - t * .8; F.forma(p.map(([x, y], i) => [x, y - g(i / 9)]).concat(p.map(([x, y], i) => [x, y + g(i / 9)]).reverse()), O, { so: 1.4, lu: 1 }); } F.forma([[-5.4, -97], [-2, -95.6], [1.4, -97], [1.2, -91.4], [-2, -92.8], [-5.2, -91.4]], O, { so: 1.2 }); }
    return F.canvas();
  });
}

/* ---------- Arma en la mano: se dibuja en el ángulo pedido con el puño como ancla ---------- */
const EMPUNE = { espada: -20, katana: -21, dagas: -16, guadana: -8, hacha: -18, mazo: -20, mandoble: -24, guanteletes: -4, lanza: -8, escudo: 0, arco: 13, baston: -10 };
const PESO_V = { espada: 1.02, katana: 1.02, dagas: 1.02, guadana: 1.04, hacha: 1, mazo: .98, mandoble: 1.14, guanteletes: .52, lanza: 1.16, escudo: .74, arco: .92, baston: 1.04 }, ANCHO_V = { guadana: 34, escudo: 40, arco: 38, mazo: 30, hacha: 28, baston: 25, mandoble: 24, dagas: 16, guanteletes: 18 };
function armaMano(w, k, ang, shut = false, hd = false) {
  ang = Math.round(ang); k = Math.round(k * PESO_V[w.f] * 20) / 20;
  return guarda(['a', w.f, w.t.join('+'), w.st, w.relic ? 1 : 0, w.fus || 0, w.ley || '', k, ang, shut ? 1 : 0, hd].join('|'), () => {
    const a = ang * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), sc = [.82, .88, .92][w.st], kk = k * sc, g = EMPUNE[w.f], V = ANCHO_V[w.f] || 21, U = w.f === 'dagas' ? [-30, 34] : w.f === 'guanteletes' ? [-28, 34] : w.f === 'escudo' ? [-40, 42] : [-49, 52]; let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (const u of U) for (const v of [-V, V]) { const x = ((u - g) * cs + v * sn) * kk, y = (-(u - g) * sn + v * cs) * kk; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const ax = Math.ceil(4 - x0), ay = Math.ceil(4 - y0);
    const R = new Raster(Math.ceil(ax + x1 + 4), Math.ceil(ay + y1 + 4)); R.mano = 1; R.grp(ax - g * cs * kk, ay + g * sn * kk, ang, kk); const m = matiz(w), an = dibujaArma(w)(R, m, w.st, shut); cuatroAlmas(R, m, a); if (kk > 1.1) adornos(R, w, an); volumen(R, clamp(12 * kk, 9, 26)); R.outline(LINEA); if (kk > 1.4) R.outline(LINEA); if (w.ley || w.fus > 1) { R.eje = a; halo2(R, w); } const c = R.canvas(); c.hd = hd ? 1 : 0; /* largo real de la hoja desde la mano, para su estela */ let l = 0; const q = c.getContext('2d').getImageData(0, 0, c.width, c.height), cw = q.width; for (let n = 3; n < q.data.length; n += 4) if (q.data[n] > 90) { const X = (n >> 2) % cw - ax, Y = ((n >> 2) / cw | 0) - ay, z = X * cs - Y * sn; if (z > l) l = z; } return { c, ax, ay, ang, l };
  });
}
/* Guardia [cercana, lejana]: mano en unidades y ángulo del arma, con el rival a la derecha */
const GUARDIA = {
  espada: [[-26, -53, 126], [32, -58, 58]], katana: [[-27, -58, 140], [32, -62, 38]], dagas: [[-24, -60, 146], [32, -63, 40]], guadana: [[-27, -54, 106], [31, -58, 72]], hacha: [[-27, -52, 120], [31, -56, 62]], mazo: [[-27, -50, 126], [31, -54, 56]], mandoble: [[-27, -50, 128], [30, -54, 52]], guanteletes: [[-20, -62, 122], [30, -68, 50]], lanza: [[-27, -52, 100], [30, -56, 32]], escudo: [[-25, -56, 90], [30, -58, 90]], arco: [[-26, -62, 146], [33, -66, 18]], baston: [[-27, -53, 98], [32, -56, 82]]
};
/* de espaldas, la mano derecha queda a la derecha y las puntas miran al frente */
const GUARDIA_E = Object.fromEntries(Object.entries(GUARDIA).map(([f, [c, l]]) => [f, [[l[0], l[1], f === 'escudo' ? 90 : clamp(l[2], 34, 74)], [c[0] - 1, c[1] - 3, f === 'escudo' ? 90 : 90 + (c[2] - 90) * .5]]])); GUARDIA_E.arco[1] = [-25, -64, 46];
/* un arma sola se toma con las dos manos */
const DOBLE = ['espada', 'katana', 'hacha', 'mazo', 'mandoble', 'guadana', 'lanza', 'baston'], AGARRE = 8.5;
const claseArma = f => FILO.includes(f) ? 'tajo' : PESADO.includes(f) ? 'mazazo' : f === 'lanza' ? 'estocada' : f === 'arco' ? 'tiro' : f === 'baston' ? 'conjuro' : 'golpe';
/* el peleador se dibuja en pixel fino: dos por unidad de pantalla */
const escala = u => Math.round(u * 40) / 20;
const ESTELA = ['espada', 'katana', 'dagas', 'guadana', 'hacha', 'mazo', 'mandoble', 'lanza', 'baston'];
class Luchador {
  constructor(look, s, atras = false) { this.atras = atras; this.W = [null, null]; this.z = 1; this.blanco = 0; this.l = look; this.s = s; this.m = s ? -1 : 1; this.base = atras; this.vol = 0; this.aire = 0; this.barre = 0; this.ox = this.oy = this.sx = 0; this.vis = 1; this.cae = 0; this.golpe = -1; this.t = s * 900; this.h = [0, 1].map(() => ({ x: 0, y: 0, a: 0 })); this.g = [null, null]; this.est = [[], []]; this.inc = 0; this.p = null; this.cad = [0, 0]; this.cansa = 0; this.fan = null; }
  get estampa() { const w = this.W[0] || this.W[1]; return this.l.err || !w ? [3, 4] : ESTAMPA[w.f]; }
  get postura() { return this.cae > .4 ? 2 : this.p ?? (this.cansa && !this.l.err ? 7 : this.estampa[0]); }
  /* cuánto se movió el hombro i por la cadera y la inclinación */
  hombro(i) { const [sx, sy] = (this.atras ? HOMBRO_E : HOMBRO)[i], r = this.inc * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), y = sy + 52; return [sx * c - y * s - sx + this.cad[0], sx * s + y * c - y + this.cad[1]]; }
  /* ¿la mano i es la del lado izquierdo de la pantalla? (sin contar el espejo del rival) */
  izq(i) { return this.atras ? i === 1 : i === 0; }
  get doble() { const [a, b] = this.W; return a && !b && DOBLE.includes(a.f); }
  guardia(i, w) { if (w && w.f === 'arco' && !this.atras && !i && !this.W[1]) return [16, -64, 14]; if (!i && w && this.doble) return this.atras ? [21, -57, w.f === 'lanza' ? 40 : 66] : [16, -56, w.f === 'lanza' ? 26 : 58]; return (this.atras ? GUARDIA_E : GUARDIA)[w ? w.f : 'guanteletes'][i]; }
  /* la guardia cambia poco a poco cuando cambia el arma */
  update(dt, W) { this.W = W; if (this.blanco > 0) this.blanco -= dt; if (this.barre > 0) this.barre -= dt; if (AEREAS.includes(this.p)) this.aire = 160; else if (this.aire > 0) this.aire -= dt; const C = CADERA[this.l.err ? 0 : this.postura], qc = Math.min(1, dt / 40), e = this.estampa; for (const z of [0, 1]) this.cad[z] += (C[z] - this.cad[z]) * qc; if (this.p === null) this.inc += (e[1] + this.cansa * 8 - this.inc) * Math.min(1, dt / 90); const q = Math.min(1, dt / 110); for (const i of [0, 1]) { const t = this.guardia(i, W[i]), g = this.g[i] ||= [...t]; for (let k = 0; k < 3; k++) g[k] += (t[k] - g[k]) * q; } }
  /* posición de la mano i en unidades y ángulo del arma */
  mano(i, w, T = Clock.t) {
    if (i && !w && this.doble && !this.h[1].x && !this.h[1].y) { const p = this.mano(0, this.W[0], T), r = p.a * Math.PI / 180, A = this.hombro(0), B = this.hombro(1); return { x: p.x - Math.cos(r) * AGARRE + A[0] - B[0], y: p.y + Math.sin(r) * AGARRE + A[1] - B[1], a: p.a, base: p.base }; }
    const t = this.guardia(i, w), g = this.g[i] || t, h = this.h[i], br = OPTS.calm ? 0 : Math.sin((T + this.t) / 430 + i * .7) * .9; return { x: g[0] + h.x, y: g[1] + h.y + br, a: g[2] + h.a, base: t[2] }; }
  /* media vuelta: se ve el otro lado del cuerpo, mirando hacia atrás */
  voltea(v) { v = v && !this.l.err ? 1 : 0; if (v === this.vol) return false; this.vol = v; this.atras = this.base !== !!v; this.g = [null, null]; this.est = [[], []]; for (const h of this.h) h.x = h.y = h.a = 0; this.cad = [...CADERA[this.postura]]; return true; }
  /* un cuadro de la animación: manos, cuerpo y piernas a la vez (ver 21-poses.js) */
  cuadro(i, f, ms, e = t => t) {
    const vira = this.voltea(f.v); if (f.j || f.par && this.izq(i)) i = 1 - i; this.barre = f.v || f.c === 2 ? 220 : 0;
    const meta = (k, v) => { if (!v) return null; const w = this.W[k], g = this.guardia(k, w), [sx, sy] = (this.atras ? HOMBRO_E : HOMBRO)[k], dob = this.doble && k === 0 ? .68 : 1, fijo = w && w.f === 'escudo'; return { x: sx + v[0] * dob - g[0], y: sy + v[1] - g[1], a: fijo ? clamp((v[2] - 60) * .14, -14, 14) : v[2] - g[2] }; };
    const A = meta(i, f.m), j = 1 - i, B = this.doble ? null : meta(j, f.o); if (vira) { if (A) Object.assign(this.h[i], A); if (B) Object.assign(this.h[j], B); } const a = { ...this.h[i] }, b = { ...this.h[j] }, c = this.inc; if (f.p != null) this.p = f.p;
    return tween(ms / velo(), t => { const q = e(t); for (const k of ['x', 'y', 'a']) { if (A) this.h[i][k] = lerp(a[k], A[k], q); if (B) this.h[j][k] = lerp(b[k], B[k], q); } if (f.inc != null) this.inc = lerp(c, f.inc, q); });
  }
  /* regresa a la guardia */
  suelta(ms, e = t => 1 - (1 - t) ** 3) { this.voltea(0); this.p = null; for (const h of this.h) h.a = ((h.a + 180) % 360 + 360) % 360 - 180; return Promise.all([0, 1].map(i => this.mueve(i, {}, ms, e))); }
  async gesto(i, f, ms, queda, vuelve = 240) { const n = this.gn = (this.gn || 0) + 1; await this.cuadro(i, f, ms, t => 1 - (1 - t) ** 3); await tween(queda, () => {}); if (this.gn === n && !this.rec) await this.suelta(vuelve); }
  /* lleva la mano i a un gesto {x, y, a} */
  mueve(i, to, ms, f = t => t) { const h = this.h[i], a = { ...h }; return tween(ms / velo(), t => { const q = f(t); for (const k of ['x', 'y', 'a']) h[k] = lerp(a[k], to[k] ?? 0, q); }); }
  /* deja listas las piezas para que el primer cuadro no se trabe */
  prepara(u) { const k = escala(u); if (!this.l.err) for (let p = 0; p < PASOS.length; p++) piernas(this.l, k, p); for (let f = 0; f < 12; f++) if (f < 4 || f & 1) this.atras ? espalda(this.l, k, f) : manto(this.l, k, f); if (!this.atras || !this.l.err) { tronco(this.l, k, true); tronco(this.l, k, false); } if (!this.l.err) for (const f of [13, 15]) this.atras ? manto(this.l, k, f) : espalda(this.l, k, f); }
  dibuja(cx, X, Y, u, W, D) {
    if (this.vis <= 0) return; const k = escala(u), E = !!this.l.err, T = Clock.t + this.t, corre = Math.abs(this.ox) > 8, fase = OPTS.calm ? 0 : Math.floor(T / (corre ? 90 : 190)) & 3, pose = this.postura, alza = this.barre > 0 ? 3 : AEREAS.includes(pose) || this.aire > 0 ? 2 : corre || pose === P_.honda ? 1 : 0, br = OPTS.calm ? 0 : Math.sin(T / (this.cansa ? 260 : 430)) * (.7 + this.cansa * .6) + (E ? Math.sin(T / 620) * 2.4 - 3 : 0), ba = Math.round(br * k), cx0 = Math.round(this.cad[0] * k), cy0 = Math.round(this.cad[1] * k), H0 = [0, 1].map(i => this.hombro(i).map(v => Math.round(v * k)));
    X = par(X + this.ox + this.sx); Y = par(Y + this.oy); cx.save(); cx.globalAlpha = clamp(this.vis, 0, 1); if (this.cae > 0) { cx.beginPath(); cx.rect(X - 200, Y - 300, 400, 302); cx.clip(); } cx.translate(X, Y); cx.scale(this.m * (this.vol ? -1 : 1) / 2 * this.z, .5 * this.z); if (this.blanco > 0 && !OPTS.calm) cx.filter = 'brightness(1.9)'; const pon = (c, ox, oy, dy) => cx.drawImage(c, -Math.round(ox * k), dy - Math.round(oy * k));
    const B = this.atras, fv = alza * 4 + (alza || corre ? fase | 1 : fase), ladea = f => { cx.save(); cx.translate(cx0, cy0 - Math.round(52 * k)); cx.rotate(Math.round(this.inc) * Math.PI / 180); cx.translate(0, Math.round(52 * k)); f(); cx.restore(); };
    /* al correr deja su sombra atrás */
    if (this.fan) { const a = cx.globalAlpha; for (const [n, g] of this.fan.entries()) { cx.save(); cx.globalAlpha = a * (.1 + n * .09); cx.translate((g.x - this.ox) * this.m * (this.vol ? -1 : 1) * 2 / this.z, (g.y - this.oy) * 2 / this.z); cx.scale(g.z / this.z, g.z / this.z); if (!E) pon(piernas(this.l, k, g.p), 56, 56, 0); ladea(() => B ? pon(espalda(this.l, k, fv), LE, 120, 0) : pon(manto(this.l, k, fv), LM, 120, 0)); cx.restore(); } this.fan.push({ x: this.ox, y: this.oy, z: this.z, p: pose }); if (this.fan.length > 3) this.fan.shift(); }
    if (!B) ladea(() => pon(manto(this.l, k, fv), LM, 120, ba)); if (!E) pon(piernas(this.l, k, pose), 56, 56, 0);
    /* de espaldas, el brazo que cruza por delante del cuerpo queda detrás de él */
    const orden = B ? this.doble ? [1, 'c', 0] : ['c', 1, 0] : [1, 'c', 0];
    for (const i of orden) {
      if (i === 'c') { ladea(() => B ? pon(espalda(this.l, k, fv), LE, 120, ba) : pon(tronco(this.l, k, T % 3800 > 130), 32, 120, ba)); continue; }
      const w = W[i], p = this.mano(i, w), b = brazo(this.l, k, i, p.x, p.y, B), d = w && D[i], [qx, qy] = H0[i], hx = Math.round(b.x * k) + qx, hy = Math.round(b.y * k) + ba + qy, funda = w && (w.f === 'guanteletes' || w.f === 'escudo'), arma = () => { if (w && d && d.vis > 0 && d.sc > 0) this.arma(cx, w, k, p, hx + (d.ox || 0) * this.m * 2, hy + (d.oy || 0) * 2, d, i); }, pu = () => { const c = puno(this.l, k, B ? 0 : i, p.a, b); cx.drawImage(c, hx - Math.round(7 * k), hy - Math.round(7 * k)); };
      if (!funda) arma(); cx.drawImage(b.c, qx - b.ox, qy + ba - b.oy); pu(); if (funda) arma();
    } cx.restore();
  }
  /* la hoja deja una cinta de luz: filo blanco por fuera y el color del elemento hacia la mano, más delgada mientras más vieja */
  cinta(cx, w, l, e, a, x, y) {
    const T = Clock.t, K = this.m * (this.vol ? -1 : 1) * 2 / this.z, V = 2 / this.z; e.push([a, x, y, this.ox, this.oy, T]); while (e.length > 2 && T - e[0][5] > 150) e.shift(); if (e.length < 2) return;
    const C = []; let gira = 0;
    for (let n = 0; n + 1 < e.length; n++) { const A = e[n], B = e[n + 1], q = Math.max(1, Math.ceil(Math.abs(B[0] - A[0]) / 9)); gira += Math.abs(B[0] - A[0]); for (let j = n ? 1 : 0; j <= q; j++) { const t = j / q, g = lerp(A[0], B[0], t) * Math.PI / 180; C.push([lerp(A[1] + (A[3] - this.ox) * K, B[1] + (B[3] - this.ox) * K, t), lerp(A[2] + (A[4] - this.oy) * V, B[2] + (B[4] - this.oy) * V, t), Math.cos(g), -Math.sin(g)]); } } if (gira < 14) return;
    const R = TYPES[w.t[0]].r, R2 = w.fus || w.ley ? TYPES[w.t[1]].r : R, N = C.length - 1, al = cx.globalAlpha * clamp(gira / 70, 0, 1), banda = (u, v, c, o) => { cx.globalAlpha = al * o; cx.fillStyle = c; cx.beginPath(); for (let n = 0; n <= N; n++) { const q = C[n], r = l * (1 - u * .66 * (n / N) ** .8); cx.lineTo(Math.round(q[0] + q[2] * r), Math.round(q[1] + q[3] * r)); } for (let n = N; n >= 0; n--) { const q = C[n], r = l * (1 - v * .66 * (n / N) ** .8); cx.lineTo(Math.round(q[0] + q[2] * r), Math.round(q[1] + q[3] * r)); } cx.fill(); };
    cx.save(); banda(.7, 1, R2[3], .45); banda(.42, .72, R2[2], .7); banda(.16, .44, R[1], .88); banda(0, .18, '#ffffff', .96); cx.restore();
  }
  arma(cx, w, k, p, x, y, d, i) {
    const S = armaMano(w, k, p.base, (d.blink || 0) % 4200 < 130), gira = p.a - p.base + (d.gira || 0), pinta = (im, gr, al, X = x, Y = y) => { cx.save(); cx.globalAlpha *= al; cx.translate(Math.round(X), Math.round(Y)); if (gr) cx.rotate(-gr * Math.PI / 180); if (d.sc < 1) cx.scale(d.sc, d.sc); cx.drawImage(im, -S.ax, -S.ay); cx.restore(); };
    /* el arma alumbra: resplandor de su elemento a media hoja */
    if (d.vis > .5 && d.sc >= 1) { const g = p.a * Math.PI / 180, n = w.f === 'escudo' || w.f === 'guanteletes' ? 0 : w.f === 'arco' ? 8 : 24, im = resplandor(TYPES[w.fus > 1 ? w.t[Math.floor(Clock.t / 420) % w.t.length] : (w.fus || w.ley) && Math.sin(Clock.t / 420) > 0 ? w.t[1] : w.t[0]].r[2], 30), q = Math.round(74 * k); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha *= OPTS.calm ? .42 : .42 + Math.sin(Clock.t / 340 + i * 2) * .07; cx.drawImage(im, Math.round(x + Math.cos(g) * n * k - q / 2), Math.round(y - Math.sin(g) * n * k - q / 2), q, q); cx.restore(); }
    /* estela del golpe */
    const e = this.est[i]; if ((this.golpe === i || this.golpe === 2) && !OPTS.calm) { if (ESTELA.includes(w.f)) this.cinta(cx, w, S.l, e, p.a, x, y); else { const c = silhouette(S.c, TYPES[w.t[0]].r[1]), c2 = w.fus ? silhouette(S.c, TYPES[w.t[1]].r[1]) : c; e.forEach(([g, X, Y], n) => { const [b, U, V] = e[n + 1] || [gira, x, y]; pinta(c, g, .1 + n * .09, X, Y); pinta(c2, (g + b) / 2, .13 + n * .09, (X + U) / 2, (Y + V) / 2); }); e.push([gira, x, y]); if (e.length > 5) e.shift(); } } else if (e.length) e.length = 0;
    pinta(d.sc < 1 || (d.fl > 0 && !OPTS.calm && Math.floor(d.fl / 45) & 1) ? silhouette(S.c, '#ffffff') : S.c, gira, clamp(d.vis, 0, 1));
  }
}
/* Retrato de cuerpo entero (menús, creación, presentación). view 'back' = mirando al otro lado; armas = [arma, arma] opcional */
const _bp = new Map();
function bigPerson(look, view = 'front', size = 64, armas = []) {
  const key = lookKey(look) + view + size + armas.map(w => w ? [w.f, w.t, w.st, w.fus, w.ley].join() : '').join('/'); let c = _bp.get(key); if (c) return c; if (_bp.size > 60) _bp.clear();
  const q = size * 2, k = Math.floor((q - 3) / 108 * 20) / 20, x = (c = mk(q, q)).getContext('2d'); c.hd = 1; x.translate(Math.round(q * .53), q - 2); if (view === 'back') { x.translate(-Math.round(q * .06), 0); x.scale(-1, 1); } const pon = (im, ox, oy) => x.drawImage(im, -Math.round(ox * k), -Math.round(oy * k));
  pon(manto(look, k, 0), LM, 120); if (!look.err) pon(piernas(look, k), 56, 56); for (const i of [1, 0]) { const w = armas[i], g = w ? GUARDIA[w.f][i] : [[-21, -49], [26, -50]][i], b = brazo(look, k, i, g[0], g[1]), hx = Math.round(b.x * k), hy = Math.round(b.y * k); if (!i) pon(tronco(look, k), 32, 120); if (w) { const a = armaMano(w, k, g[2]); x.drawImage(a.c, hx - a.ax, hy - a.ay); } x.drawImage(b.c, -b.ox, -b.oy); x.drawImage(puno(look, k, i, w ? g[2] : i ? 60 : 110, b), hx - Math.round(7 * k), hy - Math.round(7 * k)); } _bp.set(key, c); return c;
}

/* ---------- Armas en las manos sobre el mapa ---------- */
const MANO_MAPA = { down: [[3.2, 8.4, 122], [12.8, 8.4, 58]], up: [[12.8, 8.4, 58], [3.2, 8.4, 122]], left: [[7.6, 8.8, 142], [11.5, 8.4, 46]], right: [[8.4, 8.8, 38], [4.5, 8.4, 134]] };
function armasMapa(cx, look, W, dir, fr, X, Y, atras) {
  const P = MANO_MAPA[dir], lado = dir === 'left' || dir === 'right'; for (const i of [1, 0]) { const w = W[i]; if (!w || (lado ? (i === 1) !== atras : atras !== (dir === 'up'))) continue; const p = P[i], paso = fr === 1 ? 1 : fr === 2 ? -1 : 0, mx = lado ? (dir === 'left' ? -1 : 1) * paso * (i ? -1.5 : 1.5) : 0, x = par(X + p[0] + mx), y = par(Y + p[1] - (fr ? .5 : 0)), a = armaMano(w, .68, w.f === 'escudo' ? 90 : p[2], false, true); cx.drawImage(a.c, x - Math.round(a.ax) / 2, y - Math.round(a.ay) / 2); if (!atras && w.f !== 'escudo' && w.f !== 'guanteletes') { const S = SKINS[look.skin]; cx.fillStyle = '#2c1a20'; cx.fillRect(x - 1.5, y - 1.5, 3, 3); cx.fillStyle = S[0]; cx.fillRect(x - 1, y - 1, 2, 2); cx.fillStyle = S[1]; cx.fillRect(x - 1, y + .5, 2, .5); } }
}
