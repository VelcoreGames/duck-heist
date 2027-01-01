/* ============================================================
   MÓDULO 36 · ZAAH EN GUERRA: defensas, ruinas, gente con miedo,
   ataques a la aldea y el sonido de un mundo enfermo.
   Mientras Vhorr siga en pie (EN_GUERRA) todo está oscuro y cerrado;
   al terminar la historia vuelven las flores, la luz y la música.
   ============================================================ */
const ACERO_V = ['#a8acb4', '#747a86', '#4c505e', '#30323e', '#1a1a24'], CARBON = ['#5c5054', '#40363c', '#2c252c', '#1c171e', '#0e0b12'], VIEJA = ['#8c7660', '#665242', '#48382f', '#302522', '#1a1416'];

/* ---------- Piezas del terreno: E empalizada  X estacas  A antorcha  u tumba  s restos ---------- */
{
  const antes = Tiles.obj;
  Tiles.obj = function (ch, biome, f = 0) {
    if (!'EXAus'.includes(ch)) return antes.call(this, ch, biome, f); const G_ = PAL[biome].g, K = PAL[biome].rock;
    return this.fino('o' + ch + biome + f, 16, 32, P => {
      const R = mulberry(f * 97 + ch.charCodeAt(0)), pasto = (n = 9) => { for (let i = 0; i < n; i++) { const x = 2 + R() * 28; P.line(x, 63, x + R() * 4 - 2, 58 - R() * 4, G_[1 + (i & 1)]); } };
      if (ch === 'E') {
        for (let i = 0; i < 3; i++) { const x = i * 11 - 1 + (i ? 0 : 1), w = 10, y0 = 8 + R() * 7 | 0, nudo = 26 + R() * 24 | 0; P.area(x, y0, w, 63 - y0, (a, b) => { const u = a - x, t = b - y0, m = Math.abs(u - w / 2 + .5); if (t < 12 && m > t * .42) return 0; if (u === 0 || u === w - 1 || t < 12 && m > t * .42 - 1.3) return TINTA; if (b > 56 && rn(a, b) > .45) return VIEJA[4]; if (Math.hypot(u - 5, (b - nudo) * .7) < 2) return VIEJA[4]; const n = rn(a + i * 31, b >> 3); return t < 12 ? (u < 4 ? '#b89c7c' : VIEJA[1]) : u < 3 ? (n > .7 ? VIEJA[0] : VIEJA[1]) : u < 6 ? (n > .75 ? VIEJA[3] : VIEJA[2]) : VIEJA[3]; }); }
        for (const y of [27, 48]) { P.rect(0, y - 1, 32, 6, TINTA); P.area(0, y, 32, 4, (x, q) => (x + q * 2) % 6 < 2 ? '#6c5840' : q === y ? '#a08a64' : '#806c4c'); }
        if (f % 4 === 1) { for (const [a, b] of [[7, 32], [12, 30], [17, 33]]) P.line(a, b, a + 7, b + 15, '#120c10', 2); }   // zarpazos de acero
        if (f % 4 === 2) { P.line(18, 40, 29, 33, ACERO_V[1], 2); P.line(28, 32, 31, 30, ACERO_V[0], 1); P.rect(16, 39, 3, 4, '#5c3c28'); }   // flecha clavada
        pasto(5);
      }
      if (ch === 'X') {
        const palo = (x0, y0, x1, y1) => { P.line(x0, y0, x1, y1, TINTA, 6); P.line(x0, y0, x1, y1, t => t > .84 ? '#c8ac88' : rn(t * 30, 4) > .6 ? VIEJA[1] : VIEJA[2], 4); P.line(x0 - 1, y0 - 1, x1 - 1, y1 - 1, t => t > .84 ? '#ecd8b8' : VIEJA[0], 1); };
        palo(27, 61, 5, 26); palo(4, 61, 27, 24); palo(17, 62, 15, 20); P.rect(9, 42, 14, 7, TINTA); P.area(10, 43, 12, 5, (x, y) => (x + y) % 4 < 1 ? '#5c4a34' : '#94805c'); P.rect(14, 20, 3, 3, '#5c1c20'); pasto();
      }
      if (ch === 'A') {
        P.rect(13, 27, 6, 36, TINTA); P.area(14, 27, 4, 35, (x, y) => x < 15 ? VIEJA[0] : x < 17 ? VIEJA[2] : VIEJA[3]); P.rect(9, 24, 14, 8, TINTA); P.area(10, 25, 12, 6, (x, y) => (x & 3) === 0 ? ACERO_V[3] : y < 27 ? ACERO_V[1] : ACERO_V[2]); const s = f & 1;
        for (let y = 2; y < 27; y++) { const t = (y - 2) / 25, a = (1.2 + t * 6.5) * (t > .86 ? .8 : 1), o = Math.sin(y * .5 + s * 2.4) * (1 - t) * 3.2; for (let x = -9; x < 10; x++) { const d = Math.abs(x - o) / a; if (d < 1) P.set(16 + x, y, d < .3 && t > .4 ? '#fff4c0' : d < .55 && t > .25 ? '#ffc850' : d < .8 ? '#f07c28' : '#b83820'); } } P.rect(s ? 20 : 11, 3 + s * 2, 2, 2, '#ffb040'); pasto(6);
      }
      if (ch === 'u') {
        P.bola(16, 56, 14, 7, ['#8c7058', '#6c5444', '#503c34', '#382a28', '#201818'], { tex: .7, rough: .08, cel: 2 }); const v = f % 3;
        if (v === 0) { P.rect(13, 20, 6, 34, TINTA); P.area(14, 21, 4, 32, x => x < 16 ? ACERO_V[1] : ACERO_V[3]); P.rect(14, 46, 4, 8, '#3c2c28'); P.rect(6, 23, 20, 6, TINTA); P.area(7, 24, 18, 4, (x, y) => y < 25 ? '#c09858' : '#7c5c34'); P.rect(13, 10, 6, 13, TINTA); P.area(14, 12, 4, 11, (x, y) => y & 1 ? '#5c3c30' : '#3c2824'); P.bola(16, 9, 4, 4, ['#d8b070', '#a87c48', '#7c5834', '#50381f', '#2c1e14'], { tex: 0, rough: 0 }); P.line(8, 29, 6, 40, '#7c2028', 2); P.line(8, 29, 10, 37, '#a83038', 1); }
        if (v === 1) { P.area(6, 22, 20, 32, (x, y) => { const a = x - 16 + .5, t = y - 32; if (t < 0 && Math.hypot(a, t) > 10) return 0; const b = Math.abs(a) > 8.6 || t < 0 && Math.hypot(a, t) > 8.6; return b ? K[4] : a < -5 || t < -6 ? K[1] : rn(x, y) > .8 ? K[3] : K[2]; }); for (const [x, y, w] of [[11, 31, 10], [11, 35, 7], [12, 39, 8]]) P.rect(x, y, w, 1, K[4]); P.line(20, 23, 17, 29, K[4]); P.line(17, 29, 19, 34, K[4]); }
        if (v === 2) { P.rect(13, 24, 6, 30, TINTA); P.area(14, 25, 4, 28, x => x < 16 ? VIEJA[1] : VIEJA[3]); P.rect(7, 34, 18, 5, TINTA); P.rect(8, 35, 16, 3, VIEJA[2]); P.bola(16, 20, 8, 8, ACERO_V, { tex: .25, rough: 0, cel: 3 }); P.rect(10, 20, 12, 2, '#0c0a10'); P.rect(15, 20, 2, 7, '#0c0a10'); P.line(21, 14, 18, 18, '#120c10', 2); }
        for (const x of [5, 9, 24]) { P.line(x, 61, x, 56, '#3c4830'); P.rect(x - 1, 54, 3, 2, x === 9 ? '#c8c0b8' : '#8c3038'); } pasto(4);
      }
      if (ch === 's') {
        const v = f % 7; if (v === 0) { P.line(16, 60, 21, 41, TINTA, 6); P.line(16, 60, 21, 41, ACERO_V[1], 3); P.line(15, 60, 20, 41, ACERO_V[0], 1); P.line(15, 41, 28, 44, TINTA, 5); P.line(16, 41, 27, 44, '#8c6c40', 2); P.line(22, 40, 24, 32, TINTA, 5); P.line(22, 40, 24, 32, '#4c3028', 2); P.bola(16, 61, 7, 2.4, ['#6c5444', '#54403a', '#403030', '#2c2224', '#181216'], { rough: 0 }); }
        if (v === 1) { P.bola(15, 54, 9, 8, ACERO_V, { tex: .3, rough: 0, cel: 3 }); P.rect(8, 53, 14, 3, '#0c0a10'); P.rect(14, 53, 3, 8, '#0c0a10'); P.line(20, 45, 15, 50, '#120c10', 2); }
        if (v === 2) { P.area(4, 46, 24, 16, (x, y) => { const d = Math.hypot((x - 16) / 11.5, (y - 54) / 7.4); if (d > 1 || Math.abs(x - 16 - (y - 54) * .4) < 1.2) return 0; return d > .88 ? TINTA : d > .74 ? ACERO_V[1] : Math.hypot(x - 16, (y - 54) * 1.5) < 3 ? ACERO_V[0] : (x & 3) === 0 ? VIEJA[4] : '#6c3430'; }); }
        if (v === 3) for (const [a, b, c, d] of [[6, 61, 12, 44], [13, 62, 15, 46], [24, 60, 18, 47]]) { P.line(a, b, c, d, TINTA, 3); P.line(a, b, c, d, VIEJA[0], 1); P.rect(c - 2, d - 3, 2, 5, '#a89c94'); P.rect(c + 1, d - 3, 1, 5, '#6c6068'); }
        if (v === 4) P.area(1, 44, 30, 20, (x, y) => { const d = Math.hypot((x - 16) / 14, (y - 54) / 8) + (vn(x / 4, y / 3) - .5) * .7; return d > 1 ? 0 : rn(x, y) > d + .25 ? (rn(y, x) > .94 ? '#a84828' : '#16101a') : d < .7 ? '#241a20' : 0; });
        if (v === 5) { P.bola(16, 55, 11, 6.5, ACERO_V, { tex: .4, rough: .03, cel: 3 }); P.line(16, 49, 16, 61, ACERO_V[4]); P.line(9, 53, 14, 57, '#0c0a10', 2); P.line(20, 50, 23, 57, '#0c0a10', 2); P.rect(6, 52, 4, 3, '#6c3430'); }
        if (v === 6) { for (const [x, y, w, h] of [[4, 55, 15, 4], [12, 49, 4, 12], [18, 58, 11, 3]]) { P.rect(x - 1, y - 1, w + 2, h + 2, TINTA); P.area(x, y, w, h, (a, b) => rn(a, b) > .7 ? VIEJA[3] : b === y ? VIEJA[1] : VIEJA[2]); } P.bola(23, 52, 4, 3.5, ['#a89878', '#7c6c54', '#584c40', '#3c342f', '#201c1c'], { rough: 0 }); }
      }
    });
  };
  SOLID.add('E').add('X').add('A').add('u');
}

