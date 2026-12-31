/* ============================================================
   MÓDULO 7 · PERSONAJES: sprite de mapa (16x20) y retrato grande
   aspecto = {skin, style, hair, tunic}
   ============================================================ */
const SKINS = [['#ffe0c0', '#e8b48c'], ['#f8cca0', '#d89868'], ['#d8a070', '#b07848'], ['#a87048', '#804c30'], ['#78482c', '#58301c']];
const HAIRS = [['#6c4428', '#442818'], ['#383440', '#201c28'], ['#e8b840', '#b07c20'], ['#c84830', '#8c2820'], ['#e8e8f0', '#a8a8c0'], ['#4878d0', '#2c4c98'], ['#58a858', '#347040'], ['#d878b0', '#a04c80']];
const TUNICS = [['#e87868', '#c84038', '#8c2430'], ['#78a8f0', '#3c6cc8', '#284888'], ['#80d080', '#409850', '#286038'], ['#c890e8', '#8850b8', '#583480'], ['#f0c860', '#d09028', '#8c5c18'], ['#a8b0c0', '#687488', '#424c60'], ['#f8f4e8', '#d0c4b0', '#94866c'], ['#606070', '#383848', '#202030']];
const HSTYLES = ['Corto', 'Largo', 'Puntas', 'Coleta', 'Casco', 'Capucha', 'Cinta'];
/* Personas del mapa en pixel fino (40×56): se arman por piezas con volumen; perfil derecho = izquierdo volteado */
const _cs = new Map();
function charSprite(look, dir, frame) {
  const key = [look.skin, look.style, look.hair, look.tunic, dir, frame].join(); let c = _cs.get(key); if (c) return c;
  const P = new Pin(40, 56), lado = dir === 'left' || dir === 'right', back = dir === 'up', st = look.style, S = SKINS[look.skin], H = HAIRS[look.hair], U = TUNICS[look.tunic], ln = '#2c1a20';
  const piel = [mix(S[0], '#fff0d8', .35), S[0], S[1], mix(S[1], '#502028', .3)], pelo = [mix(H[0], '#fff0c0', .42), mix(H[0], '#ffffff', .12), H[0], H[1], mix(H[1], '#180c18', .35)], ropa = [mix(U[0], '#ffffff', .25), U[0], U[1], U[2], mix(U[2], '#180c18', .35)], pant = ['#707c9c', '#545e80', '#3c4462', '#282c44'], bota = ['#a06c48', '#74482f', '#4c2c20', '#301a16'], met = ['#f8fcff', '#c8d4e4', '#94a4bc', '#647490', '#40485f'], oro = ['#fff0a0', '#f0c048', '#b88028', '#7c5018'];
  const bob = frame ? 1 : 0, by = 3 - bob, el = (cx, cy, rx, ry, R, k = 0) => P.area(cx - rx - 1, cy - ry - 1, rx * 2 + 3, ry * 2 + 3, (x, y) => { const a = (x + .5 - cx) / rx, b = (y + .5 - cy) / ry; if (a * a + b * b > 1) return 0; const z = -a * .55 - b * .75 + k; return R[z > .55 ? 0 : z > -.15 ? 1 : z > -.62 ? 2 : Math.min(3, R.length - 1)]; });
  const paso = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  /* piernas y botas */
  const pierna = (x, w, lift, atras, dx = 0) => { const R = atras ? pant.slice(1).concat(pant[3]) : pant; P.area(x, 38, w, 11 - lift, (i, j) => { const q = i - x; return j > 46 - lift ? bota[atras ? 2 : 1] : q === 0 ? R[0] : q >= w - 2 ? R[2] : R[1]; }); const y = 47 - lift; P.rect(x - (dx < 0 ? 2 : 0), y, w + (lado ? 2 : 0), 5, bota[atras ? 2 : 1]); P.rect(x - (dx < 0 ? 2 : 0), y, w + (lado ? 2 : 0), 1, bota[0]); P.rect(x - (dx < 0 ? 2 : 0), y + 4, w + (lado ? 2 : 0), 1, bota[3]); };
  if (lado) { pierna(18 + paso * 4, 6, paso ? 1 : 0, true, -1); pierna(17 - paso * 4, 6, paso ? 1 : 0, false, -1); } else { pierna(13, 6, paso > 0 ? 3 : 0, false); pierna(21, 6, paso < 0 ? 3 : 0, false); P.rect(19, 38, 2, 8, pant[3]); }
  /* brazos de atrás, tronco, cinturón */
  const brazo = (x, y, h, sw, R = ropa) => { P.area(x, y, 5, h, (i, j) => { const q = i - x; if ((j === y) && (q === 0 || q === 4)) return 0; return q < 1 ? R[1] : q < 3 ? R[2] : R[3]; }); P.rect(x, y + h - 2, 5, 2, mix(U[0], '#fff4d8', .5)); el(x + 2.5 + sw, y + h + 1.5, 2.6, 2.4, piel); };
  if (lado) { P.area(13, 27 + by - 3, 14, 17, (x, y) => { const q = x - 13, j = y - 24 - by; if (q < 1 && j < 3) return 0; return j > 14 ? ropa[3] : q < 3 ? ropa[1] : q < 9 ? ropa[2] : ropa[3]; }); } else P.area(10, 24 + by, 20, 18, (x, y) => { const j = y - 24 - by, w = 7.5 + j * .13, d = x + .5 - 20; if (Math.abs(d) > w) return 0; if (j > 15) return ropa[3]; const pl = j > 11 && (x % 4 === 1); return pl ? ropa[3] : d < -w * .5 ? ropa[1] : d < w * .45 ? ropa[2] : ropa[3]; });
  if (!lado && !back) { P.line(20, 25 + by, 20, 33 + by, ropa[3]); P.line(17, 24 + by, 20, 28 + by, ropa[0]); P.line(23, 24 + by, 20, 28 + by, ropa[1]); P.set(18, 31 + by, ropa[0]); }
  const cy = 34 + by; P.rect(lado ? 13 : 12, cy, lado ? 14 : 16, 3, '#5c3824'); P.rect(lado ? 13 : 12, cy, lado ? 14 : 16, 1, '#8c5c3c'); if (!back) { const x = lado ? 13 : 18; P.rect(x, cy - 1, 4, 5, oro[2]); P.rect(x, cy - 1, 3, 4, oro[1]); P.set(x, cy - 1, oro[0]); P.set(x + 1, cy + 1, oro[3]); }
  if (lado) brazo(17 - paso * 3, 26 + by, 10, -paso); else { brazo(8, 25 + by + (paso > 0 ? -1 : 0), 10 - Math.abs(paso), 0); brazo(27, 25 + by + (paso < 0 ? -1 : 0), 10 - Math.abs(paso), 0); }
  if (back && st !== 4) for (let i = 0; i < 7; i++) P.rect(13 + i * 2, 27 + by + (i % 3), 1, 7, ropa[3]);
  /* cabeza */
  const hy = 15 + by; P.rect(17, 23 + by, 6, 3, piel[3]);
  if (!back) { const hx = lado ? 18 : 20; el(hx, hy + 1, lado ? 10 : 10.4, 9.6, piel, .22); if (!lado) for (const x of [9, 29]) el(x + 1, hy + 3, 2, 2.6, piel); else { P.rect(7, hy + 3, 2, 2, piel[1]); el(23, hy + 3, 2, 2.8, [piel[1], piel[2], piel[3], piel[3]]); }
    const ojo = (x, w = 3) => { P.rect(x, hy + 1, w, 5, '#20141c'); P.rect(x, hy + 1, w - 1, 2, '#ffffff'); P.set(x + w - 1, hy + 4, '#5c4860'); P.rect(x, hy - 1, w, 1, H[1]); }; if (lado) { ojo(11); P.rect(13, hy + 7, 3, 1, mix(S[0], '#f07068', .45)); P.rect(10, hy + 8, 3, 1, piel[3]); } else { ojo(14); ojo(23); P.rect(12, hy + 6, 3, 2, mix(S[0], '#f07068', .4)); P.rect(25, hy + 6, 3, 2, mix(S[0], '#f07068', .4)); P.rect(19, hy + 7, 3, 1, piel[3]); P.set(20, hy + 5, piel[2]); } } else el(20, hy + 1, 10.4, 9.6, piel);
  /* cabello, casco o capucha: casquete con borde propio según el peinado */
  const casq = (rx, ry, lim, R, tx = 1, ox = 0) => P.area(3, hy - 15, 35, 34, (x, y) => { const a = (x + .5 - 20 - ox) / rx, b = (y + .5 - hy + 1) / ry; if (a * a + b * b > 1 || y > lim(x)) return 0; const m = tx ? (rn(x * 3 + (y >> 3), 11) - .5) * .7 : 0, z = -a * .55 - b * .72 + m; return y > lim(x) - 1.2 ? R[4] : R[z > .72 ? 0 : z > .3 ? 1 : z > -.24 ? 2 : z > -.6 ? 3 : 4]; });
  const mecha = (x, y, X, Y, g, R = pelo) => { for (let t = 0; t <= 14; t++) { const k = t / 14, w = g * (1 - k); for (let q = -w; q <= w; q++) P.set(x + (X - x) * k + q, y + (Y - y) * k, q < -w * .3 ? R[1] : q < w * .4 ? R[2] : R[3]); } };
  if (st < 4 || st === 6) {
    if (st === 1) { if (back) P.area(8, hy, 24, 17, (x, y) => { const q = rn(x * 3, 21), b = hy + 13 + rn(x >> 1, 5) * 4; return y > b ? 0 : y > b - 1.5 ? pelo[4] : pelo[x < 13 ? (q > .5 ? 1 : 2) : q > .7 ? 1 : q > .3 ? 2 : x > 26 ? 4 : 3]; }); else if (lado) P.area(19, hy, 12, 17, (x, y) => { const q = x - 19, w = 11 - Math.max(0, y - hy - 10) * .8; return q > w || (q < 3 && y < hy + 6) ? 0 : pelo[q % 4 === 3 ? 4 : q < 4 ? 2 : 3]; }); else for (const x of [7, 28]) P.area(x, hy, 5, 16, (i, j) => pelo[(i - x) % 5 === 4 ? 4 : (i - x) < 2 ? 1 : 3]); }
    if (st === 3) { if (back) { mecha(20, hy + 4, 21, hy + 24, 4.5); P.rect(16, hy + 4, 9, 3, oro[1]); } else if (lado) { mecha(29, hy - 5, 36, hy + 12, 4); P.rect(28, hy - 6, 4, 4, oro[1]); } else { el(29, hy - 9, 4, 4, pelo); } }
    if (st === 2 || st === 6) { const pts = lado ? [[12, -8, 7, -15], [18, -10, 16, -18], [24, -9, 27, -17], [28, -5, 35, -11], [30, 0, 37, -3], [29, 5, 35, 5]] : [[11, -7, 5, -12], [15, -9, 11, -18], [20, -10, 20, -19], [25, -9, 29, -18], [29, -7, 35, -12], [30, 0, 36, -3], [10, 0, 4, -3]]; for (const [a, b, d, e] of pts) mecha(a, hy + b, d, hy + e, 4.5); }
    const fle = st === 1 ? [-1, 0, 1, 0] : st === 3 ? [0, -2, -3, -1] : [0, 2, -1, 1]; casq(12, 12.4, back ? x => hy + 8 + (x % 5 < 2 ? 2 : 0) - Math.abs(x - 20) * .15 : lado ? x => x < 20 ? hy - 3 + fle[(x >> 1) & 3] : hy + 8 - Math.max(0, x - 27) - (x < 22 ? 5 : 0) : x => (Math.abs(x - 19.5) > 9 ? hy + 5 : hy - 3 + fle[(x >> 1) & 3]), pelo);
    if (st === 6) { const y = hy - 5; P.area(8, y, 25, 4, (x, j) => { const d = Math.abs(x + .5 - 20); return d > 12 ? 0 : oro[j === y ? 0 : j === y + 3 ? 2 : x > 26 ? 2 : 1]; }); if (back) { mecha(20, y + 3, 26, y + 15, 2, [oro[0], oro[0], oro[1], oro[2]]); mecha(20, y + 3, 16, y + 13, 2, [oro[0], oro[0], oro[1], oro[2]]); } else { const x = lado ? 11 : 20; for (const [a, b] of [[0, -1], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [-1, 1], [1, 1], [-2, 1], [2, 1], [-1, 2], [1, 2]]) P.set(x + a, y + b, a || b < 0 || b > 3 ? '#e8f4ff' : '#ffffff'); } if (lado) mecha(30, y + 2, 37, y + 10, 2, [oro[0], oro[0], oro[1], oro[2]]); }
  } else if (st === 4) {
    mecha(20, hy - 11, lado ? 32 : 26, hy - 17, 4, [H[0], mix(H[0], '#ffffff', .3), H[0], H[1]]); casq(12.4, 12.8, back ? () => hy + 10 : lado ? x => x < 17 ? hy : hy + 10 : x => Math.abs(x - 19.5) > 8 ? hy + 9 : hy, met, 0); if (!back) P.rect(lado ? 8 : 12, hy + 1, lado ? 9 : 16, 1, mix(S[1], '#201018', .5)); P.area(7, hy - 3, 26, 3, (x, y) => Math.abs(x + .5 - 20) > 12 ? 0 : oro[y === hy - 3 ? 0 : y === hy - 1 ? 2 : 1]); P.line(20, hy - 13, 20, hy - 4, met[0]); P.line(21, hy - 13, 21, hy - 4, met[3]); for (const x of lado ? [22] : [10, 29]) { P.set(x, hy + 4, oro[1]); P.set(x, hy + 7, oro[1]); }
  } else { casq(13, 14, back ? () => hy + 13 : lado ? x => x < 16 ? hy - 3 : hy + 13 - Math.max(0, 20 - x) * 2 : x => { const d = Math.abs(x - 19.5); return d > 8.5 ? hy + 12 : hy - 6 + d * .45; }, ropa, 0); if (!back) { if (lado) P.line(15, hy - 3, 17, hy + 8, ropa[4]); else P.area(11, hy - 6, 18, 5, (x, y) => { const e = hy - 5 + Math.abs(x - 19.5) * .45; return y >= e && y < e + 2 ? mix(S[1], '#201018', .45) : 0; }); } mecha(22, hy - 11, lado ? 33 : 26, hy - 16, 3, ropa); }
  P.outline(ln); c = P.canvas(); if (dir === 'right') { const f = mk(40, 56), q = f.getContext('2d'); f.hd = 1; q.translate(40, 0); q.scale(-1, 1); q.drawImage(c, 0, 0, 40, 56); c = f; }
  _cs.set(key, c); return c;
}

