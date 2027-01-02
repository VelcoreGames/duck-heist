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
const lookKey = l => [l.skin, l.style, l.hair, l.tunic, l.cape ?? '', l.err || '', l.dor || '', l.tinte || '', l.cab ?? '', l.cue ?? '', l.esp ?? '', l.eco || ''].join();
function tonos(l) {
  if (l.err) { const T = TYPES[l.err].r, t = q => mix(q, T[l.tinte ? 2 : 3], l.tinte || .22); return { piel: NOCHE5, lobo: NOCHE5, pelo: NOCHE5, ropa: rampa(t('#7c78a0'), t('#4c4870'), t('#2c2848')), capa: rampa(t('#5c5480'), t('#38325a'), t('#201c38')), forro: rampa(t('#3c3458'), t('#262040'), t('#161228')), pant: NOCHE5, orla: [T[0], T[0], T[1], T[2], T[3]], guante: ACERO.map(c => mix(c, '#4c4468', .55)), bota: NOCHE5 }; }
  const S = SKINS[l.skin], H = HAIRS[l.hair], U = TUNICS[l.tunic], Q = l.cape != null ? TUNICS[l.cape] : [mix(U[1], '#6c3838', .3), mix(U[2], '#3a1c28', .35), mix(U[2], '#0e0a14', .5)], cla = [4, 5, 6].includes(l.tunic);
  return { piel: [mix(S[0], '#fff0d8', .4), S[0], mix(S[0], S[1], .4), S[1], mix(S[1], '#24141c', .6)], lobo: l.err ? NOCHE5 : LOBO, pelo: rampa(mix(H[0], '#ffe0a0', .16), H[0], H[1]), ropa: rampa(U[0], U[1], U[2]), capa: rampa(Q[0], Q[1], Q[2]), forro: rampa(mix(Q[1], '#4c3430', .4), mix(Q[2], '#2c1a22', .45), mix(Q[2], '#0c0810', .6)), pant: cla ? NOCHE5 : LINO5, orla: l.tunic === 4 ? ACERO : ORO5, guante: l.style === 4 ? ACERO : CUERO5, bota: cla ? CUERO5 : rampa('#6c5c50', '#3c322f', '#1e191c') };
}
const dorso = l => l.err ? 'errante' : l.style === 4 ? 'pesado' : l.style === 5 ? 'tunica' : 'ligero';

/* Capa y cintas: 4 fases de viento */
/* vuelo de la capa: f trae el cuadro del viento (0-3) y, de 4 en 4, cuánto la levanta el movimiento (0 quieta, 1 al correr, 2 en el aire o al caer, 3 barrida al frente) */
/* f trae el cuadro del viento (0-3) y, de 4 en 4, cuánto levanta la capa el movimiento (0 quieta, 1 al correr, 2 en el aire o al caer, 3 barrida al frente).
   inc inclina el cuerpo desde la cadera, de 6 en 6 grados */