/* ---------- Construcciones perdidas ---------- */
DIBUJO.alto.quemada = 84; DIBUJO.alto.carreta = 50;
DIBUJO.quemada = () => Tiles.fino('quemada', 84, 84, P => {
  const O = TINTA, C = CARBON;
  P.area(2, 104, 162, 62, (x, y) => { const d = Math.hypot((x - 83) / 80, (y - 138) / 30) + (vn(x / 7, y / 6) - .5) * .5; return d > 1 ? 0 : rn(x, y) > d ? C[3] : d < .8 ? C[2] : 0; });
  /* lo que quedó de las paredes: cal ahumada con el borde comido por el fuego */
  P.area(6, 52, 152, 104, (x, y) => { const alto = 60 + vn(x / 9, 3) * 44 + (x > 54 && x < 104 ? 24 : 0) - (x < 26 || x > 140 ? 22 : 0); if (y < alto || x < 8 || x > 155) return 0; if (y < alto + 3 || x < 10 || x > 153) return O; if (x > 66 && x < 92 && y > 112) return '#08060a'; if (y > 144) return laja(x, y, 11, 7, [C[0], C[1], C[2], C[3], C[4]], 3); const h = vn(x / 8, y / 11) + (y - alto) / 190; return y < alto + 12 ? C[3 + (rn(x, y) > .6 ? 1 : 0)] : h < .45 ? C[2] : h < .7 ? '#5c5048' : '#84725f'; });
  for (const [x, y] of [[28, 108], [118, 108]]) { P.rect(x - 1, y - 1, 22, 24, O); P.rect(x + 1, y + 1, 18, 20, '#08060a'); P.line(x, y + 3, x + 19, y + 16, C[1], 4); }
  const viga = (a, b, c, d, g = 7) => { P.line(a, b, c, d, O, g + 2); P.line(a, b, c, d, t => rn(t * 40, g) > .7 ? C[0] : C[2], g); P.line(a, b - 2, c, d - 2, t => rn(t * 60, 9) > .86 ? '#e06828' : C[1], 1); };
  viga(14, 152, 14, 66); viga(150, 152, 150, 74); viga(54, 150, 54, 58); viga(108, 150, 108, 40); viga(12, 70, 62, 52); viga(56, 128, 116, 44, 6); viga(112, 46, 154, 100, 6); viga(30, 162, 98, 146, 6);
  P.rect(122, 30, 22, 56, O); P.area(124, 32, 18, 54, (i, j) => laja(i, j, 8, 6, C, 2));
  for (let i = 0; i < 46; i++) { const x = 12 + rn(i, 3) * 140, y = 140 + rn(i, 7) * 24; P.rect(x, y, 2, rn(i, 1) > .5 ? 2 : 1, i % 3 ? '#a03c20' : '#ff9838'); }
});
DIBUJO.carreta = () => Tiles.fino('carreta', 52, 50, P => {
  const rueda = (x, y, r) => { for (let i = 0; i < 6.3; i += .03) { P.rect(x + Math.cos(i) * r - 2, y + Math.sin(i) * r * .8 - 2, 5, 5, TINTA); } for (let i = 0; i < 6.3; i += .03) P.rect(x + Math.cos(i) * r - 1, y + Math.sin(i) * r * .8 - 1, 2, 2, Math.sin(i) < 0 ? VIEJA[0] : VIEJA[2]); for (let i = 0; i < 4; i++) P.line(x, y, x + Math.cos(i * 1.57 + .5) * r, y + Math.sin(i * 1.57 + .5) * r * .8, i === 1 ? 0 : VIEJA[1], 2); P.bola(x, y, 3, 3, ACERO_V, { rough: 0, tex: 0 }); };
  P.area(12, 34, 74, 44, (x, y) => { const s = (x - 12) * .16; if (y < 42 - s + 6 || y > 78 - s * .5) return 0; const b = y < 50 - s || y > 76 - s * .5 || x < 14 || x > 83; return b ? TINTA : (y + (s | 0)) % 8 === 0 ? VIEJA[4] : rn(x >> 3, y) > .76 ? VIEJA[3] : (y + (s | 0)) % 8 < 3 ? VIEJA[1] : VIEJA[2]; });
  P.line(48, 44, 56, 66, '#0c080c', 6); P.line(30, 50, 34, 62, '#0c080c', 4); rueda(24, 38, 14); rueda(76, 78, 15); P.line(84, 56, 101, 40, TINTA, 6); P.line(84, 56, 101, 40, VIEJA[1], 3);
  for (const [x, y] of [[8, 84], [38, 86]]) { P.rect(x, y - 2, 17, 14, TINTA); tablas(P, x + 1, y - 1, 15, 12, VIEJA, 4); } P.bola(60, 92, 6, 5, ['#b8a888', '#8c7c64', '#64584a', '#443c36', '#241f20'], { rough: .05 });
});
Object.assign(DIBUJO.ent, {
  /* tablero de avisos: papeles con caras de gente que no volvió */
  tablon: () => Tiles.fino('tablon' + EN_GUERRA(), 24, 40, P => {
    const malo = EN_GUERRA();
    for (const x of [5, 38]) { P.rect(x - 1, 30, 7, 49, TINTA); P.area(x, 31, 5, 47, a => a - x < 2 ? VIEJA[0] : a - x < 4 ? VIEJA[2] : VIEJA[3]); } P.rect(1, 26, 46, 38, TINTA); tablas(P, 3, 28, 42, 34, VIEJA, 8); P.rect(0, 20, 48, 8, TINTA); tablas(P, 1, 21, 46, 6, VIEJA, 6);
    [[5, 31, 11, 14], [18, 29, 11, 15], [32, 32, 11, 13], [7, 48, 10, 12], [20, 47, 12, 13], [34, 48, 9, 12]].filter((_, i) => malo || i === 4).forEach(([x, y, w, h], i) => { P.rect(x, y + 1, w + 1, h, '#1c1414'); P.area(x, y, w, h, (a, b) => a + b > x + y + w + h - 4 && i % 2 ? 0 : rn(a, b) > .85 ? '#a8987c' : i === 4 ? '#b8a888' : '#d0c0a0'); P.bola(x + w / 2, y + 5, 2.6, 3, ['#6c5848', '#584638', '#48382e', '#382c26', '#281e1c'], { rough: 0 }); P.rect(x + 2, y + h - 4, w - 4, 1, '#5c4c40'); if (i !== 1) P.rect(x + 2, y + h - 2, w - 6, 1, '#5c4c40'); P.rect(x + (w >> 1), y - 1, 2, 2, '#a03038'); }); if (malo) { P.line(20, 31, 27, 42, '#8c2028', 2); P.line(27, 31, 20, 42, '#8c2028', 2); }
  }),
  tumba: e => Tiles.get('tumba' + (e.v | 0), 24, 40, c => c.drawImage(Tiles.obj('u', 'pradera', e.v | 0), 0, 0, 32, 64, 4, 8, 16, 32))
});
for (const k of ['tumba', 'tablon']) LUCES[k] = [18, '#b8a8a8'];
LUCES.sign = [16, '#b8a898'];

