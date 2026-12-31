/* ============================================================
   MÓDULO 7 · PERSONAJES: sprite de mapa (16x20) y retrato grande
   aspecto = {skin, style, hair, tunic}
   ============================================================ */
const SKINS = [['#ffe0c0', '#e8b48c'], ['#f8cca0', '#d89868'], ['#d8a070', '#b07848'], ['#a87048', '#804c30'], ['#78482c', '#58301c']];
const HAIRS = [['#6c4428', '#442818'], ['#383440', '#201c28'], ['#e8b840', '#b07c20'], ['#c84830', '#8c2820'], ['#e8e8f0', '#a8a8c0'], ['#4878d0', '#2c4c98'], ['#58a858', '#347040'], ['#d878b0', '#a04c80']];
const TUNICS = [['#e87868', '#c84038', '#8c2430'], ['#78a8f0', '#3c6cc8', '#284888'], ['#80d080', '#409850', '#286038'], ['#c890e8', '#8850b8', '#583480'], ['#f0c860', '#d09028', '#8c5c18'], ['#a8b0c0', '#687488', '#424c60'], ['#f8f4e8', '#d0c4b0', '#94866c'], ['#606070', '#383848', '#202030']];
const HSTYLES = ['Corto', 'Largo', 'Puntas', 'Coleta', 'Casco', 'Capucha', 'Cinta'];
/* Personas del mapa: 10×12 bloques, cada uno de 2×2. h/H cabello, s/S piel, e ojo, t/T/l túnica, g oro, p pantalón, k bota, o contorno */
const CUERPO = {
  down: ['..oooooo..', '.ohhhhhho.', 'ohhhhhhhHo', 'ohhhhhhhHo', 'ohssssssHo', 'oSsesseSso', '.oSssssSo.', '.olttttTo.', 'osoggggoso', '.ottttTTo.', '.oppoppo..', '.okkokko..'],
  up: ['..oooooo..', '.ohhhhhho.', 'ohhhhhhhHo', 'ohhhhhhhHo', 'ohhhhhhHHo', 'oHhhhhhHHo', '.oHHHHHHo.', '.olttttTo.', 'osottttoso', '.otttTTTo.', '.oppoppo..', '.okkokko..'],
  left: ['..oooooo..', '.ohhhhhho.', 'ohhhhhhhHo', 'ohhhhhhHHo', 'ossshhhHHo', 'osesshhHHo', '.osssSHHo.', '..olttTo..', '..ogssgo..', '..ottTTo..', '..oppppo..', '..okkko...']
};
const PASOS = { down: [['.oppoppo..', '.okko.oo..'], ['.oppoppo..', '..oo.okko.']], left: [['.oppooppo.', '.okko.kko.'], ['..oppppo..', '...okkko..']] }; PASOS.up = PASOS.down;
/* Cada peinado cambia unas cuantas casillas: fila → texto (el punto deja lo que había) */
const PEINADO = {
  1: { down: { 4: 'ohh....hHo', 5: 'oh......Ho', 6: 'oh......Ho', 7: 'oho....oHo', 8: 'oHo....oHo' }, up: { 6: 'ohhhhhhHHo', 7: 'ohhhhhhHHo', 8: 'ohhhhhHHHo', 9: '.oHHHHHHo.' }, left: { 6: '.....hhHHo', 7: '....ohhHHo', 8: '.....ohHo.', 9: '......oo..' } },
  2: { down: { 0: 'o.oho.oho.', 1: 'ohohhhohho', 4: 'ohs.h.h.Ho' }, up: { 0: 'o.oho.oho.', 1: 'ohohhhohho', 6: 'oHoHHoHHHo' }, left: { 0: '.oho.oho..', 1: 'ohhhohhhoo', 3: 'ohhhhhhHHH' } },
  3: { down: { 0: '..ohhhho..', 4: 'ohh.....Ho' }, up: { 0: '..ohhhho..', 3: 'ohhhggHhHo', 6: '.oohhHooo.', 7: '...ohHo...', 8: '...ohHo...', 9: '....oo....' }, left: { 2: '........oo', 3: '.......goh', 4: '.......ohH', 5: '........oH', 6: '........oH', 7: '.........o' } },
  4: { down: { 0: '..oogGoo..', 1: '.ommmmMMo.', 2: 'ommmmmmMMo', 3: 'ogggggggGo', 4: 'omooooooMo', 5: 'omsesseSMo', 6: '.oMssssMo.' }, up: { 0: '..oogGoo..', 1: '.ommmmMMo.', 2: 'ommmmmmMMo', 3: 'ommmmmmMMo', 4: 'ommmmmMMMo', 5: 'ogggggggGo', 6: '.oMMMMMMo.' }, left: { 0: '..oogGoo..', 1: '.ommmmMMo.', 2: 'ommmmmmMMo', 3: 'oggggggGMo', 4: 'oooommmMMo', 5: 'osesommMMo', 6: '.osssoMMo.' } },
  5: { down: { 1: '.olttttTo.', 2: 'olttttttTo', 3: 'oltTTTTtTo', 4: 'oto....oTo', 5: 'oto....oTo', 6: 'otT....TTo' }, up: { 1: '.olttttTo.', 2: 'olttttttTo', 3: 'oltttttTTo', 4: 'otttttTTTo', 5: 'otttttTTTo', 6: 'oTttTTTTTo' }, left: { 1: '.olttttTo.', 2: 'olttttttTo', 3: 'oTTttttTTo', 4: '...ottttTo', 5: '....ottTTo', 6: '....otTTTo' } },
  6: { down: { 0: 'o.oho.oho.', 1: 'ohohhhohho', 3: 'ogggwgggGo', 4: 'ohsh.s.hHo' }, up: { 0: 'o.oho.oho.', 1: 'ohohhhohho', 3: 'ogggggggGo', 4: 'ohhhhgGhHo', 5: 'oHhhhgGHHo', 6: '.oHHHHgHo.' }, left: { 0: '.oho.oho..', 1: 'ohhhohhhoo', 3: 'oggggggGgo', 6: '........go' } }
};
const _cs = new Map();
function charSprite(look, dir, frame) {
  const key = [look.skin, look.style, look.hair, look.tunic, dir, frame].join(); let c = _cs.get(key); if (c) return c;
  const v = dir === 'right' ? 'left' : dir, sk = SKINS[look.skin], hr = HAIRS[look.hair], tu = TUNICS[look.tunic], filas = CUERPO[v].slice(), pe = PEINADO[look.style]?.[v] || {};
  const pal = { o: '#241c2c', s: sk[0], S: sk[1], e: '#181020', h: hr[0], H: hr[1], t: tu[1], T: tu[2], l: tu[0], g: '#f0c850', G: '#b88420', p: '#4c5470', k: '#5c3c2c', m: '#c4d0e0', M: '#7c8ca4', w: '#ffffff' };
  if (frame) filas.splice(10, 2, ...PASOS[v][frame - 1]);
  c = mk(20, 26); const x = c.getContext('2d'); filas.forEach((f, j) => { const p = pe[j] || '', bob = frame && j < 10 ? 1 : 0; for (let i = 0; i < 10; i++) { const q = p[i] && p[i] !== '.' ? p[i] : f[i]; if (q !== '.') { x.fillStyle = pal[q]; x.fillRect(i * 2, j * 2 + 2 - bob * 2 + (bob ? 0 : 0), 2, 2); } } });
  if (frame) { const im = x.getImageData(0, 18, 20, 2); x.putImageData(im, 0, 20); }                       // al dar el paso el cuerpo sube un bloque: se rellena la cintura
  if (dir === 'right') { const f = mk(20, 26), q = f.getContext('2d'); q.translate(20, 0); q.scale(-1, 1); q.drawImage(c, 0, 0); c = f; }
  _cs.set(key, c); return c;
}