const INC = inc => Math.round(inc / 6) * 6, pivote = (R, ids, inc, o) => { const a = inc * Math.PI / 180, x = -52 * Math.sin(a), y = 52 * Math.cos(a) - 52; for (const id of ids) R.pon(id, x, y, -inc, o); return R; };
const pieza = (k, f) => guarda(k + ESPEJO, f), coronaDe = l => l.esp ?? (l.tinte ? 0 : 1), cabDe = l => l.cab ?? l.style, sinCuello = l => l.cue > 4, cuello_ = (l, v) => sinCuello(l) ? 'nada' : 'p' + v;
function manto(l, k, f, inc = 0) { inc = INC(inc); return pieza('m' + lookKey(l) + k + '|' + f + '|' + inc, () => l.err || l.cue === 6 ? new Relieve(2, 2, k, 1, 1).canvas([paleta(l)], { linea: 0 }) : pivote(new Relieve(170, 150, k, 100, 128), ['c' + f + 'f'], inc).canvas([paleta(l)])); }
function tronco(l, k, ojos = 1, inc = 0, f = 0) { inc = INC(inc); return pieza('t' + lookKey(l) + k + '|' + (ojos ? 1 : 0) + '|' + inc + '|' + (l.err ? f & 3 : ''), () => l.err ? pivote(new Relieve(...(l.esp ? [156, 148, k, 76, 138] : [130, 134, k, 65, 124])), ['s' + coronaDe(l) + (f & 3)], inc).canvas([paleta(l)], { ojos, ex: 1.25 }) : pivote(new Relieve(132, 142, k, 62, 134), ['t' + traje(l) + 'f', cuello_(l, 'f'), 'k' + cabDe(l) + 'f'], inc).canvas([paleta(l)], { ojos })); }
function espalda(l, k, f, inc = 0) { inc = INC(inc); return pieza('E' + lookKey(l) + k + '|' + f + '|' + inc, () => l.err ? tronco(l, k, 0, inc, f) : pivote(new Relieve(190, 150, k, 95, 128), ['t' + traje(l) + 'e', l.cue === 6 ? 'nada' : 'c' + f + 'e', cuello_(l, 'e'), 'k' + cabDe(l) + 'e'], inc).canvas([paleta(l)])); }
function piernas(l, k, pose = 0, atras = 0) { return pieza('p' + lookKey(l) + k + '|' + pose + (atras ? 'e' : 'f'), () => new Relieve(116, 72, k, 58, 64).pon('l' + (traje(l) === 2 || traje(l) === 6 ? 2 : 0) + (atras ? 'e' : 'f') + pose).canvas([paleta(l)])); }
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
/* Cabello por peinado: masa de atrás y flequillo (contornos con puntas) */
const mix4 = (R, c, t) => R.map(q => mix(q, c, t));
/* Tronco, faldón y cabeza */
/* Brazo articulado: i 0 = cercano, 1 = lejano. Incluye la hombrera */
const HOMBRO = [[-9, -73], [10, -73]], HOMBRO_E = [[11.5, -72], [-14.5, -71]], LB = 17, LA = 16.5;
const CODO = new WeakMap();
function brazo(l, k, i, hx, hy, atras = false) {
  let [sx, sy] = (atras ? HOMBRO_E : HOMBRO)[i]; if (atras && i) sx += clamp((hx + 5) / 25, 0, 1) * 17; /* al cruzar, el hombro acompaña al brazo */ let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || .01; const e = d > LB + LA - .6 ? (LB + LA - .6) / d : d < 8 ? 8 / d : 1; hx = Math.round(sx + dx * e); hy = Math.round(sy + dy * e);
  const c = pieza('b' + lookKey(l) + k + '|' + i + (atras ? 'e' : 'f') + hx + '|' + hy, () => {
    dx = hx - sx; dy = hy - sy; d = Math.hypot(dx, dy); const a = (LB * LB - LA * LA + d * d) / (2 * d), h = Math.sqrt(Math.max(0, LB * LB - a * a)), bx = sx + dx * a / d, by = sy + dy * a / d, [ex, ey] = [[bx - dy * h / d, by + dx * h / d], [bx + dy * h / d, by - dx * h / d]].sort((p, q) => { const v = atras && !i ? -.8 : .5; return (q[1] - q[0] * v) - (p[1] - p[0] * v); })[0], g = (x, y) => Math.atan2(-y, x) * 180 / Math.PI;
    const T = l.err ? 1 : traje(l), o = { osc: i && !atras ? .74 : 1 }, c = new Relieve(112, 104, k, sx + 56, 0 - sy + 52).brazo(T, sx, sy, ex, ey, hx, hy, g(ex - sx, ey - sy), g(hx - ex, hy - ey), atras ? null : 'h' + T + 'f' + i, l.err, o).canvas([paleta(l)], { ex: l.err ? 1.15 : 1 }); CODO.set(c, [ex, ey]); return c;
  });
  return { c, x: hx, y: hy, ox: c.ax, oy: c.ay, codo: CODO.get(c) };
}
/* Mano: vista d dorso, p dedos cerrados, s suelta; v = −1 la voltea */
/* de espaldas la hombrera va aparte: se ve siempre, aunque el cuerpo tape el brazo */
function hombreraE(l, k, i) { const [sx, sy] = HOMBRO_E[i]; return pieza('H' + lookKey(l) + k + '|' + i, () => { const R = new Relieve(112, 104, k, sx + 56, 0 - sy + 52); R.ox = Math.round((56 - sx) * k); R.oy = Math.round((52 - sy) * k); return R.pon('h' + traje(l) + 'e' + i).canvas([paleta(l)]); }); }
function puno(l, k, i, ang = 70, vista = 'p', v = 1) { ang = ((Math.round(ang / 6) * 6) % 360 + 360) % 360; return pieza('u' + lookKey(l) + k + '|' + i + '|' + ang + vista + v, () => new Relieve(24, 24, k, 12, 12).pon('m' + vista + (l.err ? 1 : traje(l)), 0, 0, ang, { osc: i ? .86 : 1, s: MANO_S, v }).canvas([paleta(l)])); }
/* Cómo toma la mano i el arma: el mango cruza la palma, la muñeca sale del lado del antebrazo y según sea derecha o izquierda se le ve el dorso o los dedos.
   (x, y) y a = dónde y hacia dónde va el arma; modo 0 empuña, 1 suelta, 2 guantelete. lado recuerda de qué lado quedó la muñeca para que no brinque a media vuelta */