/* ---------- Aire: niebla baja, ceniza, cuervos y ojos entre los árboles ---------- */
const AFUERA = new Set(['pradera', 'bosque', 'puerto', 'volcan', 'canon', 'ruinas', 'cumbre', 'bastion', 'umbria', 'ciudad']);
const NIEBLA = { pradera: '#a8a8b8', bosque: '#88a8a0', puerto: '#a8b4bc', volcan: '#a87868', canon: '#c09878', ruinas: '#d0dcf0', cumbre: '#9ca0cc', bastion: '#a89cb8', umbria: '#8c78b0', ciudad: '#a08478' };
const nube = (b, i) => Tiles.fino('niebla' + b + i, 320, 200, P => { const c = u32(NIEBLA[b]) & 0xffffff, W = 640, H = 400, f = (x, y) => vn(x / 86 + i * 9, y / 44) * .62 + vn(x / 31, y / 19 + i * 5) * .28 + rn(x >> 1, y >> 1) * .1; P.area(0, 0, W, H, (x, y) => { const a = x / W, b_ = y / H, v = (f(x, y) * (1 - a) + f(x - W, y) * a) * (1 - b_) + (f(x, y - H) * (1 - a) + f(x - W, y - H) * a) * b_, q = clamp((v - .46) / .24, 0, 1), k = Math.floor(q * 7 + rn(x, y) * .999) * 8; return k ? (k << 24 | c) >>> 0 : 0; }); });
const cuervo = (f, d) => Tiles.fino('cuervo' + f + d, 12, 10, P => {
  const N = '#14121c', Z = '#2c2a3c', B = '#4c4c64', r = (x, y, w, h, c) => P.rect(d ? 24 - x - w : x, y, w, h, c);
  if (f === 0) { r(7, 7, 9, 7, N); r(4, 11, 7, 4, N); r(14, 4, 5, 5, N); r(19, 6, 3, 2, '#6c6054'); r(8, 8, 6, 2, Z); r(9, 8, 3, 1, B); r(16, 5, 1, 1, '#c83838'); r(10, 14, 1, 4, '#3c3430'); r(13, 14, 1, 4, '#3c3430'); }
  else { const u = f === 1; r(7, 8, 9, 4, N); r(4, 10, 4, 2, N); r(15, 6, 5, 4, N); r(20, 7, 3, 2, '#6c6054'); for (let i = 0; i < 7; i++) { r(8 + (i >> 1), u ? 8 - i : 11 + i, 6 - (i >> 1), 1, i < 2 ? Z : N); } }
});
const Ambiente = {
  /* al entrar a un mapa se posan los cuervos sobre tumbas, restos y estacas */
  entra(W) {
    W.aves = []; W.son = 5000 + Math.random() * 6000; const m = W.map; if (!AFUERA.has(m.biome) || !EN_GUERRA()) return;
    for (let y = 2; y < m.h; y++) for (let x = 1; x < m.w - 1; x++) { const o = m.o[y][x], h = hash2(x * 5, y * 3, 7); if (o === 'u' && h < .55 || o === 'E' && h < .09 || o === 's' && h < .16) W.aves.push({ x: x * 16 + 8, y: y * 16 + (o === 'u' ? -8 : o === 'E' ? -9 : 7), d: h * 100 & 1, t: h * 4000 }); }
  },
  update(W, dt) {
    if (!EN_GUERRA()) return; const m = W.map, p = W.p; if (W.aves) for (const a of W.aves) { if (a.v) { a.v += dt; a.x += a.vx * dt; a.y -= .05 * dt; } else if (Math.abs(a.x - p.x * 16 - 8) + Math.abs(a.y - p.y * 16) < 46) { a.v = 1; a.vx = (a.x > p.x * 16 + 8 ? 1 : -1) * (.05 + (a.t % 5) * .006); a.d = a.vx < 0; if (Clock.t - (this.graz || 0) > 2500) { this.graz = Clock.t; sfx('cuervo'); } } } if (W.aves?.some(a => a.v > 4000)) W.aves = W.aves.filter(a => !(a.v > 4000));
    if (!OPTS.calm && W.cam && (this.hu = (this.hu || 0) + dt) > 190) { this.hu = 0; for (const q of m.props) if (q.kind === 'quemada' && Math.abs(q.x * 16 - W.cam.x - View.W / 2) < View.W) { const x = (q.x + .6 + Math.random() * (q.w - 1)) * 16, y = (q.y + q.h - 2.4) * 16; Parts.add({ x, y, vx: 5, vy: -13, d: 3000, s: 3 + Math.random() * 3 | 0, c: Math.random() > .5 ? '#2c2630' : '#463e48', sw: 1, k: 'q' }); if (Math.random() < .35) Parts.add({ x, y: y + 14, vx: 3, vy: -22, d: 1300, s: 1, c: '#ff9840', sw: 1, k: 'q' }); } }
    if (!AFUERA.has(m.biome) || W.busy) return; if ((W.son -= dt) <= 0) { W.son = 15000 + Math.random() * 17000; sfx(m.safe ? pick(['campana', 'cuervo', 'campana']) : pick(['lejos', 'cuervo', 'viento_l', 'lejos'])); }
  },
  /* debajo de la penumbra */
  aves(W, cx, T) { for (const a of W.aves || []) cx.drawImage(cuervo(a.v ? 1 + (OPTS.calm ? 0 : Math.floor(T / 90) & 1) : 0, a.d ? 1 : 0), par(a.x - 6), par(a.y - 9 + (!a.v && !OPTS.calm && (T + a.t) % 3100 < 160 ? 1 : 0))); },
  /* encima: alguien mira desde los árboles, y se esconde si te acercas */
  ojos(W, cx, T, [x0, x1, y0, y1], hx, hy) {
    const m = W.map; if (!EN_GUERRA() || !['pradera', 'bosque', 'puerto', 'bastion', 'volcan', 'umbria', 'cumbre'].includes(m.biome)) return;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (m.o[y][x] !== 'T' || m.o[y + 1]?.[x] === 'T') continue; const h = hash2(x * 3, y * 7, 11); if (h > .1) continue; const d = Math.hypot(x * 16 - hx, y * 16 - hy); if (d < 78) continue; const k = (T + h * 90000) % 7000; if (!OPTS.calm && (k > 4600 || k % 1900 < 110)) continue; const X = x * 16 + 5, Y = y * 16 - 3; cx.globalAlpha = .3; box(X - 1, Y - 1, 3, 3, '#c01828'); box(X + 4, Y - 1, 3, 3, '#c01828'); cx.globalAlpha = 1; box(X, Y, 1, 1, '#ff5048'); box(X + 5, Y, 1, 1, '#ff5048'); }
  },
  niebla(m, cx, cam, W, H, T) {
    if (!AFUERA.has(m.biome) || !EN_GUERRA()) return; for (const [i, v, a] of [[0, .006, .8], [1, -.0042, .62]]) { const c = nube(m.biome, i), t = OPTS.calm ? 0 : T, x = ((t * v - cam.x * (1 + i * .15)) % 320 - 320) % 320, y = ((t * .0012 - cam.y * (1 + i * .15)) % 200 - 200) % 200; cx.globalAlpha = a; for (let X = x; X < W; X += 320) for (let Y = y; Y < H; Y += 200) cx.drawImage(c, par(X), par(Y)); } cx.globalAlpha = 1;
  }
};
Object.assign(SFX, {
  campana: (A, t) => { for (const [f, v, d] of [[147, .1, 3.4], [293, .045, 2.6], [352, .03, 2], [587, .012, 1.2]]) { A.tone(f, t, d, { tri: 1, v }); A.tone(f * .996, t + 1.9, d, { tri: 1, v: v * .6 }); } },
  cuervo: (A, t) => { for (let i = 0; i < 2; i++) { A.hiss(t + i * .3, .17, { v: .045, f: 1250, type: 'bandpass', slide: 820, q: 6 }); A.tone(430, t + i * .3, .15, { w: 0, v: .012, slide: 300 }); } },
  lejos: (A, t) => { A.tone(196, t, 2.2, { v: .022, slide: 92 }); A.tone(201, t + .1, 2.3, { v: .018, slide: 88 }); A.hiss(t, 1.8, { v: .02, f: 700, type: 'bandpass', slide: 260, q: 5 }); },
  viento_l: (A, t) => A.hiss(t, 3.2, { v: .05, f: 320, type: 'bandpass', slide: 620, q: 3 }),
  rebato: (A, t) => { for (let i = 0; i < 6; i++) { A.tone(392, t + i * .26, .5, { tri: 1, v: .26 }); A.tone(788, t + i * .26, .34, { tri: 1, v: .1 }); } }
});