/* Retrato grande para combate y creación (front/back) */
const _bp = new Map();
function bigPerson(look, view = 'front', size = 64) {
  const key = [look.skin, look.style, look.hair, look.tunic, view, size, look.cape ?? ''].join(); let c = _bp.get(key); if (c) return c;
  const R = new Raster(size, size), sk = SKINS[look.skin], hr = HAIRS[look.hair], tu = TUNICS[look.tunic], back = view === 'back', cp = look.cape != null ? TUNICS[look.cape] : [mix(tu[1], '#fff0c0', .25), mix(tu[2], '#803020', .3), mix(tu[2], '#201020', .45)];
  R.grp(size / 2, size / 2 + 3 * size / 64, 90, size / 64 * .93); const H3 = [mix(hr[0], '#ffffff', .3), hr[0], hr[1]], S3 = [sk[0], sk[0], sk[1]], T3 = tu, met = ['#e8eef8', '#a0aec4', '#64728c'], gold = TRIM[2], ln = '#28202c';
  const shade = (r, a = -.2, b = .45) => (u, d, l, w) => { const e = d / (d < 0 ? l : w); return e < a ? r[0] : e < b ? r[1] : r[2]; };
  // capa
  R.strip(-28, 6, 0, u => 13 + (6 - u) * .22, u => 13 + (6 - u) * .22, (u, d) => (Math.floor((d + 30) / 5) & 1 ? cp[1] : cp[2]));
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
  const st = look.style, cap = (lim, tone, ru = 12, rv = 12.4) => R.each((u, v) => { const x = (u - 18) / ru, y = v / rv; if (x * x + y * y > 1 || u < lim(v)) return; return tone(y, x, u, v); }), ht = r => (y, x, u, v) => { const z = -y * .5 + x * .8; return (Math.floor(v * .8 + 40) % 4 === 0 && z < .55) ? r[2] : z > .45 ? r[0] : r[1]; };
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
  R.tosco(ln); c = R.canvas(); _bp.set(key, c); return c;
}
const shadow = (cx, x, y, rx, ry = rx * .38, a = .28) => { cx.fillStyle = `rgba(16,24,40,${a})`; const n = 2; y = par(y); x = par(x); ry = Math.max(3, ry); for (let j = -Math.ceil(ry / n) * n; j <= ry; j += n) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) * (j / ry))) / 2) * 2; if (w > 0) cx.fillRect(Math.round(x) - w, Math.round(y + j), w * 2, n); } };