const MANO_S = 1.14, MUNECA = 4.6;
function agarra(l, k, i, p, atras, modo, lado = null) {
  const r = p.a * Math.PI / 180, g = [Math.cos(r), Math.sin(r)], b0 = brazo(l, k, i, p.x, p.y, atras), [ex, ey] = b0.codo, F = Math.atan2(ey - b0.y, b0.x - ex), f = [Math.cos(F), Math.sin(F)];
  if (modo) { const q = modo > 1 ? 1 : 3, b = brazo(l, k, i, p.x - f[0] * q, p.y + f[1] * q, atras), a = Math.atan2(b.codo[1] - b.y, b.x - b.codo[0]) * 180 / Math.PI; return { b, x: b.x - (modo > 1 ? f[0] * 2.5 : 0), y: b.y + (modo > 1 ? f[1] * 2.5 : 0), a, vista: 's', v: Math.cos(a * Math.PI / 180) < 0 ? -1 : 1, arma: a, lado: null }; }
  /* de las dos perpendiculares al mango, la muñeca usa la que mira al codo */
  const c = -(f[0] * -g[1] + f[1] * g[0]), s = lado && c * lado > -.3 ? lado : c < 0 ? -1 : 1, h = [-g[1] * s, g[0] * s], b = brazo(l, k, i, p.x + h[0] * MUNECA - f[0] * .8, p.y - h[1] * MUNECA + f[1] * .8, atras), z = -h[0] * g[1] + h[1] * g[0];
  return { b, x: b.x - h[0] * MUNECA + f[0] * .8, y: b.y + h[1] * MUNECA - f[1] * .8, a: p.a, vista: (z > 0) === (i === 0) ? 'd' : 'p', v: s < 0 ? 1 : -1, arma: p.a, lado: s };
}

/* ---------- De espaldas: así se ve al Portador en combate, con el rival al frente ---------- */