/* ---------- Música: la de antes vuelve cuando vuelve la paz ---------- */
SONGS.aldea_paz = SONGS.aldea; SONGS.campo_paz = SONGS.campo; SONGS.bosque_paz = SONGS.bosque;
SONGS.aldea = { bpm: 74, ch: 'Dm A# F C Dm Gm A A Dm A# Gm Dm Gm A Dm A', bass: 'largo', arp: 'campana', drums: '', duty: 2, mel: 'a4.6 d5.2 f5.8 f5.4 e5.4 d5.8 c5.6 a4.2 c5.8 g4.12 r.4 a4.6 d5.2 f5.4 a5.4 g5.6 f5.2 d5.8 e5.6 f5.2 e5.4 c#5.4 a4.12 r.4 f5.8 a5.8 a#5.6 a5.2 f5.8 g5.4 f5.4 d5.4 a#4.4 a4.12 r.4 d5.6 d#5.2 d5.4 a#4.4 c#5.6 d5.2 e5.8 f5.4 e5.4 d5.8 c#5.8 a4.8' };
SONGS.campo = { bpm: 98, ch: 'Em Em C D Em Am B B7 Em C Am Em Am B Em B7', bass: 'marcha', arp: 'olas', drums: 'marcial', duty: 1, mel: 'e5.6 f#5.2 g5.8 g5.4 f#5.4 e5.4 b4.4 c5.6 e5.2 g5.8 f#5.6 e5.2 d5.8 e5.6 f#5.2 g5.4 b5.4 c6.6 b5.2 a5.8 b5.6 a5.2 f#5.4 d#5.4 b4.12 r.4 b5.8 g5.8 c6.4 b5.4 g5.4 e5.4 a5.6 b5.2 c6.4 a5.4 g5.6 f#5.2 e5.8 a5.4 g5.4 e5.4 c5.4 d#5.6 e5.2 f#5.8 g5.4 f#5.4 e5.8 d#5.8 b4.8' };
SONGS.bosque = { ...SONGS.bosque, bpm: 80, bass: 'largo', drums: '', arp: 'campana' };