/* Retrato grande para combate y creación (front/back) */
const _bp = new Map();
function bigPerson(look, view = 'front', size = 64) {
  const key = [look.skin, look.style, look.hair, look.tunic, view, size, look.cape ?? ''].join(); let c = _bp.get(key); if (c) return c;
  const R = new RasterF(size, size), sk = SKINS[look.skin], hr = HAIRS[look.hair], tu = TUNICS[look.tunic], back = view === 'back', cp = look.cape != null ? TUNICS[look.cape] : [mix(tu[1], '#fff0c0', .25), mix(tu[2], '#803020', .3), mix(tu[2], '#201020', .45)];
  R.grp(size / 2, size / 2 + 3 * size / 64, 90, size / 64 * .93); const H3 = [mix(hr[0], '#ffffff', .3), hr[0], hr[1]], S3 = [sk[0], sk[0], sk[1]], T3 = tu, met = ['#e8eef8', '#a0aec4', '#64728c'], gold = TRIM[2], ln = '#28202c';
  const shade = (r, a = -.2, b = .45) => (u, d, l, w) => { const e = d / (d < 0 ? l : w); return e < a ? r[0] : e < b ? r[1] : r[2]; };
  // capa
  R.strip(-28, 6, 0, u => 13 + (6 - u) * .22, u => 13 + (6 - u) * .22, (u, d, l) => { if (u < -25.5) return u < -27 ? '#b88028' : '#f0c848'; const z = Math.sin(d * .95 + Math.sin(u / 9) * .7) - d / l * .35 + (6 - u) * .006; return z > .62 ? mix(cp[0], cp[1], .35) : z > -.1 ? cp[1] : z > -.7 ? cp[2] : mix(cp[2], '#180818', .4); });
  if (!back) {
    for (const q of [-1, 1]) { R.strip(-29, -14, q * 5, 4.4, 4.4, shade(['#6c7898', '#4c5470', '#343a52'])); R.strip(-31, -23, q * 5.4, 5, 5, shade(['#8c6044', '#5c3c2c', '#3c241c'])); }
    R.strip(-18, 7, 0, u => 10 + (7 - u) * .1, u => 10 + (7 - u) * .1, shade(T3)); R.strip(-18, 6, 0, 2, 2, T3[0]); R.strip(-9, -5.5, 0, 11, 11, '#6c4830'); R.disc(-7, 0, 2.6, 2.6, gold[1]); R.disc(-7, 0, 1.2, 1.2, gold[2]);
    for (const q of [-1, 1]) { R.strip(-10, 4, q * 13, 3.6, 3.6, shade(T3)); R.disc(-11, q * 13.4, 3.4, 3.2, ballTone(S3)); R.strip(-9, -5, q * 13.2, 4, 4, shade(met)); R.disc(4.5, q * 12, 5.4, 6, ballTone(met)); }
    R.strip(5, 9, 0, 4, 4, sk[1]); R.disc(17, 0, 10.5, 11, ballTone([sk[0], sk[0], sk[1]]));
    for (const q of [-1, 1]) { R.strip(13, 18, q * 4.6, 1.4, 1.4, '#28202c'); R.strip(16.4, 18, q * 4.6 - .5, .6, .6, '#ffffff'); R.strip(19.5, 20.6, q * 4.8, 2.2, 2.2, hr[1]); }
    R.strip(9.6, 10.6, 0, 1.8, 1.8, sk[1]);
  } else {
    for (const q of [-1, 1]) R.disc(4.5, q * 12.5, 5.6, 6.4, ballTone(met));
    R.strip(4, 9, 0, 9, 9, (u, d) => d < 2 ? cp[0] : cp[1]); R.disc(17, 0, 10.5, 11, ballTone(S3)); for (const q of [-1, 1]) R.strip(-10, 1, q * 15.5, 3.2, 3.2, shade(T3));
  }
  // cabello
  const st = look.style, cap = (lim, tone, ru = 12, rv = 12.4) => R.each((u, v) => { const x = (u - 18) / ru, y = v / rv; if (x * x + y * y > 1 || u < lim(v)) return; return tone(y, x, u, v); }), ht = r => (y, x, u, v) => { const z = -y * .5 + x * .8; const q = z + (rn(Math.floor(v * 2.2 + 60 + u * .12), 17) - .5) * .85; return q > .72 ? r[0] : q > .3 ? mix(r[0], r[1], .55) : q > -.25 ? r[1] : q > -.6 ? r[2] : mix(r[2], '#180818', .35); };
  if (st <= 3 || st === 6) {
    if (st === 1) { if (back) R.strip(-6, 16, 0, 12, 12, shade(H3)); else for (const q of [-1, 1]) R.strip(-3, 18, q * 11, 2.8, 2.8, shade(H3)); }
    if (st === 3) { R.disc(29, 2, 3.6, 5, ballTone(H3)); if (back) R.poly([[24, -4], [24, 4], [4, 5], [-4, 0], [6, -4]], (u, v) => v < 0 ? H3[0] : H3[1]); }
    cap(back ? v => 7 + Math.abs(v) * .1 + (Math.floor(v + 20) % 5) * .5 : v => 21 - Math.abs(v) * .1 - (Math.floor(v + 21) % 6) * .7 - (Math.abs(v) > 9 ? 9 : 0), ht(H3));
    if (st === 2 || st === 6) for (let i = -3; i <= 3; i++) { const a = i * .42, q = 11; R.poly([[18 + Math.cos(a - .24) * q, Math.sin(a - .24) * q], [18 + Math.cos(a + .1) * (q + 8), Math.sin(a + .1) * (q + 8)], [18 + Math.cos(a + .24) * q, Math.sin(a + .24) * q]], i < 1 ? H3[0] : H3[1]); }
    if (st === 6) { R.strip(20.4, 23.4, 0, 11.6, 11.6, (u, d) => d < -4 ? gold[0] : d < 5 ? gold[1] : gold[2]); if (back) { R.poly([[22, 1], [20, 4], [8, 8], [9, 3]], gold[1]); R.poly([[22, -1], [20, 0], [6, 2], [8, -2]], gold[0]); } else R.poly([[25.4, 0], [22.6, 1.2], [21.9, 3.6], [21.2, 1.2], [18.6, 0], [21.2, -1.2], [21.9, -3.6], [22.6, -1.2]], '#ffffff'); }
  } else if (st === 4) {
    cap(back ? v => 6 : v => Math.abs(v) > 8 ? 8 : 20.5, (y, x) => { const z = -y * .6 + x * .8; return z > .4 ? met[0] : z > -.3 ? met[1] : met[2]; }, 12.6, 13);
    R.strip(19, 21.5, 0, 12.4, 12.4, (u, d) => d < 0 ? gold[0] : gold[1]); R.poly([[29, -2], [38, 3], [30, 2]], hr[0]); R.poly([[29, -2], [36, -6], [38, 3], [30, 2]], hr[0]); R.poly([[29, 0], [35, 5], [28, 4]], hr[1]);
    for (const q of [-1, 1]) R.poly([[20, q * 12], [30, q * 18], [24, q * 12]], gold[1]);
  } else {
    cap(back ? v => 4 : v => Math.abs(v) > 8.6 ? 4 : 21.5 - Math.abs(v) * .25, (y, x) => { const z = -y * .6 + x * .8; return z > .4 ? T3[0] : z > -.2 ? T3[1] : T3[2]; }, 13.4, 14); R.poly([[29, -3], [35, 1], [29, 4]], T3[1]);
  }
  relieve(R, .06); R.outline(ln); c = R.canvas(); _bp.set(key, c); return c;
}
const shadow = (cx, x, y, rx, ry = rx * .38, a = .34) => { cx.fillStyle = `rgba(28,16,36,${a})`; x = par(x); y = par(y); ry = par(Math.max(1.5, ry)); for (let j = -ry; j < ry; j += .5) { const w = par(rx * Math.sqrt(Math.max(0, 1 - ((j + .25) / ry) ** 2))); if (w > 0) cx.fillRect(x - w, y + j, w * 2, .5); } };