/* ---------- Arma en la mano: se dibuja en el ángulo pedido con el puño como ancla ---------- */
const EMPUNE = { espada: -20, katana: -21, dagas: -16, guadana: -8, hacha: -18, mazo: -20, mandoble: -24, guanteletes: -4, lanza: -8, escudo: 0, arco: 13, baston: -10 };
const PESO_V = { espada: 1.02, katana: 1.02, dagas: 1.02, guadana: 1.04, hacha: 1, mazo: .98, mandoble: 1.14, guanteletes: .62, lanza: 1.16, escudo: .74, arco: .92, baston: 1.04 }, ANCHO_V = { guadana: 34, escudo: 40, arco: 38, mazo: 30, hacha: 28, baston: 25, mandoble: 24, dagas: 16, guanteletes: 18 };
function armaMano(w, k, ang, shut = false, hd = false) {
  ang = Math.round(ang); k = Math.round(k * PESO_V[w.f] * 20) / 20;
  return guarda(['a', w.f, w.t.join('+'), w.st, w.relic ? 1 : 0, w.fus || 0, w.ley || '', k, ang, shut ? 1 : 0, hd, ESPEJO].join('|'), () => {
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
const GUARDIA_E = Object.fromEntries(Object.entries(GUARDIA).map(([f, [c, l]]) => [f, [[l[0], l[1], f === 'escudo' ? 90 : clamp(l[2], 34, 74)], [c[0] - (f === 'escudo' ? 15 : f === 'guanteletes' ? 17 : 8), c[1] - 4, f === 'escudo' ? 90 : 90 + (c[2] - 90) * .5]]])); GUARDIA_E.arco[1] = [-25, -64, 46];
/* un arma sola se toma con las dos manos */
const DOBLE = ['espada', 'katana', 'hacha', 'mazo', 'mandoble', 'guadana', 'lanza', 'baston'], AGARRE = 8.5;
const claseArma = f => FILO.includes(f) ? 'tajo' : PESADO.includes(f) ? 'mazazo' : f === 'lanza' ? 'estocada' : f === 'arco' ? 'tiro' : f === 'baston' ? 'conjuro' : 'golpe';
/* el peleador se dibuja en pixel fino: dos por unidad de pantalla */
const escala = u => Math.round(u * 40) / 20;
const ESTELA = ['espada', 'katana', 'dagas', 'guadana', 'hacha', 'mazo', 'mandoble', 'lanza', 'baston'];
class Luchador {
  constructor(look, s, atras = false) { this.atras = atras; this.lado = [null, null]; this.W = [null, null]; this.z = 1; this.blanco = 0; this.l = look; this.s = s; this.m = s ? -1 : 1; this.base = atras; this.vol = 0; this.aire = 0; this.barre = 0; this.ox = this.oy = this.sx = 0; this.vis = 1; this.cae = 0; this.golpe = -1; this.t = s * 900; this.h = [0, 1].map(() => ({ x: 0, y: 0, a: 0 })); this.g = [null, null]; this.est = [[], []]; this.inc = 0; this.p = null; this.cad = [0, 0]; this.cansa = 0; this.fan = null; }
  get estampa() { const w = this.W[0] || this.W[1]; const e = this.l.err || !w ? [3, 4] : ESTAMPA[w.f]; return this.l.jor ? [e[0], e[1] + this.l.jor] : e; }
  get postura() { return this.cae > .4 ? 2 : this.p ?? (this.cansa && !this.l.err ? 7 : this.estampa[0]); }
  /* cuánto se movió el hombro i por la cadera y la inclinación */
  hombro(i) { const [sx, sy] = (this.atras ? HOMBRO_E : HOMBRO)[i], r = this.inc * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), y = sy + 52; return [sx * c - y * s - sx + this.cad[0], sx * s + y * c - y + this.cad[1]]; }
  /* ¿la mano i es la del lado izquierdo de la pantalla? (sin contar el espejo del rival) */
  izq(i) { return this.atras ? i === 1 : i === 0; }
  get doble() { const [a, b] = this.W; return a && !b && DOBLE.includes(a.f); }
  /* de espaldas con dos armas, ambas apuntan al rival: la izquierda arriba, con el brazo por delante del cuerpo, y la derecha abajo */
  guardia(i, w) { if (this.atras && this.W[0] && this.W[1] && w) return i ? w.f === 'escudo' ? [34, -70, 90] : w.f === 'guanteletes' ? [32, -76, 40] : [29, -76, 54] : w.f === 'escudo' ? [30, -54, 90] : [31, -50, w.f === 'guanteletes' ? 20 : 26]; if (w && w.f === 'arco' && !this.atras && !i && !this.W[1]) return [16, -64, 14]; if (!i && w && this.doble) return this.atras ? [21, -57, w.f === 'lanza' ? 40 : 66] : [16, -56, w.f === 'lanza' ? 26 : 58]; return (this.atras ? GUARDIA_E : GUARDIA)[w ? w.f : 'guanteletes'][i]; }
  /* la guardia cambia poco a poco cuando cambia el arma */
  update(dt, W) { this.W = W; if (this.blanco > 0) this.blanco -= dt; if (this.barre > 0) this.barre -= dt; if (AEREAS.includes(this.p)) this.aire = 160; else if (this.aire > 0) this.aire -= dt; const C = CADERA[this.l.err ? 0 : this.postura], qc = Math.min(1, dt / 40), e = this.estampa; for (const z of [0, 1]) this.cad[z] += (C[z] - this.cad[z]) * qc; if (this.p === null) this.inc += (e[1] + this.cansa * 8 - this.inc) * Math.min(1, dt / 90); const q = Math.min(1, dt / 110); for (const i of [0, 1]) { const t = this.guardia(i, W[i]), g = this.g[i] ||= [...t]; for (let k = 0; k < 3; k++) g[k] += (t[k] - g[k]) * q; } }
  /* posición de la mano i en unidades y ángulo del arma */
  mano(i, w, T = Clock.t) {
    if (i && !w && this.doble && !this.h[1].x && !this.h[1].y) { const p = this.mano(0, this.W[0], T), r = p.a * Math.PI / 180, A = this.hombro(0), B = this.hombro(1); return { x: p.x - Math.cos(r) * AGARRE + A[0] - B[0], y: p.y + Math.sin(r) * AGARRE + A[1] - B[1], a: p.a, base: p.base }; }
    const t = this.guardia(i, w), g = this.g[i] || t, h = this.h[i], br = OPTS.calm ? 0 : Math.sin((T + this.t) / 430 + i * .7) * .9; let x = g[0] + h.x; /* de espaldas, la derecha que cruza llega hasta el costado: así el cuerpo no esconde el arma */ if (this.atras && !i && x < 9) x = Math.max(-23, x - (9 - x) * 1.1);
    let y = g[1] + h.y + br; /* de espaldas, con el arco, la izquierda espera en la cuerda */ if (this.atras && i && !w && this.W[0] && this.W[0].f === 'arco') { const q = clamp(1 - Math.hypot(h.x, h.y) / 14, 0, 1), p = this.mano(0, this.W[0], T), r = p.a * Math.PI / 180, A = this.hombro(0), B = this.hombro(1); x = lerp(x, p.x - Math.cos(r) * 34 + A[0] - B[0], q); y = lerp(y, p.y + Math.sin(r) * 34 + A[1] - B[1], q); }
    return { x, y, a: g[2] + h.a, base: t[2] }; }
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
  prepara(u) { const k = escala(u), l = this.l, B = this.atras; ESPEJO = this.m < 0 ? -1 : 1; if (!l.err) for (let p = 0; p < PASOS.length; p++) piernas(l, k, p, B); for (let f = 0; f < 12; f++) if (f < 4 || f & 1) B ? espalda(l, k, f) : manto(l, k, f); if (!B) { tronco(l, k, true); tronco(l, k, false); } ESPEJO = 1; }
  dibuja(cx, X, Y, u, W, D) {
    if (this.vis <= 0) return; const k = escala(u), E = !!this.l.err, T = Clock.t + this.t, corre = Math.abs(this.ox) > 8, fase = OPTS.calm ? 0 : Math.floor(T / (corre ? 90 : 190)) & 3, pose = this.postura, alza = this.barre > 0 ? 3 : AEREAS.includes(pose) || this.aire > 0 ? 2 : corre || pose === P_.honda ? 1 : 0, br = OPTS.calm ? 0 : Math.sin(T / (this.cansa ? 260 : 430)) * (.7 + this.cansa * .6) + (E ? Math.sin(T / 620) * 2.4 - 3 : 0), ba = Math.round(br * k), cx0 = Math.round(this.cad[0] * k), cy0 = Math.round(this.cad[1] * k), H0 = [0, 1].map(i => this.hombro(i).map(v => Math.round(v * k)));
    X = par(X + this.ox + this.sx); Y = par(Y + this.oy); cx.save(); ESPEJO = this.m * (this.vol ? -1 : 1) < 0 ? -1 : 1; cx.globalAlpha = clamp(this.vis, 0, 1); if (this.cae > 0) { cx.beginPath(); cx.rect(X - 200, Y - 300, 400, 302); cx.clip(); } cx.translate(X, Y); cx.scale(this.m * (this.vol ? -1 : 1) / 2 * this.z, .5 * this.z); if (this.blanco > 0 && !OPTS.calm) cx.filter = 'brightness(1.9)'; const pon = (c, dy) => cx.drawImage(c, -c.ax, dy - c.ay);
    const B = this.atras, fv = alza * 4 + (alza || corre ? fase | 1 : fase), ladea = f => { cx.save(); cx.translate(cx0, cy0 - Math.round(52 * k)); cx.translate(0, Math.round(52 * k)); f(); cx.restore(); };
    /* al correr deja su sombra atrás */
    if (this.fan) { const a = cx.globalAlpha; for (const [n, g] of this.fan.entries()) { cx.save(); cx.globalAlpha = a * (.1 + n * .09); cx.translate((g.x - this.ox) * this.m * (this.vol ? -1 : 1) * 2 / this.z, (g.y - this.oy) * 2 / this.z); cx.scale(g.z / this.z, g.z / this.z); if (!E) pon(piernas(this.l, k, g.p, B), 0); ladea(() => pon(B ? espalda(this.l, k, fv, this.inc) : E ? tronco(this.l, k, 1, this.inc, fv) : manto(this.l, k, fv, this.inc), 0)); cx.restore(); } this.fan.push({ x: this.ox, y: this.oy, z: this.z, p: pose }); if (this.fan.length > 3) this.fan.shift(); }
    if (!B) ladea(() => pon(manto(this.l, k, fv, this.inc), ba)); if (!E) pon(piernas(this.l, k, pose, B), 0);
    /* de espaldas, los brazos trabajan al frente: el cuerpo y la capa siempre los tapan; la hombrera izquierda asoma por el costado y la derecha, la de este lado, va encima */
    const orden = B ? [1, 0, 'c'] : [1, 'c', 0], hom = i => cx.drawImage(...(c => [c, H0[i][0] - c.ax - (i ? Math.round(3.5 * k) : 0), H0[i][1] + ba - c.ay])(hombreraE(this.l, k, i)));
    for (const i of orden) {
      if (i === 'c') { if (B) hom(1); ladea(() => pon(B ? espalda(this.l, k, fv, this.inc) : tronco(this.l, k, T % 3800 > 130, this.inc, fv), ba)); if (B) hom(0); continue; }
      const w = W[i], p0 = this.mano(i, w), q = agarra(this.l, k, i, p0, B, w ? w.f === 'guanteletes' ? 2 : 0 : i && this.doble ? 0 : 1, this.lado[i]), b = q.b, p = { ...p0, a: q.arma }, d = w && D[i], [qx, qy] = H0[i], hx = Math.round(q.x * k) + qx, hy = Math.round(q.y * k) + ba + qy; this.lado[i] = q.lado; const funda = w && (w.f === 'guanteletes' || w.f === 'escudo'), arma = () => { if (w && d && d.vis > 0 && d.sc > 0) this.arma(cx, w, k, p, hx + (d.ox || 0) * this.m * 2, hy + (d.oy || 0) * 2, d, i); }, pu = () => { const c = puno(this.l, k, B ? 0 : i, q.a, q.vista, q.v); cx.drawImage(c, hx - c.ax, hy - c.ay); };
      if (!funda) arma(); cx.drawImage(b.c, qx - b.ox, qy + ba - b.oy); pu(); if (funda) arma();
    } cx.restore(); ESPEJO = 1;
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
  const q = size * 2, k = Math.floor((q - 3) / 108 * 20) / 20, x = (c = mk(q, q)).getContext('2d'); c.hd = 1; x.translate(Math.round(q * .53), q - 2); if (view === 'back') { x.translate(-Math.round(q * .06), 0); x.scale(-1, 1); } const pon = im => x.drawImage(im, -im.ax, -im.ay); ESPEJO = view === 'back' ? -1 : 1;
  pon(manto(look, k, 0)); if (!look.err) pon(piernas(look, k)); for (const i of [1, 0]) { const w = armas[i], g = w ? GUARDIA[w.f][i] : [[-21, -49], [26, -50]][i], q = agarra(look, k, i, { x: g[0], y: g[1], a: w ? g[2] : 90 }, false, w ? w.f === 'guanteletes' ? 2 : 0 : 1), b = q.b, hx = Math.round(q.x * k), hy = Math.round(q.y * k); if (!i) pon(tronco(look, k)); if (w) { const a = armaMano(w, k, q.arma); x.drawImage(a.c, hx - a.ax, hy - a.ay); } x.drawImage(b.c, -b.ox, -b.oy); const u = puno(look, k, i, q.a, q.vista, q.v); x.drawImage(u, hx - u.ax, hy - u.ay); } ESPEJO = 1; _bp.set(key, c); return c;
}

/* ---------- Armas en las manos sobre el mapa ---------- */
const MANO_MAPA = { down: [[3, 4.4, 122], [13, 4.4, 58]], up: [[13, 4.4, 58], [3, 4.4, 122]], left: [[5.2, 4.8, 142], [10.5, 4.6, 46]], right: [[10.8, 4.8, 38], [5.5, 4.6, 134]] };
function armasMapa(cx, look, W, dir, fr, X, Y, atras) {
  const P = MANO_MAPA[dir], lado = dir === 'left' || dir === 'right'; for (const i of [1, 0]) { const w = W[i]; if (!w || (lado ? (i === 1) !== atras : atras !== (dir === 'up'))) continue; const p = P[i], paso = fr === 1 ? 1 : fr === 2 ? -1 : 0, mx = lado ? (dir === 'left' ? -1 : 1) * paso * (i ? -1.5 : 1.5) : 0, x = par(X + p[0] + mx), y = par(Y + p[1] - (fr ? .5 : 0)), a = armaMano(w, .68, w.f === 'escudo' ? 90 : p[2], false, true); cx.drawImage(a.c, x - Math.round(a.ax) / 2, y - Math.round(a.ay) / 2); if (!atras && w.f !== 'escudo' && w.f !== 'guanteletes') { /* puño cerrado: nudillos con luz y sombra abajo; del mismo material que el traje */ const t = look.cape != null ? traje(look) : 3, S = t < 2 || t === 4 ? ['#aab7c8', '#6d7b92', '#414c60'] : t === 5 ? ['#cdbd9c', '#948262', '#57493a'] : t === 3 ? [SKINS[look.skin][0], SKINS[look.skin][1], '#4a2c26'] : ['#9a7250', '#654630', '#38251c'], R = (c, a, b, w, h) => { cx.fillStyle = c; cx.fillRect(x + a, y + b, w, h); }; R('#1d131b', -1, -1.5, 2, 3); R('#1d131b', -1.5, -1, 3, 2); R(S[1], -1, -1, 2, 2); R(S[0], -1, -1, 2, .5); R(S[0], -1, -.5, .5, .5); R(S[0], 0, -.5, .5, .5); R(S[2], -.5, .5, 1.5, .5); } }
}