/* ---------- Dos ataques a la aldea: los que se fueron regresan ---------- */
const ASALTO = { asalto1: () => !!G.flags.orbe_viento && !G.flags.orbe_natura, asalto2: () => !!G.flags.orbe_fuego && !G.flags.orbe_tierra };
Object.assign(TR, {
  asalto1: { lado: 'corr', ella: 0, n: 'Hilario, el panadero', look: MUERTA(0, 2, 6), n_: 1, k: .9, party: [['mazo', 'forja', 12], ['hacha', 'sombra', 12]], gold: 420,
    async antes(W) { if (!G.flags.r_asalto1) { sfx('rebato'); await say('La campana de la aldea toca a rebato. Alguien cruzó el portón.'); await say(['¡Adentro! ¡Todos adentro, atranquen las puertas!', '¡Tú no! ¡Tú traes acero: ven acá!'], 'Guardia'); await say('El hombre camina derecho. Trae harina seca en las mangas y los ojos rojos.'); } },
    a: ['Ya... volví. Traje la harina.', 'Abran. ¿Por qué no abren? Mila ya ha de tener hambre.'], r: 'Abran... Se va a echar a perder la masa...', b: 'Dile a mi niña... que no abra...', cae: 'Hilario suelta el mazo y cae dormido. El guardia baja la lanza, despacio. Nadie dice nada. En una ventana, una cortina se mueve.', sueno: 'Hilario duerme. Alguien le puso una cobija y un pan junto a la mano.',
    async luego() { await say(['Once años le compré el pan. Hoy casi le meto la lanza en el pecho.', 'Gracias por dormirlo. Con suerte, algún día despierta. Los que mata un vecino ya no.', 'No le digas a Mila que lo viste así.'], 'Guardia'); addItem('kit2', 2); addItem('chispa', 1); sfx('item'); await say('Recibiste Kit de Forja ×2 y Chispa Vital ×1.'); } },
  asalto2: { lado: 'corr', ella: 1, n: 'Rosa, la centinela', look: MUERTA(4, 1, 5, 1), n_: 2, k: .95, ai: 2, heals: 1, party: [['lanza', 'rayo', 36], ['escudo', 'forja', 36], ['espada', 'sombra', 37]], gold: 1900,
    async antes(W) { if (!G.flags.r_asalto2) { sfx('rebato'); await say('La campana otra vez. Toca tres veces y se calla de golpe.'); await say(['Es ella. Es Rosa.', 'Fuimos juntos a cada guardia, doce inviernos. Sabe por dónde se abre el portón. Yo le enseñé.', 'No puedo. Perdóname. No puedo.'], 'Guardia'); } },
    a: ['Relevo de guardia. Puedes irte a dormir.', 'Todos se pueden ir a dormir. Yo cuido. Yo ya no me canso.'], r: 'Turno de noche... Siempre es turno de noche...', b: 'Relevo... por favor... relevo...', cae: 'Rosa se queda dormida de pie un momento, como en las guardias largas. Luego el guardia la alcanza antes de que toque el suelo.', sueno: 'Rosa duerme con el escudo encima. El guardia no deja que nadie más la cuide.',
    async luego() { await say(['Pesa menos. Antes no podía cargarla.', 'Doce inviernos y nunca se durmió en un turno. Ahora le toca.', `Llévate esto, ${G.name}. Era para cuando se casara su hija.`], 'Guardia'); addItem('mithril', 2); addItem('kit3', 1); sfx('item'); await say('Recibiste Mithril ×2 y Kit Maestro ×1.'); } }
});

/* ---------- Gente nueva ---------- */
Object.assign(TALK, {
  async salome() { return say(G.flags.t_asalto1 ? pick(['Hilario respira parejo. Le mojo los labios con caldo. Es todo lo que sé hacer por él.', 'Duermen todos del mismo lado. Hacia la montaña. Los volteo y se regresan.']) : G.flags.orbe_viento ? 'Vera también, ¿verdad? Que me la traigan cuando se pueda. Aquí siempre cabe otra cobija.' : pick(['A estos dos los vencieron y cayeron dormidos. Son los que tuvieron suerte.', 'No despiertan con agua, ni con gritos, ni con su mamá. Ya probamos todo.', 'Me quedan cuatro cobijas. Si son más de cuatro, van a tener que compartir.']), 'Salomé, la curandera'); },
  async dormido(W, e) { return say([pick(['Es un leñador. Todavía trae aserrín en la barba. No despierta.', 'Mueve los dedos, como si buscara el mango.']), pick(['Una muchacha. Alguien le trenzó el pelo mientras dormía.', 'Aprieta los dientes. Salomé le puso un trapo para que no se lastime.']), 'Tiene la cara quemada por el sol y las botas puestas. Llevaba días caminando así.'][e.quien], ''); },
  async milicia(W, e) { return say([['Yo era carpintero. Hice casi todas las puertas de aquí. Ahora hago las tablas para que no se abran.', 'Estos tres troncos los puse ayer. Los que estaban antes amanecieron abiertos a zarpazos.', 'Si me ves los ojos raros, no me hables. Haz lo que tengas que hacer.'], ['Le tiré a uno anoche. Le di. Siguió caminando. Era mi primo.', 'Cuento las flechas antes de dormir. Quedan veintiséis.', 'No mires mucho rato los árboles. A veces miran también.'], ['Del cementerio no viene nada. Eso es lo que no me gusta.', 'Nos turnamos cada cuatro horas. Dormido nadie sostiene bien el hacha.', 'Mi mujer quiere irse. ¿A dónde? Dime tú a dónde.']][e.quien][Math.random() * 3 | 0], ['Vigía Chema', 'Arquera Lina', 'Vigía Damián'][e.quien]); },
  async viuda() { return say(G.flags.orbe_natura ? 'Ya no le pregunto si me oye. Le cuento del clima. Hoy no llovió, le dije.' : pick(['No lo toques, por favor. Está dormido. Nada más está dormido.', 'Salió por agua. Veinte pasos, le dije, ¿para qué quieres el hacha? Yo se lo dije.', 'Tuve que pegarle yo. Con la olla. Veintidós años casados y le pegué con la olla.']), 'Mujer en el camino'); },
  async hilario() { return say(pick(['Mila hizo el pan mientras dormí. Está durísimo. Me he comido seis.', 'Me acuerdo de la puerta. De nada más. Ella no abrió. Qué niña tan lista.']), 'Hilario, el panadero'); }
});

/* ---------- La aldea sitiada ---------- */
{
  const A = MAPS.aldea, hay = (x, y) => A.ents.some(e => e.k !== 'sign' && e.x === x && Math.abs(e.y - y) < 2) || A.props.some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h), libre = aun('fin');
  const cerca = (x, y) => { if (A.o[y][x] !== ' ' && !'fB'.includes(A.o[y][x]) || 'wp'.includes(A.g[y][x]) || hay(x, y)) return; A.o[y][x] = 'E'; };
  A.prop('quemada', 27, 3, 5, 4);
  for (let x = 2; x < 32; x++) { A.o[2][x] = ' '; cerca(x, 2); cerca(x, 25); } for (let y = 3; y < 25; y++) { cerca(2, y); if (y > 7) cerca(31, y); }
  A.O('A', 15, 3).O('A', 18, 3).O('A', 15, 24).O('A', 18, 24).O('X', 14, 4).O('X', 13, 4);
  A.O(' ', 12, 6, 2, 1).O(' ', 19, 6, 2, 1).O('X', 12, 7, 2, 1).O('X', 19, 7, 2, 1);
  /* avisos, tumbas y quienes cayeron dormidos */
  A.E('sign', 14, 10, { dib: 'tablon', text: () => AVISOS() });
  const T = ['Julia, 34 años. Salió a lavar. La trajo el río.', 'Aquí está el casco de Ramiro. A Ramiro no lo encontramos.', 'Sin nombre. Llegó herido, pidió agua y dio las gracias.', 'Los Cordero. Los cuatro. Abrieron la puerta porque conocían la voz.'];
  [[28, 22], [30, 22], [28, 24], [30, 24]].forEach(([x, y], i) => A.O(' ', x - 1, y, 2, 2).E('sign', x, y, { dib: 'tumba', v: i % 3, text: T[i] }));
  A.E('npc', 11, 16, { look: L(1, 3, 1, 6), dir: 'down', talk: 'salome', when: libre }); for (const [x, y, l, q] of [[9, 15, L(2, 0, 1, 7), 0], [11, 18, L(3, 1, 0, 5), 1]]) A.E('npc', x, y, { look: { ...l, dor: 1 }, duerme: 1, manta: q + 1, talk: 'dormido', quien: q, when: libre }).O(' ', x, y, 2, 1);
  A.E('npc', 20, 9, { look: L(0, 4, 2, 5), dir: 'up', talk: 'milicia', quien: 0, armas: [{ f: 'lanza', t: ['forja'], st: 0 }], when: libre }).E('npc', 13, 9, { look: L(4, 5, 1, 7), dir: 'up', talk: 'milicia', quien: 1, armas: [{ f: 'arco', t: ['forja'], st: 0 }], when: libre }).E('npc', 19, 22, { look: L(3, 0, 4, 5), dir: 'down', talk: 'milicia', quien: 2, armas: [{ f: 'hacha', t: ['forja'], st: 0 }], when: libre });
  A.O(' ', 20, 9).O(' ', 13, 9).O(' ', 19, 22);
  for (const [t, a] of [['guardia', [['lanza', 1], ['escudo', 0]]], ['nina', [['dagas', 0]]], ['viejo', [['espada', 0]]]]) { const e = A.ents.find(q => q.talk === t); e.armas = a.map(([f, st]) => ({ f, t: ['forja'], st })); e.conArma = 1; }
  A.ents.find(e => e.talk === 'nina').y = 20;
  for (const e of A.ents) if (e.k === 'sign' && e.x === 19 && e.y === 3) e.text = () => EN_GUERRA() ? 'PORTÓN DEL NORTE\nNadie sale sin arma. Nadie entra después de la campana.\nDebajo hay rayas hechas a cuchillo, una por cada quien que no volvió. Son treinta y una.' : 'PORTÓN DEL NORTE\nAlguien tapó las rayas con pintura azul y escribió encima: «Pásele».'; else if (e.k === 'sign' && e.x === 9 && e.y === 11) e.text = 'HERRERÍA DE BRASA\nReparación gratis. Nadie pelea con el acero roto.'; else if (e.k === 'sign' && e.x === 22 && e.y === 11) e.text = () => EN_GUERRA() ? 'TIENDA DEL SELLO\nToque tres veces y enseñe las manos.' : 'TIENDA DEL SELLO\nAbierto. Nada más abierto.';
  A.E('trainer', 15, 6, { t: 'asalto1', dir: 'up', zona: [15, 1, 4, 3], queda: 1, when: () => !G.flags.fin && ASALTO.asalto1() || !!G.flags.t_asalto1 && !G.flags.fin }).E('trainer', 18, 7, { t: 'asalto2', dir: 'up', zona: [15, 1, 4, 3], queda: 1, when: () => !G.flags.fin && ASALTO.asalto2() || !!G.flags.t_asalto2 && !G.flags.fin });
  A.O(' ', 15, 6).O(' ', 18, 7).O(' ', 19, 7).E('npc', 12, 15, { look: L(1, 0, 2, 6), dir: 'down', talk: 'hilario', when: F_('fin') });
  /* primera salida: nadie cruza el portón con las manos vacías */
  A.E('escena', 15, 3, { id: 'ronda', zona: [16, 4, 2, 2], si: () => !G.flags.orbe_viento && !!G.flags.brasa, run: async W => {
    const g = W.ents.find(e => e.talk === 'guardia'), N = 'Guardia', a = G.arsenal[0]; if (g) g.dir = 'left'; W.p.dir = 'right'; await say(['Alto. Las manos donde las vea.', 'Mírame. ... Bien. Todavía son de tu color.'], N); if (a) await say([`¿Esa es ${wName(a)}? Que no se te caiga. Ni para dormir.`, 'Mano vacía, mano tomada. Un arma que ya te conoce no deja que otra te agarre. El que sale sin nada vuelve con los ojos rojos. O no vuelve.'], N);
    await say(['Hilario, el panadero, salió hace nueve días por harina. Dijo que la espada le estorbaba para cargar.', 'Su hija sube aquí cada tarde a preguntarme. Ya no sé qué decirle.', 'Cierro con la campana. Si regresas distinto, no te voy a abrir. No es nada personal.'], N); } }); A.O('A', 15, 3);   // comparte casilla con la antorcha: así no tapa el paso
}
const AVISOS = () => { const F = G.flags; if (F.fin) return 'Ya no hay caras en el tablero. Hay uno solo, con letra de niña: «SE BUSCA gato gris. Contesta a Brasa».'; return ['SE BUSCAN. Hay tantos papeles que tapan la madera.', F.t_asalto1 ? '«Hilario, panadero». Alguien tachó el papel con cuidado y escribió: «Dormido. Está con nosotros».' : '«Hilario, panadero. Salió por harina, sin arma. Tiene una hija». El papel es nuevo.', F.t_asalto2 ? '«Rosa, centinela». Tachado. Debajo: «De descanso».' : '«Rosa, centinela del turno de noche. Fue a buscar a los que faltan». No lleva fecha. El guardia no quiso ponerla.', 'Y hasta abajo, en letra grande: «SI TE HABLA ALGUIEN QUE YA SE FUE, NO ABRAS».']; };

/* ---------- Los caminos ---------- */
{
  const P = MAPS.pradera, B = MAPS.bosque, libre = aun('fin');
  P.O('X', 20, 33).O('X', 21, 33).O('X', 24, 33).O('X', 25, 33).O('A', 21, 31).O('A', 24, 31);
  P.prop('quemada', 9, 19, 5, 3).O(' ', 9, 22, 5, 1).E('sign', 7, 21, { dib: 'tumba', v: 2, text: 'El pastor Efraín no está aquí. Está en la cueva, caminando. Pero Inés necesitaba un lugar para hablarle.' }).O(' ', 6, 20, 3, 3);
  P.prop('carreta', 18, 25, 3, 2).O(' ', 17, 24, 5, 4).E('sign', 19, 24, { text: 'Una carreta volcada. Las cuerdas no están rotas: las desataron desde adentro, con prisa.\nHay una muñeca, tres panes y ninguna arma.' });
  P.E('npc', 25, 21, { look: L(2, 3, 1, 7), dir: 'down', talk: 'viuda', when: libre }).E('npc', 24, 22, { look: { ...L(0, 2, 2, 5), dor: 1 }, duerme: 1, manta: 1, talk: 'dormido', quien: 2, when: libre }).O(' ', 24, 20, 3, 4);
  B.E('sign', 34, 22, { dib: 'tumba', v: 0, text: 'Patrulla del Bosque. Salieron siete. Volvieron siete. Seis tenían los ojos rojos; el séptimo cavó esto.' });
  /* lo que dejó la guerra: en todas las zonas abiertas hay restos, y tumbas donde se enterró a alguien de prisa */
  for (const id in MAPS) { const m = MAPS[id]; if (m.indoor || !(AFUERA.has(m.biome) || ['gruta', 'raices', 'mina', 'horno', 'glaciar', 'anegado'].includes(m.biome))) continue; const on = 'gnacpb'; if (id !== 'aldea') m.scatter('s', 2, 3, m.w - 4, m.h - 6, AFUERA.has(m.biome) ? .03 : .016, on); else m.scatter('s', 3, 3, 27, 21, .012, 'g'); if (AFUERA.has(m.biome) && !['aldea', 'umbria', 'ciudad'].includes(id)) m.scatter('u', 3, 4, m.w - 6, m.h - 8, .016, 'gna'); if (id === 'puerto' || id === 'canon') m.scatter('X', 3, 4, m.w - 6, m.h - 8, .006, 'gna'); }
  /* las flores casi se acabaron */
  for (const id of ['aldea', 'pradera', 'bosque', 'costa', 'puerto', 'bastion']) { const m = MAPS[id]; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.o[y][x] === 'f' && hash2(x, y, 5) < .8) m.o[y][x] = ' '; }
}
