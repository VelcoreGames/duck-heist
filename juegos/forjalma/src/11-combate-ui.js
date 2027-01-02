/* ============================================================
   MÓDULO 11 · ESCENA DE COMBATE: presenta los eventos del motor
   ============================================================ */
const effLabel = (b, w, m) => {
  const d = b.g[1]; if (!m.p) return m.fx.st && immuneTo(d, m.fx.st[0]) ? ['Inmune', '#a8a8a8'] : ['Apoyo', '#a8d8ff'];
  const { eff, tri } = b.eficacia(m, w, d), x = eff * tri;
  return x >= 1.45 ? ['Súper eficaz', '#8cf078'] : x > 1.05 ? ['Ventaja', '#c8f088'] : x < .6 ? ['Muy débil', '#ff8870'] : x < .95 ? ['Poco eficaz', '#ffb070'] : ['Normal', '#f0f0f0'];
};
/* Fondo de combate por zona, en pixel fino */
/* dónde pisa el rival: por encima de los paneles del jugador */
const pisoRival = SH => Math.round(Math.min(SH * .62, SH - 56));
/* Fondos esculpidos (arte/fondos.glsl): se cargan al entrar a la zona. Mientras llega uno, o si falta, se pinta el de siempre.
   El ruedo está en (RX, RY) de la imagen y cae justo donde pisa el rival */
const Fondos = {
  im: {}, RX: 592, RY: 188,
  pide(id) { if (!id || this.im[id] || !PAL[id] && id !== 'portada' && id !== 'menu') return; const i = new Image(), o = this.im[id] = { i, ok: 0 }; i.onload = () => o.ok = 1; i.onerror = () => o.ok = -1; i.src = 'fondo-' + id + '.webp'; },
  /* la imagen con su punto (rx, ry) puesto en (px, py) del lienzo, agrandada lo justo para llenarlo */
  pon(id, w, h, px, py, rx, ry) {
    const o = this.im[id]; if (!o) { this.pide(id); return null; } if (o.ok !== 1) return null; const malo = ['pradera', 'bosque', 'puerto', 'bastion'].includes(id) && EN_GUERRA(), k = [w, h, px, py, malo].join(); if (o.k === k) return o.c;
    const { i } = o, e = Math.max(1, Math.ceil(Math.max(px / rx, (w - px) / (i.width - rx), py / ry, (h - py) / (i.height - ry)) * 4) / 4), c = mk(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(i, 0, 0, i.width, i.height, Math.round(px - rx * e), Math.round(py - ry * e), Math.round(i.width * e), Math.round(i.height * e)); c.hd = 1; o.k = k;
    if (malo) { x.globalCompositeOperation = 'saturation'; x.globalAlpha = .42; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .5; x.fillStyle = '#7c7898'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }   // mismo cielo enfermo que en el mapa
    return o.c = c;
  },
  dame(id, W, SH) { return this.pon(id, W * 2, SH * 2, Math.round(W * 1.48), pisoRival(SH) * 2, this.RX, this.RY); }
};
function battleBg(id, W0, H0) {
  const nuevo = Fondos.dame(id, W0, H0); if (nuevo) return nuevo; if (id === 'interior') id = 'pradera';
  return Tiles.fino(`bbg_${id}_${W0}_${H0}`, W0, H0, P => {
    const W = P.w, H = P.h, hz = Math.round(H * .4), Q = PAL[id] || PAL.pradera, G = Q.g, D = Q.d, K = Q.rock, R = mulberry(id.length * 77 + 5);
    const sky = { pradera: ['#2c3448', '#4c5468', '#80747c', '#d09c6c'], bosque: ['#101c20', '#1c302e', '#3c5448', '#8c9c78'], volcan: ['#180e18', '#40181e', '#8c3424', '#e88038'], ruinas: ['#28344c', '#4c5c78', '#8090a4', '#ccd0d0'], bastion: ['#1c1828', '#40304c', '#7c5060', '#dc9468'], santuario: ['#0c1030', '#141c48', '#1c2c60', '#2c4480'], puerto: ['#182434', '#30485c', '#64808c', '#d0b494'], gruta: ['#0e0c14', '#1a1822', '#2c2832', '#484048'], raices: ['#080c0c', '#101a16', '#1c2c20', '#34442c'], anegado: ['#06121c', '#0c2230', '#143c4c', '#286470'], canon: ['#3c3048', '#7c4c54', '#c47850', '#f0c088'], mina: ['#100c0e', '#1e1614', '#34261e', '#5c4430'], horno: ['#140a10', '#341218', '#6c2418', '#d06828'], glaciar: ['#0c1830', '#183458', '#305c88', '#74a8cc'] }[id] || BIOMA[id]?.sky || ['#2c3448', '#4c5468', '#80747c', '#d09c6c'];
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cie = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 3, a = Math.min(2, Math.floor(t)); return mix(sky[a], sky[a + 1], t - a); });
    P.area(0, 0, W, hz + 4, (x, y) => cie[Math.min(12, Math.floor(y / hz * 12 + B[(x & 3) + (y & 3) * 4] / 16))]);
    const nube = (x, y, k, C) => { for (const [a, b, r] of [[-26, 5, 12], [-12, -3, 16], [8, -7, 19], [26, 2, 14], [2, 6, 18]]) P.bola(x + a * k, y + b * k, r * k, r * k * .62, C, { tex: .12, rough: .05, line: null, cel: 5 }); };
    const loma = (b, a, T, f, s) => { for (let x = -8; x < W + 10; x += 9) { const h = b + Math.sin(x / f + s) * a + Math.sin(x / f * 2.7 + s) * a * .35; P.bola(x, hz - h + 8, 11 + R() * 4, 10 + R() * 5, T, { s: x & 15, line: T[4], tex: .45 }); P.rect(x - 9, hz - h + 12, 20, h, T[3]); } };
    if (id === 'pradera') { const N = ['#c0988c', '#8c7880', '#645c70', '#484860', '#343850']; nube(W * .2, 34, 1, N); nube(W * .56, 22, .7, N); nube(W * .9, 44, 1.1, N); P.area(0, hz - 60, W, 60, (x, y) => { const h = 34 + Math.sin(x / 70) * 14 + vn(x / 14, 3) * 9; return hz - y > h ? 0 : vn(x / 9, y / 6) > .55 ? '#4c5464' : '#424a5c'; }); loma(16, 6, ['#78785c', '#5c644c', '#465040', '#343e38', '#262e30'], 40, 1); loma(4, 3, Q.tree, 26, 3); }
    if (id === 'bosque') for (let l = 0; l < 3; l++) { for (let x = -10; x < W + 20; x += [22, 34, 52][l]) { const w = [6, 11, 18][l], X = x + R() * 14 | 0, C = [['#48604f', '#3a5044'], ['#26382f', '#1c2b27'], ['#392c26', '#231c1c']][l]; P.area(X, 0, w, hz + 2, (i, j) => i === X || i === X + w - 1 ? mix(C[1], '#0c1c1c', .4) : rn(i, j >> 3) > .7 ? mix(C[1], '#0c1c1c', .3) : i < X + w * .5 ? C[0] : C[1]); if (l === 2) P.area(X - 5, hz - 8, w + 10, 10, (i, j) => Math.abs(i - X - w / 2) < w / 2 + (j - hz + 8) * .5 ? C[1] : 0); } for (let x = 0; x < W; x += 19) P.bola(x + R() * 10, R() * 16 - 2 + (2 - l) * 13, 17, 13, l === 2 ? Q.tree : Q.tree.map(v => mix(v, '#4c6858', .5 - l * .22)), { s: x & 7 }); }
    if (id === 'volcan') { const cx = W * .5; P.area(0, 8, W, hz, (x, y) => { const h = y - 14, w = 20 + h * 1.55 + vn(y / 5, 2) * 6, d = x - cx; if (h < 0 || Math.abs(d) > w) return 0; const v = vn(x / 7, y / 9); return Math.abs(d - Math.sin(y / 7) * 5) < 3 + (h > 40 ? -1 : 0) && h < 62 ? (rn(x, y) > .5 ? '#ffd860' : '#f88030') : d < -w * .3 ? (v > .5 ? '#7c4048' : '#64303c') : d < w * .35 ? (v > .55 ? '#64303c' : '#502634') : '#381a2a'; }); nube(cx - 10, 10, 1.1, ['#a87078', '#805060', '#603c50', '#482c40', '#382038']); loma(8, 5, ['#8c5450', '#704044', '#563038', '#40242e', '#301824'], 22, 2); for (let i = 0; i < 60; i++) P.set(R() * W, R() * hz, i & 1 ? '#ffc060' : '#ff8840'); }
    if (id === 'ruinas') { P.area(0, 0, W, hz + 2, (x, y) => { const h = 36 + Math.abs((x * .9 % 104) - 52) * 1.05 + vn(x / 7, 9) * 10, q = hz - y; if (q > h) return 0; const e = h - q; return e < 12 + vn(x / 3, 5) * 12 ? (((x * .9) % 104) < 52 ? '#d4d8dc' : '#98a4b4') : ((x * .9) % 104) < 52 ? (vn(x / 8, y / 6) > .5 ? '#6c7c94' : '#5c6c84') : '#465468'; }); for (const [f, h] of [[.1, 62], [.4, 44], [.86, 70]]) { const x = W * f | 0; P.area(x, hz - h, 18, h, (i, j) => { const q = i - x; return q === 0 || q === 17 ? K[4] : q % 5 === 4 ? K[3] : q < 5 ? K[0] : q < 12 ? K[1] : K[2]; }); P.rect(x - 4, hz - h - 6, 26, 8, K[4]); P.rect(x - 3, hz - h - 5, 24, 3, K[0]); P.rect(x - 3, hz - h - 2, 24, 3, K[2]); } loma(2, 2, Q.tree, 30, 1); }
    if (id === 'bastion') { nube(W * .3, 26, .9, ['#dca080', '#a87470', '#785464', '#543c54', '#382c44']); P.area(0, hz - 58, W, 60, (x, y) => { const j = y - hz + 58; if (j < 12) return x % 30 < 17 ? (j === 0 ? K[0] : j === 11 ? K[2] : laja(x, y, 14, 9, K, 2)) : 0; const o = (j >> 3) & 1, q = (x + o * 9) % 18; return j === 12 ? K[4] : (j & 7) === 7 || q === 17 ? K[4] : (j & 7) === 0 ? K[1] : rn((x + o * 9) / 18 | 0, j >> 3) > .7 ? K[1] : K[2]; }); for (let x = 44; x < W; x += 148) { P.rect(x - 1, hz - 48, 28, 44, TINTA); P.area(x, hz - 47, 26, 42, (i, j) => { const q = i - x; return j > hz - 12 && Math.abs(q - 13) < (j - hz + 12) * 1.6 ? 0 : q < 3 || q > 22 ? '#f0c048' : q < 8 ? '#d0485c' : q > 18 ? '#802038' : '#ac3048'; }); P.bola(x + 13, hz - 28, 7, 7, ['#fff4b0', '#f8d060', '#d89c38', '#9c6424', '#6c3c1c'], { tex: .1, rough: .2, lob: 4 }); } }
    /* mar en calma con mástiles hundidos */
    if (id === 'puerto') { nube(W * .3, 26, 1, ['#b0a8a0', '#8c9098', '#687480', '#4c5868', '#344050']); nube(W * .8, 40, .8, ['#b0a8a0', '#8c9098', '#687480', '#4c5868', '#344050']); P.area(0, hz - 40, W, 44, (x, y) => { const q = y - hz + 40, v = vn(x / 22, y / 2.2); return q === 0 ? '#a8b8b4' : v > .66 ? '#90a8ac' : v > .45 ? '#58788a' : v > .3 ? '#3c5c70' : '#2c485c'; }); for (const [f, h, s] of [[.12, 74, 1], [.34, 48, -1], [.9, 84, -1]]) { const x = Math.round(W * f); for (let i = 0; i < h; i++) P.rect(x + Math.round(i * .18 * s), hz - 12 - i, 4, 1, i % 9 ? '#4c3c38' : '#2c2428'); P.area(x - 22, hz - 12 - h * .7, 46, 3, (a, b) => b === hz - 12 - Math.round(h * .7) ? '#6c5448' : '#3c3030'); P.area(x + (s > 0 ? 8 : -24), hz - 8 - h * .66, 18, h * .4, (a, b) => vn(a / 5, b / 5) > .4 ? (vn(a / 3, b / 9) > .5 ? '#a89c8c' : '#847c74') : 0); } }
    /* mesetas del cañón, una detrás de otra, con sus vetas */
    if (id === 'canon') for (const [l, C] of [[0, ['#c88c70', '#b07460', '#986050']], [1, ['#a85c44', '#8c483a', '#703830']]]) P.area(0, 0, W, hz + 2, (x, y) => { const c = ((x + l * 70) % (150 - l * 30)) / (150 - l * 30), m = Math.abs(c - .45), h = (m < .22 ? 74 - l * 16 : m < .3 ? 74 - l * 16 - (m - .22) * 420 : 18) + vn(x / 6, l + 3) * 5, q = hz - y; return q > h ? 0 : q > h - 2 ? '#f0c090' : vn(x / 30, y / 2.6 + l * 9) > .6 ? C[0] : c < .45 ? C[1] : C[2]; });
    /* bajo tierra: bóveda con puntas de piedra; en las Raíces cuelgan raíces y en lo anegado hay agua con luz */
    if (['gruta', 'raices', 'anegado', 'mina', 'horno', 'glaciar', 'torre', 'cripta'].includes(id)) { P.area(0, 0, W, hz + 4, (x, y) => { const c = 22 + Math.abs(((x * 1.3 + vn(x / 9, 4) * 30) % 76) - 38) * (1.1 + vn(x / 70, 2)) ; if (y < c) return vn(x / 11, y / 8) > .6 ? K[3] : c - y < 3 ? K[2] : K[4]; const q = hz - y, h = 14 + vn(x / 20, 7) * 34; return q < h ? (vn(x / 9, y / 7) > .55 ? mix(K[3], K[2], .5) : K[3]) : 0; }); if (id === 'raices') for (let i = 0; i < 13; i++) { let x = 12 + i * W / 13 + R() * 14, n = 40 + R() * (hz - 40), d = 0; for (let y = 0; y < n; y++) { d += (R() - .5) * .5; d *= .96; x += d * .5; const g = 6 * (1 - y / n) + 1; P.rect(x - g / 2, y, g, 1, '#2c2220'); P.rect(x - g / 2, y, Math.max(1, g * .35), 1, '#6c5440'); } } if (id === 'anegado') for (let i = 0; i < 5; i++) P.bola(30 + i * W / 5, hz - 6 - (i & 1) * 9, 6, 10, ['#ffffff', '#b4f8e8', '#58c8c0', '#2c8c98', '#184c5c'], { tex: .2, rough: .1, cel: 4, s: i }); if (id === 'mina') for (let x = 16; x < W; x += 118) { const M = ['#a07850', '#6c4c34', '#3c2820']; P.rect(x, 30, 9, hz - 26, M[2]); P.rect(x + 1, 30, 5, hz - 26, M[1]); P.rect(x + 1, 30, 1, hz - 26, M[0]); P.rect(x + 74, 30, 9, hz - 26, M[2]); P.rect(x + 75, 30, 5, hz - 26, M[1]); P.rect(x - 8, 26, 100, 9, M[2]); P.rect(x - 7, 27, 98, 5, M[1]); P.rect(x - 7, 27, 98, 1, M[0]); P.bola(x + 41, 44, 4, 5, ['#ffffe0', '#ffe080', '#f0a840', '#a86020', '#603018'], { tex: 0 }); } if (id === 'horno') for (let i = 0; i < 6; i++) { const x = (i + .3) * W / 6 + R() * 12, g = 4 + R() * 6; P.area(x - g, 26 + R() * 20, g * 2, hz, (a, b) => Math.abs(a - x + Math.sin(b / 9 + i) * 2) < g * (.5 + vn(b / 8, i) * .5) ? (Math.abs(a - x) < g * .3 ? '#ffe070' : rn(a, b) > .4 ? '#f88830' : '#d04c20') : 0); } if (id === 'glaciar') for (let i = 0; i < 12; i++) { const x = i * W / 12 + R() * 16, h = 24 + R() * 46; P.area(x - 9, hz - h, 18, h + 2, (a, b) => { const t = (b - hz + h) / h, d = (a - x) / (9 * Math.min(1, t * 2.4)); return Math.abs(d) > 1 ? 0 : Math.abs(d) > .86 ? '#385c8c' : d < -.2 ? '#e8f8ff' : d < .3 ? '#a8d4f0' : '#6c9cc8'; }); } if (id === 'gruta') for (let i = 0; i < 9; i++) P.area(R() * W, hz * .35 + R() * hz * .4, 60, 2, (x, y) => rn(x >> 2, y) > .5 ? '#98b4b0' : 0); }
    /* cumbres bajo la tormenta */
    if (id === 'cumbre') { const N = ['#8880b0', '#605a88', '#444068', '#302c50', '#1e1a38']; P.area(0, 0, W, hz + 2, (x, y) => { const u = (x * .8 + 30) % 126, h = 30 + Math.abs(u - 63) * 1.15 + vn(x / 8, 4) * 12, q = hz - y; return q > h ? 0 : h - q < 4 && u < 63 ? '#8c88bc' : u < 63 ? (vn(x / 7, y / 9) > .55 ? '#4c4874' : '#403c64') : '#2a2748'; }); for (let i = 0; i < 6; i++) nube(W * (i / 5) + R() * 20, 8 + (i & 1) * 12, 1.25, N); for (const f of [.22, .72]) { let x = W * f, y = 24; while (y < hz - 4) { const X = x + (R() - .5) * 22, Y = y + 9 + R() * 9; P.line(x, y, X, Y, '#8c90f0', 4); P.line(x, y, X, Y, '#fffce0', 2); if (R() > .6) P.line(X, Y, X + (R() - .5) * 34, Y + 14, '#c8ccff', 1); x = X; y = Y; } } const tx = W * .5; P.area(tx - 20, 20, 40, hz - 18, (x, y) => { const w = 9 + (y - 20) * .07, d = x - tx; return Math.abs(d) > w ? 0 : Math.abs(d) > w - 1 ? '#14122a' : (y % 26 < 2) ? '#6c6490' : d < -w * .3 ? '#504a74' : '#332f54'; }); P.bola(tx, 20, 8, 8, ['#ffffff', '#fff4a0', '#e8d060', '#9c8450', '#4c4048'], { tex: 0 }); }
    /* tripas de la torre: bobinas de cobre y arcos */
    if (id === 'torre') for (let x = 10; x < W; x += 112) { P.area(x, 24, 22, hz - 20, (i, j) => { const q = i - x, s = j % 6; return q === 0 || q === 21 ? '#181420' : s === 5 ? '#3c2828' : q < 6 ? (s === 0 ? '#f0c090' : '#c08860') : q < 15 ? '#8c5c48' : '#5c3c38'; }); P.bola(x + 11, 24, 15, 9, ['#e8ecf8', '#a8b0c8', '#707890', '#484e68', '#242838'], { tex: .1 }); if (x + 112 < W + 40) { let a = x + 26, b = 26; while (a < x + 106) { const A = a + 8, B2 = 26 + Math.sin(a / 9) * 7 + (R() - .5) * 12; P.line(a, b, A, B2, '#7c98ff', 3); P.line(a, b, A, B2, '#ffffe0', 1); a = A; b = B2; } } }
    /* capilla: arcos con vidrieras y haces que bajan */
    if (id === 'capilla') { const V = ['#f0b848', '#e07848', '#68a8d0', '#f4e090']; for (let x = 6; x < W; x += 86) { P.area(x, 0, 20, hz + 2, (i, j) => { const q = i - x; return q === 0 || q === 19 ? K[4] : q % 6 === 5 ? K[3] : q < 7 ? K[0] : q < 13 ? K[1] : K[2]; }); P.area(x + 26, 14, 54, hz - 26, (i, j) => { const d = (i - x - 53) / 24, t = (j - 14) / 30, o = t < 1 ? d * d + (1 - t) * (1 - t) : d * d; if (o > 1) return o < 1.2 ? K[3] : K[2]; if (o > .86) return K[4]; const q = Math.abs((i - x - 53) % 12) < 1 || (j + Math.abs(i - x - 53)) % 15 < 1; return q ? '#3c2c34' : V[(Math.floor((i - x) / 12) + Math.floor((j + Math.abs(i - x - 53)) / 15)) % 4]; }); } }
    /* la luna sobre las tumbas */
    if (id === 'umbria') { P.bola(W * .74, 30, 17, 17, ['#f4ecff', '#d4c4f0', '#a890d0', '#7460a0', '#40345c'], { tex: .25, line: null }); nube(W * .6, 42, 1, ['#54446c', '#403456', '#302644', '#221a34', '#161024']); P.area(0, 0, W, hz + 2, (x, y) => { const h = 20 + Math.sin(x / 44) * 9 + vn(x / 10, 6) * 6; return hz - y > h ? 0 : vn(x / 9, y / 6) > .55 ? '#2e2544' : '#241c38'; }); for (let i = 0; i < 9; i++) { const x = 8 + i * W / 9 + R() * 12, h = 15 + R() * 14, cruz = i % 3 === 1; P.area(x, hz - h, 13, h, (a, b) => { const q = a - x | 0; if (cruz) return q > 4 && q < 9 || b - hz + h > 4 && b - hz + h < 8 ? (q < 6 ? '#8c809c' : '#544a68') : 0; return b < hz - h + 5 && Math.hypot(q - 6, b - hz + h - 5) > 6 ? 0 : q < 2 ? '#8c809c' : q > 10 ? '#342c48' : '#5c5070'; }); } for (const f of [.08, .5, .95]) { const rama = (x, y, a, l, g) => { if (l < 5) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P.line(x, y, X, Y, '#120c1c', g + 1); rama(X, Y, a - .5, l * .66, Math.max(1, g - 1)); rama(X, Y, a + .4, l * .68, Math.max(1, g - 1)); }; rama(W * f, hz, -1.6, 24, 5); } }
    /* nichos con velas */
    if (id === 'cripta') for (let x = 18; x < W; x += 74) { P.area(x, hz - 62, 40, 50, (i, j) => { const d = (i - x - 20) / 18, t = (j - hz + 62) / 18, o = t < 1 ? d * d + (1 - t) ** 2 : d * d; return o > 1 ? (o < 1.25 ? K[2] : 0) : '#08060e'; }); P.bola(x + 20, hz - 26, 6, 7, ['#e8dcd8', '#b4a8ac', '#807684', '#50485c', '#2c2638'], { tex: .2 }); P.rect(x + 16, hz - 27, 3, 3, '#140e1c'); P.rect(x + 22, hz - 27, 3, 3, '#140e1c'); P.rect(x + 46, hz - 30, 4, 12, '#e8e0d0'); P.bola(x + 48, hz - 34, 3, 5, ['#ffffff', '#e0c0ff', '#a878f0', '#6840b0', '#302060'], { tex: 0 }); }
    /* la ciudad de las chimeneas */
    if (id === 'ciudad') { for (let l = 0; l < 2; l++) for (let x = -6; x < W; x += 30 + R() * 16) { const w = 24 + R() * 18 | 0, h = (l ? 30 : 58) + R() * 26 | 0, C = l ? ['#3c2c34', '#2c2028'] : ['#50363a', '#40292f'], X = x | 0; P.area(X, hz - h, w, h + 2, (i, j) => { const q = i - X, r = j - hz + h; return q === 0 || q === w - 1 || r === 0 ? '#181016' : q % 8 > 3 && q % 8 < 7 && r % 12 > 4 && r % 12 < 10 && rn(q >> 3, (r / 12 | 0) + X) > .45 ? (rn(q, X) > .4 ? '#ffb850' : '#e87830') : q < w / 2 ? C[0] : C[1]; }); if (R() > .4) { const c = X + w * .6 | 0; P.area(c, hz - h - 22, 8, 23, (i, j) => i === c || i === c + 7 ? '#181016' : j < hz - h - 18 ? '#a85038' : C[0]); nube(c + 8, hz - h - 32, .55, ['#9c7470', '#74545a', '#543c48', '#3c2c38', '#281c28']); } } }
    /* la Primera Fragua: diez hojas clavadas alrededor del fuego */
    if (id === 'primera') { P.area(0, 0, W, hz + 2, (x, y) => { const d = Math.hypot((x - W / 2) / 1.5, y - hz) / (hz * .9), v = vn(x / 12, y / 12) * .3; return d + v < .36 ? '#ffe08c' : d + v < .52 ? '#f09038' : d + v < .7 ? '#9c3c24' : d + v < .92 ? '#4c1c20' : 0; }); for (let i = 0; i < 10; i++) { const x = W * (.05 + i * .1), h = 52 + Math.abs(i - 4.5) * 7, c = TYPES[TYPE_IDS[i]].r; P.area(x - 9, hz - h, 20, h + 2, (a, b) => { const q = a - x, r = b - hz + h; if (r < 9) return Math.abs(q) < 2 ? '#6c5038' : 0; if (r < 13) return Math.abs(q) < 8 ? '#a87c40' : 0; const w = 4 - Math.max(0, r - h + 10) * .2; return Math.abs(q) > w ? 0 : Math.abs(q) > w - 1 ? '#0c0810' : q < 0 ? c[1] : c[3]; }); } }
    if (id === 'santuario') for (let x = 20; x < W; x += 104) { P.area(x, 0, 26, hz + 2, (i, j) => { const q = i - x; return q === 0 || q === 25 ? K[4] : q % 6 === 5 ? K[3] : q < 7 ? K[1] : q < 16 ? K[2] : K[3]; }); P.rect(x - 4, hz - 9, 34, 11, K[4]); P.rect(x - 3, hz - 8, 32, 3, K[0]); P.bola(x + 58, hz * .55, 9, 14, ['#ffffff', '#b4f8ff', '#68d8f0', '#3c98c8', '#28487c'], { tex: .3, rough: .2, lob: 3 }); }
    /* suelo con perspectiva: manchas cada vez más anchas hacia el frente */
    const n1 = id === 'santuario' ? 1 : 0; P.area(0, hz, W, H - hz, (x, y) => { const t = (y - hz) / (H - hz), k = .3 + t, X = (x - W / 2) / k + 900, v = vn(X / 60, (y - hz) / (12 * k) + 8) * .65 + vn(X / 12, y / (4 * k)) * .25 + rn(x, y) * .1; return y < hz + 2 ? G[4] : v > .68 ? G[1 - n1] : v > .4 ? G[2 - n1] : v > .3 ? G[3 - n1] : id === 'santuario' ? G[3] : v < .24 ? D[2] : G[3]; });
    const mata = (x, y, k) => { if (['santuario', 'torre', 'capilla', 'cripta', 'primera'].includes(id)) return P.rect(x, y, 5 * k, 1, G[3]); if (id === 'ruinas') { P.line(x, y, x + 5 * k, y, G[3]); return; } for (let i = 0; i < 5; i++) { const h = (3 + R() * 4) * k; for (let j = 0; j < h; j++) P.set(x + i * 2 * k * .8 + (i - 2) * j * .16, y - j, j > h * .75 ? G[0] : j > h * .35 ? G[1] : G[3]); } P.rect(x, y + 1, 8 * k, 1, G[4]); };
    for (let i = 0; i < 90; i++) { const t = R(), y = hz + 8 + t * (H - hz - 10); mata(R() * W, y, .6 + t); }
    const plat = (x, y, r) => { const ry = r * .27; P.area(x - r - 4, y - ry - 4, r * 2 + 8, ry * 2 + 16, (i, j) => { const a = (i - x) / r, b = (j - y) / ry, e = vn(i / 6, j / 4) * .09, d = Math.hypot(a, b) + e, d2 = Math.hypot(a, (j - 9 - y) / ry) + e; if (d < 1) { const v = vn(i / 16, j / 6) * .7 + rn(i, j) * .3; return d > .95 ? G[1] : d > .9 && id !== 'ruinas' ? G[2] : id === 'ruinas' || id === 'santuario' ? (v > .6 ? K[0] : v > .3 ? K[1] : K[2]) : id === 'bastion' ? laja(i, j, 22, 9, D, 2) : v > .66 ? D[0] : v > .34 ? D[1] : D[2]; } return d2 < 1 ? vn(i / 7, j / 3) > .55 ? D[3] : D[4] : d2 < 1.05 ? G[4] : 0; }); if (id !== 'santuario') for (let i = 0; i < 22; i++) { const a = R() * 6.28; mata(x + Math.cos(a) * r * .97 - 4, y + Math.sin(a) * ry * .97 + 2, .8); } };
    plat(W * .74, pisoRival(H / 2) * 2 - 4, W * .22); plat(W * .27, H * .985, W * .27);
    const N = NOCHE[id] || NOCHE.pradera, luz = rgb({ pradera: '#e0a878', bosque: '#a8b890', volcan: '#e87038', ruinas: '#b8c8d8', bastion: '#e09870', santuario: '#6c88d8', canon: '#f0a868', mina: '#d09858', horno: '#f07030', glaciar: '#a0d0f0' }[id] || BIOMA[id]?.luz || '#d8a878'), f = (h, k) => rgb(h)[k] / 255; for (let y = 0; y < H; y++) { const m = mix(mix(N[1], '#404070', .12), mix(N[0], '#ffffff', .3), clamp(y / H * 2 - .35 + (y & 1) * .02, 0, 1)), a = f(m, 0), b = f(m, 1), d = f(m, 2); const bru = Math.exp(-(((y - hz) / (H * .07)) ** 2)) * .34, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let x = 0; x < W; x++) {
      /* menos color, bruma al ras del horizonte, haces de luz desde atrás del rival y orillas en sombra; en escalones con trama */
      const i = y * W + x, c = P.d[i], r0 = (c & 255) * a, g0 = (c >> 8 & 255) * b, b0 = (c >> 16 & 255) * d, g = r0 * .3 + g0 * .59 + b0 * .11, tr = B4[(x & 3) + (y & 3) * 4] / 16, dx = (x - W * .74) / W, dy = (y - hz * .7) / H, ds = Math.hypot(dx * 1.1, dy * 1.5), an = Math.atan2(dy + .5, dx), haz = Math.max(0, Math.sin(an * 23) + Math.sin(an * 11 + 2)) * .5 * clamp(1 - ds * 1.5, 0, 1), vi = Math.floor(clamp(1.16 - Math.hypot((x - W * .54) / W * 1.25, (y - H * .5) / H * 1.1) ** 2 * 1.9, .3, 1) * 14 + tr) / 14, lz = Math.floor((bru * (.5 + vn(x / 40, y / 9) * .9) + haz * .2 + Math.max(0, .3 - ds) * .7) * 16 + tr) / 16, f1 = (v, k) => clamp((g + (v - g) * .8) * vi * (1 - lz * .5) + luz[k] * lz * .8, 0, 255); P.d[i] = (0xff000000 | f1(b0, 2) << 16 | f1(g0, 1) << 8 | f1(r0, 0)) >>> 0; } }
  });
}

/* Sistema de partículas elementales */
const Parts = {
  l: [], add(o) { if (this.l.length < 420) this.l.push({ vx: 0, vy: 0, g: 0, t: 0, d: 400, s: 2, ...o }); },
  burst(t, x, y, n = 16, k = 1) {
    const R = TYPES[t].r, r = () => Math.random(); for (let i = 0; i < n; i++) {
      const a = r() * 6.28, v = (20 + r() * 60) * k, o = { x: x + (r() - .5) * 12, y: y + (r() - .5) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 260 + r() * 340, r: R, s: 1 + (r() * 3 | 0), k: 'q' };
      if (t === 'fuego') { o.vy = -30 - r() * 70; o.vx *= .5; o.s++; } if (t === 'agua') { o.g = 190; o.vy -= 50; } if (t === 'natura') { o.k = 'leaf'; o.vx *= .8; o.sw = 1; o.d += 200; } if (t === 'rayo') { o.k = 'zap'; o.d = 140 + r() * 160; } if (t === 'hielo') { o.k = r() > .5 ? 'star' : 'q'; o.g = 60; }
      if (t === 'tierra') { o.g = 260; o.vy = -60 - r() * 70; o.s = 2 + (r() * 3 | 0); } if (t === 'viento') { o.k = 'dash'; o.vx = (r() > .5 ? 1 : -1) * (60 + r() * 90); o.vy *= .4; } if (t === 'luz') { o.k = 'star'; o.vy -= 20; } if (t === 'sombra') { o.x = x + Math.cos(a) * 26; o.y = y + Math.sin(a) * 26; o.vx = -Math.cos(a) * 60; o.vy = -Math.sin(a) * 60; o.s = 3; } if (t === 'forja') { o.k = 'dash'; o.g = 120; }
      this.add(o);
    }
  },
  aura(t, x, y, r) { const R = TYPES[t].r, q = Math.random; const o = { x: x + (q() - .5) * r * 1.5, y: y + (q() - .5) * r * 1.4, r: R, d: 500 + q() * 500, s: 1, k: 'q' }; if (t === 'fuego' || t === 'luz' || t === 'forja') o.vy = -14 - q() * 14; if (t === 'agua' || t === 'tierra') o.vy = 14; if (t === 'natura') { o.k = 'leaf'; o.vy = 9; o.sw = 1; } if (t === 'hielo') { o.k = q() > .6 ? 'star' : 'q'; o.vy = 8; } if (t === 'viento') { o.k = 'dash'; o.vx = 30; } if (t === 'rayo') { o.k = 'zap'; o.d = 120; } if (t === 'luz') o.k = 'star'; if (t === 'sombra') { o.vy = -10; o.s = 2; } this.add(o); },
  update(dt) { const s = dt / 1000; for (const p of this.l) { p.t += dt; p.vy += p.g * s; p.x += p.vx * s + (p.sw ? Math.sin(p.t / 90) * .4 : 0); p.y += p.vy * s; } this.l = this.l.filter(p => p.t < p.d); },
  draw(cx) {
    for (const p of this.l) {
      const k = p.t / p.d, c = p.c || p.r[Math.min(4, Math.floor(k * 4.4))], x = Math.round(p.x), y = Math.round(p.y), s = Math.max(1, Math.round(p.s * (1 - k * .6))); cx.fillStyle = c;
      if (p.k === 'star') { const n = k < .5 ? 2 : 1; cx.fillRect(x - n, y, n * 2 + 1, 1); cx.fillRect(x, y - n, 1, n * 2 + 1); } else if (p.k === 'leaf') { cx.fillRect(x, y, 3, 1); cx.fillRect(x + 1, y + 1, 2, 1); } else if (p.k === 'dash') cx.fillRect(x, y, 3 + s * 2, 1); else if (p.k === 'zap') { cx.fillRect(x, y, 2, 1); cx.fillRect(x + 1, y + 1, 1, 2); cx.fillRect(x + 1, y + 3, 2, 1); } else cx.fillRect(x, y, s, s);
    }
  }
};

/* luz de fondo con trama fina, para que no se vea el borde */
const resplandor = (col, r) => Tiles.get('resp' + col + r, r * 4, r * 4, c => { const im = c.createImageData(r * 4, r * 4), [a, b, d] = rgb(col), n = r * 2; for (let y = 0; y < n * 2; y++) for (let x = 0; x < n * 2; x++) { const q = Math.max(0, 1 - Math.hypot(x - n, y - n) / n) ** 1.7 * 150 + (rn(x, y) - .5) * 10, i = (y * n * 2 + x) * 4; im.data.set([a, b, d, q < 5 ? 0 : q], i); } c.putImageData(im, 0, 0); c.canvas.hd = 1; });

/* Cuadros de los cortes, a pixel fino: media luna (filo blanco, cuerpo del elemento y estela rota) y aro de giro. Se dibujan una vez y se guardan */
const _luna = new Map(), lunaFx = (R, r, q, aro) => { r = Math.max(12, Math.round(r / 6) * 6); const id = R[1] + R[2] + r + '/' + q + (aro ? 'a' : ''); let v = _luna.get(id); if (!v) { if (_luna.size > 59) _luna.delete(_luna.keys().next().value); v = pintaLuna(R, r, q, aro); _luna.set(id, v); } return v; };
const pintaLuna = (R, r, q, aro) => {
  const lz = mk(r * 4 + 8, r * 4 + 8), c = lz.getContext('2d');
  const n = r * 2 + 4, N = n * 2, im = c.createImageData(N, N), P = R.map(rgb), D = im.data, t = q / 9, sq = aro ? .34 : 1, A0 = aro ? -3.05 : -1.85, A1 = aro ? 2.6 : .55, cab = Math.min(1, t * 2.4), cola = clamp((t - .28) * 1.45, 0, 1), W = r * (aro ? .5 : .62);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x - n + .5, Y = (y - n + .5) / sq, d = Math.hypot(X, Y) / 2; if (d > r || d < r - W) continue; const a = (Math.atan2(Y, X) - A0) / (A1 - A0); if (a < cola || a > cab) continue;
    const g = Math.sin(clamp((a - cola) / (cab - cola || 1), 0, 1) ** 1.5 * 3.14) ** .75 * W * (1 - t * .45), u = (r - d) / g; if (u > 1) continue;
    /* hilos: la estela se deshace hacia adentro y hacia la cola */
    const h = rn((r - d) * 1.7 | 0, r + q), z = (1 - (a - cola) / (cab - cola || 1)) * .55 + u * .6 + t * .4; if (h < z - .42) continue; const k = u < .13 ? null : P[u < .3 ? 0 : u < .55 ? 1 : u < .8 ? 2 : 3], i = (y * N + x) * 4; D[i] = k ? k[0] : 255; D[i + 1] = k ? k[1] : 255; D[i + 2] = k ? k[2] : 255; D[i + 3] = u > .72 && (x + y & 1) ? 0 : 255;
  } c.putImageData(im, 0, 0); lz.hd = 1; return lz;
};

/* Choque: estrella de picos que revienta y se ahueca; se guarda por color, tamaño y cuadro */
const _choq = new Map(), choqueFx = (R, r, q) => { r = Math.max(12, Math.round(r / 6) * 6); const id = R[1] + R[2] + r + '/' + q; let v = _choq.get(id); if (!v) { if (_choq.size > 47) _choq.delete(_choq.keys().next().value); _choq.set(id, v = pintaChoque(R, r, q)); } return v; };
const pintaChoque = (R, r, q) => {
  const N = r * 4, c = mk(N, N), x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data, P = R.map(rgb), t = q / 7, ab = 1 - (1 - Math.min(1, t * 1.5 + .22)) ** 2, hueco = clamp((t - .22) * 1.3, 0, .98), n = 11;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = i - N / 2 + .5, Y = (j - N / 2 + .5) * 1.12, d = Math.hypot(X, Y) / 2; if (d > r) continue; const a = (Math.atan2(Y, X) / 6.2832 + 1) * n, z = Math.floor(a), f = Math.abs(a - z - .5) * 2, p = (.55 + rn(z % n, r) * .45) * (z & 1 ? .8 : 1), s = r * ab * (.3 + (p - .3) * (1 - f) ** 1.9); if (d > s) continue; const u = d / s; if (u < hueco && f < 1.1) continue;
    const g = (u - hueco) / (1 - hueco), k = t < .16 || g < .4 - t * .3 ? null : P[g < .6 ? 0 : g < .82 ? 1 : 2], o = (j * N + i) * 4; if (t > .6 && i + j & 1) continue; D[o] = k ? k[0] : 255; D[o + 1] = k ? k[1] : 255; D[o + 2] = k ? k[2] : 255; D[o + 3] = 255;
  } x.putImageData(im, 0, 0); c.hd = 1; return c;
};
/* qué tan rápido corre el combate: opción Combate rápido */
const velo = () => [1, 1.7, 2.8][+G.opts.fast || 0];
/* Aro de los golpes a tiempo: se cierra en `d` ms; a cuánto del cierre cuenta como perfecto y como bien */
const ARO = { d: 900, r: 15, perfecto: [0, 75, 130], bien: [0, 170, 260] };
/* parte de la vida del rival que quitaría un ataque */
const estima = (b, m, w, h) => { if (!m.p) return ''; const g = b.g[0], d = b.g[1], f = m.fx, n = f.hits ? (f.hits[0] + f.hits[1]) / 2 : 1; return `-${Math.min(99, Math.max(1, Math.round(b.damage(g, d, m, w, h, { r: .94 }).x * n / d.mx * 100)))}%`; };
class BattleScene {
  constructor(o) {
    this.o = o; Parts.l = []; const tr = o.tr; this.nueva = !tr && o.foe.some(w => !G.dex[w.f + '_' + w.t[0]]);
    this.b = new Battle({ wild: !tr, mine: G.arsenal, manos: G.manos, vida: G.vida, foe: o.foe, foeManos: o.n, foeK: tr ? tr.k ?? .82 : .56, name: G.name, foeName: tr?.n, ai: tr ? tr.ai ?? 1 : 0, heals: tr?.heals || 0, bag: G.bag, dif: G.dif, foeF: tr?.f, evol: tr?.evol, suelta: tr?.suelta, jefe: tr?.jefe });
    this.slots = [[null, null], [null, null]]; this.disp = new Map(); this.F = this.b.g.map(g => ({ hp: g.hp, mx: g.mx, sta: null, imp: 0, brilla: 0 })); this.msg = ''; this.typed = 0; this.mode = 'msg'; this.shake = 0; this.cam = { z: 1, x: 0, y: 0, a: 1, ax: 0, ay: 0 }; this.rayas = 0; this.fx = []; this.pops = []; this.slide = 1; this.pt = this.pt2 = 0; this.telon = 0; this.modo = [null, null]; this.cur = 0; this.lm = new Map();
    /* quien pelea: el Portador, de espaldas y cerca; enfrente, otro Portador o un Errante (armadura vacía que las armas mueven) */
    this.gran = tr?.gran; this.L = [new Luchador(G.look, 0, true), new Luchador(tr ? tr.look : { skin: 0, style: 7, hair: 1, tunic: 7, err: o.foe[0].t[0], ...errante(o.foe) }, 1)]; this.L.forEach((l, s) => l.prepara(this.donde(s).u)); if (tr?.halo) this.L[1].halo = tr.halo; this.L[0].halo = miEstela();
    for (const w of [...G.arsenal, ...o.foe]) this.disp.set(w, { lv: w.lv, xp: xpRatio(w), ox: 0, oy: 0, vis: 1, sc: 1, fl: 0, blink: Math.random() * 4000 });
  }
  d(w) { return this.disp.get(w); }
  /* en la computadora, el número elige directo la orden o el ataque */
  num(n) { if (this.mode !== 'cmd' && this.mode !== 'moves' || !this.list?.items[n - 1]) return false; this.list.choose(n - 1); return true; }
  w(ms) { return wait(ms / velo()); }
  tw(ms, f) { return tween(ms / velo(), f); }
  get SH() { return View.portrait ? Math.round(View.H * .58) : View.H - (View.touch ? 60 : 54); }
  /* pies y escala de cada peleador (u = píxeles por unidad; 100 unidades = estatura) */
  donde(s) { const W = View.W, H = this.SH, y = pisoRival(H), u = clamp((y - 3) / 108, .5, Math.min(.98, W * .27 / 74)) * (this.o.tr && !this.o.tr.boss ? .97 : 1) * (s && (this.gran || this.L?.[1]?.l.alto) || 1); return s ? { x: Math.round(W * (View.portrait ? .7 : .66)), y, u } : this.yo(W, H, Math.min(1.5, u * 1.6, Math.max(.82, (H - 20) / 112))); }
  /* de espaldas y en primer plano: la cabeza queda justo bajo la placa del rival, aunque los pies salgan del cuadro */
  yo(W, H, u) { return { x: Math.round(W * (View.portrait ? .27 : .29)), y: Math.round(Math.max(H + 8, 58 + 106 * u)), u }; }
  /* centro del arma en la mano k */
  punto(s, k) { const p = this.donde(s), w = this.slots[s][k], g = this.L[s].guardia(k, w), a = g[2] * Math.PI / 180, l = !w || w.f === 'escudo' || w.f === 'guanteletes' || w.f === 'arco' ? 4 : 20, m = s ? -1 : 1; return { x: p.x + m * (g[0] + Math.cos(a) * l) * p.u, y: p.y + (g[1] - Math.sin(a) * l) * p.u, size: 52 * p.u }; }
  /* pecho del peleador: ahí caen los golpes y las marcas */
  center(g) { const p = this.donde(g.s); return { x: p.x, y: p.y - 60 * p.u, size: 60 * p.u }; }

  /* acerca la mirada a un punto; sin argumentos, regresa */
  mira(z = 1, x = View.W / 2, y = this.SH / 2) { const C = this.cam; if (C.z < 1.01) { C.x = x; C.y = y; } C.a = z; C.ax = x; C.ay = y; }

  /* ---------- flujo principal ---------- */
  async main() {
    const { o, b } = this, tr = o.tr; music(tr ? tr.musica || (tr.boss ? 'maestro' : 'batalla') : 'batalla'); fadeIn(200);
    const F = this.L[1], p = this.donde(1), saca = async s => { for (const h of [0, 1]) if (b.g[s].d[h]) await this.deploy(b.g[s].d[h], s, h); };
    if (tr) {
      await this.tw(620, t => this.slide = (1 - t) ** 2); sfx('alert'); this.telon = .001; await this.tw(260, t => this.telon = Math.max(.001, t)); await this.w(tr.boss ? 1100 : 640); await this.tw(200, t => this.telon = 1 - t); this.telon = 0;
      await this.say(`¡${tr.n} te desafía!`);
    } else {
      F.vis = 0; await this.tw(420, t => this.slide = (1 - t) ** 2); sfx('encounter'); const t0 = o.foe[0].t[0]; for (let i = 0; i < 3; i++) Parts.burst(t0, p.x + (i - 1) * 18, p.y - 4, 12, 1); await this.tw(520, t => { F.vis = t; F.oy = (1 - t) ** 2 * 26; }); F.oy = 0;
      await this.say(o.dark ? '¡Un Errante mayor se levanta entre la hierba oscura!' : '¡Un Errante se levanta! Las armas salvajes mueven su armadura.', 300);
    }
    await saca(1); for (const w of o.foe) seeDex(w, 1); await this.say(`¡Empuñas ${b.g[0].d.filter(Boolean).map(wName).join(' y ')}!`, 200); await saca(0); if (tr?.guia) b.g[0].imp = this.F[0].imp = 1;
    while (!b.over) { if (tr?.guia) await this.guia(); const a = b.g[0].sueno ? { type: 'duerme' } : await this.ask(); this.mode = 'msg'; this.msg = ''; await this.turno(a); }
    return this.finish();
  }
  /* la primera pelea enseña una cosa a la vez, justo cuando sirve */
  async guia() {
    const b = this.b, g = b.g[0], t = this.pasoG = (this.pasoG || 0) + 1; this.mode = 'msg';
    if (g.imp >= IMPETU && !this.dijoDuo) { this.dijoDuo = 1; sfx('alert'); return this.say(`¡Ímpetu lleno! Suelta ${b.modo(0).duo.n}: es tu golpe más fuerte.`, 1500); }
    if (t === 1) return this.say('Es tu turno. Escoge Atacar y luego una técnica.', 1300); if (t === 2) return this.say('Cada golpe junta Ímpetu. Con tres rombos tienes un golpe final.', 1500);
  }
  /* un turno: antes de cada golpe se detiene y el aro corre junto con su mensaje, así no alarga la pelea */
  async turno(a) {
    const b = this.b, auto = BattleScene.auto && b.wild; if (a.type === 'duo') G.count.duo++;
    for (const { g } of b.pasos(a)) {
      const ev = b.flush(); if (auto || !OPTS.tino) { await this.play(ev); b.tino = auto ? 0 : 1; continue; }
      await this.play(ev.slice(0, -1));
      if (!G.flags.sabe_tino) { G.flags.sabe_tino = 1; await this.say(`¡A tiempo! Cuando el aro se cierre, ${View.touch ? 'toca la pantalla' : `presiona ${teclaOk()}`}: pegas más fuerte.`, 2600); await this.say('También sirve para cubrirte cuando te atacan. Si fallas, no pasa nada.', 2200); }
      const [t] = await Promise.all([this.aro(g.s), this.play(ev.slice(-1))]); b.tino = t;
    }
    await this.play(b.flush());
  }
  aro(s) { return new Promise(res => this.ar = { s, t: 0, d: ARO.d / [1, 1.2, 1.45][+G.opts.fast || 0], res }); }
  cierraAro(t) { const A = this.ar; if (!A) return; this.ar = null; if (this.msgP) { this.typed = this.msg.length; this.msgP.t = 1e9; } A.res(t); }
  /* acertó, casi o todavía no; quien presiona muy pronto solo quería avanzar el texto */
  golpeaAro() {
    const A = this.ar, e = Math.abs(A.t - A.d), q = OPTS.tino, t = e <= ARO.perfecto[q] ? 2 : e <= ARO.bien[q] ? 1 : 0, c = this.center(this.b.g[1 - A.s]);
    if (t) { G.count.perf += t > 1; sfx(t > 1 ? 'crit' : 'block'); if (t > 1) buzz(30, .5); this.pop(this.b.g[1 - A.s], t > 1 ? '¡Perfecto!' : 'Bien', t > 1 ? '#ffe060' : '#c8f0ff', 20); this.fx.push({ k: 'impact', x: c.x, y: Math.min(c.y, this.SH - 24), r: t > 1 ? 34 : 20, t: 0, d: 260, R: TYPES[A.s ? 'hielo' : 'luz'].r, dir: 1 }); } else if (e < 420) this.pop(this.b.g[1 - A.s], 'Casi', '#b0a8b8', 20);
    this.cierraAro(t);
  }
  drawAro() {
    const A = this.ar; if (!A) return; const c = this.center(this.b.g[1 - A.s]), y = Math.min(c.y, this.SH - 24), k = A.t / A.d, r = ARO.r + Math.max(0, 1 - k) * 44, ya = Math.abs(A.t - A.d) <= ARO.bien[OPTS.tino], col = A.s ? '#70c8ff' : '#ffc840';
    const aro = (r, c1, g) => { const n = Math.max(16, Math.round(r * 2.4)); for (let i = 0; i < n; i++) { const v = i / n * 6.2832; box(Math.round(c.x + Math.cos(v) * r - g / 2), Math.round(y + Math.sin(v) * r - g / 2), g, g, c1); } };
    aro(ARO.r + 1, '#141018', 4); aro(ARO.r, ya ? '#ffffff' : '#d8d0c0', 2); if (k < 1.02) { aro(r + 1, '#141018', 3); aro(r, ya ? '#ffffff' : col, 2); }
    const s = View.touch ? 'Toca' : teclaOk(); if (A.t > A.d * .45) { const w = textW(s) + 8; box(Math.round(c.x - w / 2), y - 8, w, 15, '#141018'); textC(s, c.x, y - 6, ya ? '#ffe060' : '#d8d0c0', '#141018'); }
  }
  /* pelea sola contra Errantes: se detiene si hay peligro o algo que valga la pena ver */
  solo() {
    const b = this.b, g = b.g[0], para = this.nueva ? 'Esta arma no la conocías' : g.hp < g.mx * .35 ? 'Te queda poca vida' : b.noPP(g) ? 'Ya no te quedan usos' : this.o.dark ? 'Un Errante mayor' : '';
    if (para) { BattleScene.auto = false; sfx('alert'); Toast.add(`Automático en pausa: ${para.toLowerCase()}`); return null; } return b.think(g);
  }
  cambiaAuto() { if (!this.b.wild) return; BattleScene.auto = !BattleScene.auto; sfx(BattleScene.auto ? 'ok' : 'back'); this.nueva = false; if (BattleScene.auto && this.mode === 'cmd' && this.list) this.pon?.(); }
  async finish() {
    const { b, o } = this, tr = o.tr; let res = b.over;
    if (res === 'win') {
      music('victoria'); const F = this.L[1], Y = this.L[0]; if (Y.rec) await Y.rec; Y.gn = (Y.gn || 0) + 1; Y.cuadro(Y.W[0] ? 0 : 1, GESTO.junta, 160).then(() => Y.cuadro(Y.W[0] ? 0 : 1, triunfoDe(Y.W), 220, t => 1 - (1 - t) ** 3)); { const p = this.donde(0), w = Y.W[0] || Y.W[1]; if (w) this.w(300).then(() => Parts.burst(w.t[0], p.x + 24 * p.u, p.y - 118 * p.u, 20, 1.1)); }
      if (tr) { if (!F.cae) await this.tw(420, t => F.cae = t); await this.say(tr.b, 900); const g = Math.round(tr.gold * (G.dif > 1 ? 1.5 : 1)); G.gold += g; sfx('coin'); await this.say(`¡Ganaste ${g} de oro!`); }
      else { const p = this.donde(1); for (let i = 0; i < 4; i++) Parts.burst('sombra', p.x + (Math.random() - .5) * 30, p.y - 20 - i * 18 * p.u, 10, .8); await this.tw(560, t => { F.vis = 1 - t; F.oy = -t * 14; }); }
      if (!tr && b.beaten.length) for (const w of b.beaten) { const d = dropsFor(w); G.gold += d.gold; for (const id in d.items) addItem(id, d.items[id]); const l = Object.keys(d.items).map(id => `${ITEMS[id].n}${d.items[id] > 1 ? ' ×' + d.items[id] : ''}`); await this.say(l.length ? `Entre las esquirlas hallaste ${l.join(' y ')}, y ${d.gold} de oro.` : `Recogiste ${d.gold} de oro.`); }
      for (const w of b.captured) { seeDex(w, 2); G.count.caught++; await this.say(`¡${wName(w)} ahora te reconoce como Portador!`); await ofreceNombre(w); const to = giveWeapon(w); if (to === 'box') await this.say('Tu cinturón está lleno. Fue enviada al Cofre de Armas.'); }
    }
    if (res === 'lose') await this.say('Tus rodillas tocan el suelo. Las armas se apagan...', 700);
    /* la vida sigue contigo; al ganar recuperas el aliento */
    const g = b.g[0]; G.vida = clamp(g.hp / g.mx + (res === 'win' ? .3 : 0), .05, 1); for (const id in G.bag) if (G.bag[id] <= 0) delete G.bag[id];
    await fadeOut(260); this.done(res);
    for (const w of G.arsenal) if (canEvolve(w) && res !== 'flee') await run(new EvolveScene(w));
    return res;
  }
  /* saca el arma de la espalda y la pone en la mano */
  async deploy(w, s, k) {
    const D = this.d(w), L = this.L[s]; this.slots[s][k] = w; Object.assign(D, { sc: 0, vis: 1, oy: 0, ox: 0, gira: 0, fl: 260 }); Object.assign(L.h[k], { x: L.izq(k) ? -14 : -2, y: -26, a: 70 }); const c = this.punto(s, k); sfx('burst'); Parts.burst(w.t[0], c.x, c.y, 18, 1.2); L.p = P_.remate; L.inc = 12;
    await Promise.all([this.tw(200, t => D.sc = t), L.mueve(k, {}, 260, t => 1 - (1 - t) ** 3)]); L.p = null; await this.w(60);
  }
  async guarda(s, k) { const w = this.slots[s][k], L = this.L[s]; if (!w) return; sfx('back'); L.mueve(k, { x: L.izq(k) ? -14 : -2, y: -26, a: 70 }, 180); const D = this.d(w); await this.tw(200, t => D.sc = 1 - t); this.slots[s][k] = null; }

  /* ---------- órdenes: un turno, una acción ---------- */
  pickList(mode, items, render, cols = 2, cancel = true, cur = 0) { return new Promise(res => { this.mode = mode; this.pon = () => { this.list = null; res(-1); }; this.list = new List({ items, cols, render, cancel, cur, onPick: (it, i) => { this.list = null; res(i); }, onBack: () => { this.list = null; res(-1); } }); }); }
  ordenes() {
    const b = this.b, g = b.g[0], dos = g.d[0] && g.d[1], M = b.modo(0), full = g.imp >= IMPETU;
    return [...g.d.map((w, h) => w && { k: 'mano', h, n: dos ? `${'DI'[h]}: ${w.nick || FAM[w.f].n}` : 'Atacar', c: TYPES[w.t[0]].c }).filter(Boolean),
      { k: 'duo', n: full ? M.duo.n : dos || M.almas ? `${conTeclas() ? 'Comb.' : 'Combinado'} ${g.imp}/${IMPETU}` : `Maestro ${g.imp}/${IMPETU}`, c: full ? '#c8861c' : '#5c5448', off: !full, full, why: 'Falta Ímpetu: se junta al golpear y al cubrirte' }, { k: 'cubre', n: 'Cubrirse', c: '#4870b0' },
      { k: 'armas', n: 'Armas', c: '#3c8c54' }, { k: 'bolsa', n: 'Mochila', c: '#9a6c28' }, { k: 'info', n: 'Detalles', c: '#74589c' }, { k: 'huir', n: 'Huir', c: '#5c6470', off: !b.wild, why: 'No puedes huir de un duelo' }];
  }
  async ask() {
    const b = this.b, g = b.g[0];
    for (; ;) {
      if (BattleScene.auto && b.wild) { const a = this.solo(); if (a) return a; }
      const O = this.ordenes(), i = await this.pickList('cmd', O, (it, x, y, w, h, sel) => { buttonT(x + 1, y + 1, w - 3, h - 3, it.n, sel, { c: it.c, off: it.off }, String(this.list.items.indexOf(it) + 1)); if (it.full && !OPTS.calm && Math.sin(Clock.t / 160) > 0) { box(x + 2, y + 1, w - 5, 1, '#fff0a8'); box(x + 2, y + h - 4, w - 5, 1, '#fff0a8'); } }, View.portrait ? 2 : 4, false, Math.min(this.cur, O.length - 1)); if (i < 0) continue; const { k, h } = O[this.cur = i];
      if (k === 'mano') {
        const w = g.d[h]; if (b.sinUsos(g, h)) { if (b.noPP(g)) return { type: 'move', h, mi: -1 }; sfx('deny'); Toast.add(`A ${wName(w)} no le quedan usos`); continue; }
        this.arma = w; const j = await this.pickList('moves', w.mv.map(m => ({ m: MOVES[m.id], pp: m.pp, off: m.pp <= 0, why: 'Sin usos. Repara o usa Aceite de Éter.' })), (it, x, y, w, h, sel) => { buttonT(x + 1, y + 1, w - 3, h - 3, it.m.n, sel, { c: TYPES[it.m.t].c, off: it.off }, String(this.list.items.indexOf(it) + 1)); if (!it.off && reaccionDe(b.g[1].sta, it.m) && Math.floor(Clock.t / 260) % 3) { box(x + w - 13, y + 3, 7, 7, '#141018'); box(x + w - 12, y + 4, 5, 5, '#ffe060'); } }, 2, true, this.lm.get(w) || 0);
        if (j < 0) continue; this.lm.set(w, j); return { type: 'move', h, mi: j };
      }
      if (k === 'duo') return { type: 'duo' }; if (k === 'cubre') return { type: 'cubre' }; if (k === 'huir') return { type: 'run' };
      if (k === 'info') await run(new EstiloScene(g.d, b.g[1].d, b.nm(b.g[1])));
      if (k === 'armas') { const d = await run(new ArsenalScene({ mode: 'swap', d: g.d.map(w => g.belt.indexOf(w)) })); if (Array.isArray(d)) return { type: 'armas', d }; }
      if (k === 'bolsa') {
        if ((this.o.tr?.tope?.() ?? 1) <= 0) { sfx('deny'); Toast.add('Ya no puedes usar objetos hasta el descanso'); continue; }
        const id = await run(new BagScene({ battle: true })); if (!id) continue; const it = ITEMS[id];
        if (it.cat === 'sello') { if (!b.wild) { this.mode = 'msg'; await this.say('¡No puedes domar el arma de otro Portador!'); continue; } const c = [0, 1].filter(i => b.g[1].d[i]), t = c.length > 1 ? await this.pickTarget(c) : c[0]; if (t === -1) continue; return { type: 'item', id, tg: t }; }
        if (it.revive) { this.mode = 'msg'; await this.say('La Chispa Vital se enciende sola si caes en combate.'); continue; }
        if (it.pp) { const i = await run(new ArsenalScene({ mode: 'pick', title: `Usar ${it.n} en...` })); if (i >= 0) return { type: 'item', id, to: i }; continue; }
        if (it.heal && g.hp >= g.mx || it.cure && !g.sta) { sfx('deny'); Toast.add(it.heal ? 'Tienes toda tu vida' : 'No sufres ningún estado'); continue; } return { type: 'item', id };
      }
    }
  }
  pickTarget(c) { return new Promise(res => { this.mode = 'target'; this.tgt = { c, i: 0, res: v => { this.tgt = null; res(v); } }; }); }

  /* ---------- mensajes ---------- */
  say(t, hold = 560) { this.mode = 'msg'; this.msg = t; this.typed = 0; return new Promise(r => this.msgP = { r, hold: hold / velo(), t: 0 }); }
  key(a) {
    if (a === 'auto' || a === 'menu') return this.cambiaAuto(); if (this.ar) { if (a === 'a' || a === 'b') this.golpeaAro(); return; }
    if (BattleScene.auto && this.b.wild && !this.list && (a === 'a' || a === 'b')) { BattleScene.auto = false; sfx('back'); Toast.add('Tú peleas'); return; }
    if (this.list) return this.list.key(a);
    if (this.tgt) { const T = this.tgt; if (a === 'a') { sfx('ok'); T.res(T.c[T.i]); } else if (a === 'b') { sfx('back'); T.res(-1); } else if (a in DIRS) { sfx('move'); T.i = (T.i + 1) % T.c.length; } return; }
    if (this.msgP && (a === 'a' || a === 'b')) { if (this.typed < this.msg.length) this.typed = this.msg.length; else this.msgP.t = 1e9; }
  }
  tap() { this.key('a'); }
  update(dt) {
    /* la tormenta cae alrededor, nunca encima de quien pelea */
    if (this.o.tr?.tormenta && !OPTS.calm && !this.negro && Math.random() < dt / 1100) { const W = View.W, x = W * (Math.random() < .5 ? .47 + Math.random() * .08 : .88 + Math.random() * .1); this.fx.push({ k: 'magia', T: 'rayo', x, y: pisoRival(this.SH) - 6, n: 30, g: 0, dir: Math.random() < .5 ? 1 : -1, t: 0, d: 420 }); }
    if (this.titulo) this.titulo.t += dt * velo();
    if (this.ar) { const A = this.ar, f = A.d - ARO.bien[OPTS.tino]; if (A.t < f && A.t + dt >= f) sfx('move'); if ((A.t += dt) > A.d + ARO.bien[OPTS.tino]) this.cierraAro(0); }
    /* al conectar, chispas y marcas se congelan un instante */
    const df = this.para > 0 ? dt * .15 : dt; if (this.para > 0) this.para -= dt; Parts.update(df); { const C = this.cam, q = Math.min(1, dt / (C.a > C.z ? 70 : 150)); C.z += ((OPTS.calm ? 1 : C.a) - C.z) * q; C.x += (C.ax - C.x) * q; C.y += (C.ay - C.y) * q; } if (this.rayas > 0) this.rayas -= dt; if (this.shake > 0) this.shake -= dt; this.pops = this.pops.filter(p => (p.t += dt) < 900); this.fx = this.fx.filter(f => (f.t += df) < f.d);
    this.L.forEach((l, s) => { l.cansa = this.F[s].hp < this.F[s].mx * .28 ? 1 : 0; l.update(dt, this.slots[s]); }); for (const F of this.F) if (F.brilla > 0) F.brilla -= dt;
    /* brasas del ambiente */
    if (this.o.tr?.lado === 'corr' && !OPTS.calm && Math.random() < .22) { const p = this.donde(1); Parts.add({ x: p.x + (Math.random() - .5) * 44 * p.u, y: p.y - Math.random() * 90 * p.u, vx: (Math.random() - .5) * 8, vy: -16 - Math.random() * 18, d: 900, r: ['#ff6070', '#b82048', '#601038', '#280818'], s: Math.random() < .3 ? 2 : 1 }); }
    if ((this.pt2 += dt) > 170 && !OPTS.calm) { this.pt2 = 0; const v = { volcan: '#ff9848', ruinas: '#e8f4ff', santuario: '#90f0ff', anegado: '#90f0e8', gruta: '#d8e8e0', bosque: '#b8f078', raices: '#c0f070', horno: '#ff9848', mina: '#e8c088', canon: '#f0c890', glaciar: '#e8f8ff', bastion: '#ffc890' }[this.o.bg] || BIOMA[this.o.bg]?.part || '#ffe0a0', nieve = this.o.bg === 'ruinas'; Parts.add({ x: Math.random() * View.W, y: nieve ? 0 : this.SH * (.45 + Math.random() * .5), vx: (Math.random() - .5) * 16, vy: nieve ? 26 : -12 - Math.random() * 14, d: 2200, s: 2, c: v, sw: 1, k: 'q' }); }
    for (const [, D] of this.disp) { if (D.fl > 0) D.fl -= dt; D.blink += dt; }
    if (this.msgP) { if (this.typed < this.msg.length) this.typed += dt / (17 / velo()); else if ((this.msgP.t += dt) > this.msgP.hold) { const r = this.msgP.r; this.msgP = null; r(); } }
    if ((this.pt += dt) > 110) { this.pt = 0; const l = [0, 1, 2, 3].filter(i => { const w = this.slots[i >> 1][i & 1]; return w && this.d(w).sc > .9 && this.d(w).vis > .5; }); if (l.length) { const i = pickR(l), c = this.punto(i >> 1, i & 1); Parts.aura(pickR(this.slots[i >> 1][i & 1].t), c.x, c.y, c.size); } }
  }

  /* ---------- reproducción de eventos ---------- */
  async play(evs) {
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i], s = e.u ? e.u.s : 0, F = this.F[s], D = e.w ? this.d(e.w) : null, L = this.L[s];
      switch (e.k) {
        case 'msg': await this.say(e.text); break;
        case 'sfx': sfx(e.s); break;
        case 'reac': { if (s) G.count.reac++; const c = this.center(e.u); sfx('super'); Parts.burst(e.t, c.x, c.y, 46, 1.8); this.fx.push({ k: 'impact', x: c.x, y: c.y, r: c.size * 1.2, t: 0, d: 420, R: TYPES[e.t].r, dir: 1 }); this.shake = 260; this.pop(e.u, e.n, TYPES[e.t].r[1], 26); await this.w(200); break; }
        case 'move': { let n = i + 1; while (evs[n]?.k === 'msg') n++; let g = 0; while (evs[n + g]?.k === 'hit') g++; let z = i + 1; while (evs[z] && evs[z].k !== 'move' && evs[z].k !== 'faint') z++; this.remata = g === 1 && evs[z]?.k === 'faint' && evs[z].u !== e.u; await this[e.jefe ? 'golpeJefe' : 'animMove'](e, g, evs[n]?.k === 'miss'); this.remata = 0; break; }
        case 'cadena': this.pop(e.u, 'Cadena', '#ffe080', 16); sfx('buff'); break;
        case 'hit': { const mas = evs[i + 1]?.k === 'hit', r = this.rep; await this.animHit(e, mas); if (r) { if (mas && r.n-- > 0) await r.da(); else { this.rep = null; r.fin(); } } break; }
        case 'imp': { F.imp = e.imp; F.brilla = 500; if (e.imp >= IMPETU) { const c = this.center(e.u), d = this.slots[s].filter(Boolean); sfx('buff'); for (const w of d) Parts.burst(w.t[0], c.x, c.y, 16, 1); await this.w(140); } break; }
        case 'cubre': { sfx('block'); const c = this.center(e.u); L.gesto(L.W[0] ? 0 : 1, L.W[0] && L.W[1] ? GESTO.cubre : GESTO.cubreUna, 130, 620, 280); this.fx.push({ k: 'shield', x: c.x, y: c.y, r: c.size * .7, t: 0, d: 460 }); await this.w(260); break; }
        case 'miss': { sfx('miss'); if (this.evade) { this.evade = 0; this.pop(e.u, 'Esquivó', '#d8e8ff'); await this.w(160); break; } if (!L.rec) L.gesto(0, GESTO.esquiva, 70, 170, 220); await this.tw(300, t => { L.sx = Math.sin(t * Math.PI) * (s ? 26 : -24); }); L.sx = 0; this.pop(e.u, 'Esquivó', '#d8e8ff'); break; }
        case 'block': { sfx('block'); const c = this.center(e.u); L.gesto(L.W[0] ? 0 : 1, GESTO.bloquea, 70, 220, 240); this.fx.push({ k: 'shield', x: c.x, y: c.y, r: c.size * .6, t: 0, d: 380 }); await this.w(260); break; }
        case 'hp': { if (e.heal) { sfx('heal'); const c = this.center(e.u); if (L.cae) { this.tw(300, t => L.cae = 1 - t); L.suelta(320); } for (let k = 0; k < 18; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size, y: c.y + c.size * .5, vy: -40 - Math.random() * 40, d: 600, c: k & 1 ? '#a0ffb0' : '#ffffff', k: 'star' }); this.pop(e.u, '+' + e.heal, '#90f890'); } else { sfx('weak'); this.pop(e.u, e.dm, '#ffffff'); } await this.hpTo(F, e.hp); break; }
        case 'boost': { sfx(e.up ? 'buff' : 'debuff'); const c = this.center(e.u); for (let k = 0; k < 16; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size * .9, y: c.y + (e.up ? 1 : -1) * c.size * .4, vy: (e.up ? -1 : 1) * (40 + Math.random() * 40), d: 480, s: 3, c: e.up ? '#ff9060' : '#6090ff' }); await this.w(240); break; }
        case 'sta': { if (e.sta) { sfx('sta'); const c = this.center(e.u), t = { quemadura: 'fuego', toxina: 'natura', paralisis: 'rayo', escarcha: 'hielo', fractura: 'tierra', maldicion: 'sombra' }[e.sta]; Parts.burst(t, c.x, c.y, 14, .7); } if (!e.pulse) F.sta = e.sta; await this.w(e.pulse ? 160 : 240); break; }
        case 'faint': { sfx('faint'); if (!s) buzz(140, .8); L.gn = (L.gn || 0) + 1; if (L.rec) await L.rec; L.cuadro(L.W[0] ? 0 : 1, GESTO.dueleMas, 110); await this.w(150); L.cuadro(L.W[0] ? 0 : 1, GESTO.cae, 380, t => t * t); await this.tw(460, t => L.cae = t); this.shake = 120; break; }
        case 'armas': { if (e.quieto) { this.slots[s] = e.d; break; } for (const k of [0, 1]) if (this.slots[s][k] !== e.d[k]) await this.guarda(s, k); for (const k of [0, 1]) if (e.d[k] && this.slots[s][k] !== e.d[k]) await this.deploy(e.d[k], s, k); else if (!e.d[k]) L.mueve(k, {}, 160); break; }
        case 'carga': await this.avisaJefe(e.J); break;
        case 'pista': await this.pistaJefe(e.J); break;
        case 'falla': await this.fallaJefe(e.J); break;
        case 'duerme': { const c = this.center(e.u); sfx('sta'); for (let k = 0; k < 3; k++) { this.pop(e.u, 'z', '#c8d8ff', k * 9); await this.w(200); } L.gesto(L.W[0] ? 0 : 1, GESTO.cae, 300, 500, 300); break; }
        case 'evol': await this.evoluciona(e.i); break;
        case 'suelta': await this.sueltaArma(e); break;
        case 'xp': { if (this.slots[0].includes(e.w)) { sfx('xp'); const a = e.ups ? 1 : e.to; await this.tw(300, t => D.xp = lerp(e.from, a, t)); if (e.ups) D.xp = 0; } else D.xp = e.to; D.xpTo = e.to; break; }
        case 'lvl': { sfx('lvl'); D.lv = e.up.lv; D.xp = D.xpTo ?? 0; const k = this.slots[0].indexOf(e.w); if (k >= 0) { const c = this.punto(0, k); Parts.burst('luz', c.x, c.y, 24); this.lvl = { up: e.up, w: e.w }; await this.say(`¡${wName(e.w)} alcanzó el nivel ${e.up.lv}!`, 1100); this.lvl = null; if (evs[i + 1]?.k === 'msg') i++; } break; }
        case 'learn': await learnMove(e.w, e.id, t => this.say(t)); break;
        case 'seal': await this.animSeal(e); break;
      }
    }
  }
  /* el rival se transforma a media pelea: se encorva, la luz lo tapa y sale otro */
  async evoluciona(i) {
    const E = this.o.tr.evol[i], L = this.L[1], p = this.donde(1), c = { x: p.x, y: p.y - 60 * p.u, size: 60 * p.u }, T = E.t || 'fuego'; if (L.rec) await L.rec; L.gn = (L.gn || 0) + 1; for (const t of [].concat(E.antes || [])) await this.say(t, 1100);
    sfx('sombra'); this.mira(1.14, c.x, c.y); this.tw(700, t => this.negro = Math.max(.001, t * .7)); L.halo = null; L.aura = [TYPES[T].r[1], TYPES[T].r[2]]; L.auraK = 0; L.cuadro(0, GESTO.junta, 400); for (let n = 0; n < 70; n++) { const v = Math.random() * 6.28, r = 50 + Math.random() * 70; Parts.add({ x: c.x + Math.cos(v) * r, y: c.y + Math.sin(v) * r, vx: -Math.cos(v) * r * 1.3, vy: -Math.sin(v) * r * 1.3, d: 760, r: TYPES[T].r, s: 3 }); } this.shake = 900; await this.tw(900, t => { L.auraK = t; L.sx = Math.sin(t * 60) * 2 * t; }); L.sx = 0;
    sfx('evo'); this.flash = { c: '#ffffff', t: 180 }; await this.tw(140, t => { if (this.flash) this.flash.t = 180 * t; }); this.gran = E.gran || this.gran; const N = this.L[1] = new Luchador(E.look, 1); N.W = this.slots[1]; N.prepara(this.donde(1).u); N.halo = E.halo || null; Parts.burst(T, c.x, c.y, 60, 2); this.fx.push({ k: 'impact', x: c.x, y: c.y, r: c.size * 1.4, t: 0, d: 420, R: TYPES[T].r, dir: 1 }); if (E.musica) music(E.musica); sfx('faint'); await this.tw(420, t => { if (this.flash) this.flash.t = 180 * (1 - t); this.negro = Math.max(0, .7 * (1 - t)); }); this.flash = null; this.negro = 0; this.mira(); N.suelta(260); for (const t of [].concat(E.di || [])) await this.say(t, 1100);
  }
  /* un arma deja a su dueño: se suelta, gira, lo marca y se va */
  async sueltaArma(e) {
    const s = e.u.s, h = this.slots[s].indexOf(e.w), D = this.d(e.w), S = this.o.tr.suelta, L = this.L[s]; if (L.rec) await L.rec; for (const t of S.antes) await this.say(t, 1100); if (h < 0) return; const c = this.punto(s, h), q = this.center(e.u); this.mira(1.1, c.x, c.y); sfx('shake'); await this.tw(500, t => D.ox = Math.sin(t * 50) * 3); D.ox = 0; sfx('luz'); Parts.burst(e.w.t[0], c.x, c.y, 30, 1.4); this.flash = { c: TYPES[e.w.t[0]].r[1], t: 120 }; await this.tw(520, t => { D.gira = t * 900; D.oy = -t * t * 90; D.vis = 1 - Math.max(0, t - .7) / .3; if (this.flash) this.flash.t = 120 * (1 - t); }); this.flash = null; this.slots[s][h] = null;
    sfx('crit'); this.fx.push({ k: 'slash', x: q.x, y: q.y, r: q.size * 1.3, t: 0, d: 340, R: TYPES[e.w.t[0]].r, dir: 1, gr: .2 }); this.shake = 260; L.blanco = 120; L.gesto(0, GESTO.dueleMas, 60, 300, 260); this.pop(e.u, e.dm, '#c8a0ff'); await this.hpTo(this.F[s], e.hp); this.mira(); for (const t of S.di) await this.say(t, 1100);
  }
  hpTo(D, hp) { const a = D.hp; return this.tw(clamp(Math.abs(a - hp) / D.mx * 900, 140, 620), t => D.hp = lerp(a, hp, t)).then(() => D.hp = hp); }
  pop(g, t, c, up = 0) { const p = this.center(g); this.pops.push({ x: p.x, y: p.y - 12 - up, s: String(t), c, t: 0 }); }
  /* Cada oficio pega a su manera: carga, carrera, golpe cuadro por cuadro y regreso (los cuadros viven en 21-poses.js) */
  async animMove({ u, m, w, h, duo, hostil }, golpes = 1, falla = false) {
    const s = u.s, L = this.L[s], F = this.b.g[1 - s], dos = this.slots[s][0] && this.slots[s][1], i = duo ? Math.max(0, this.slots[s].indexOf(w)) : h, cl = claseArma(w.f), dir = s ? -1 : 1, me = this.donde(s), ot = this.donde(1 - s), sua = t => 1 - (1 - t) ** 3, ace = t => t * t, tx = [m.t, m.t2 || m.t], fuerte = m.p >= 100, K = (f, ms, e = sua) => L.cuadro(i, f, ms, e), polvo = (x, y, n, v = 1) => { for (let q = 0; q < n; q++) Parts.add({ x: x + (Math.random() - .5) * 26, y: Math.min(y, this.SH - 4), vx: -dir * (20 + Math.random() * 50) * v, vy: -10 - Math.random() * 24 * v, d: 380, s: 4, c: q & 1 ? '#b8a890' : '#80705c' }); }; if (L.rec) await L.rec; L.gn = (L.gn || 0) + 1; this.rep = null; this.ataca = s;
    const Z = s ? 1.22 : clamp(ot.u / me.u * 1.12, .6, 1), vuelve = (ms, queda = 0) => { L.golpe = this.ataca = -1; L.rec = this.w(queda).then(() => { const x = L.ox, y = L.oy, z = L.z, lejos = Math.abs(x) > 20; const r = Promise.all([L.suelta(ms), this.tw(ms, t => { const q = sua(t); L.ox = lerp(x, 0, q); L.oy = lerp(y, 0, q) - Math.sin(t * Math.PI) * (lejos ? 14 : 0); L.z = lerp(z, 1, q); })]); if (lejos) L.p = P_.salto; return r; }).then(() => { L.ox = L.oy = 0; L.z = 1; L.p = L.rec = null; }); };
    if (duo) { /* las armas se abren en alto, el aura crece y la pantalla se oscurece */
      const c = this.center(u); this.negro = .001; sfx('evo'); this.mira(1.1, c.x + dir * 20, 0); this.tw(300, t => this.negro = Math.max(.001, t * .6)); L.aura = [TYPES[tx[0]].r[2], TYPES[tx[1]].r[2]]; L.auraK = 0; K(CRUCE.alza, 260); this.tw(320, t => { L.auraK = t; L.oy = (s ? 0 : 16) * me.u * sua(t); });
      for (let q = 0; q < 54; q++) { const v = Math.random() * 6.28, r = 40 + Math.random() * 40; Parts.add({ x: c.x + Math.cos(v) * r, y: c.y - 20 * me.u + Math.sin(v) * r, vx: -Math.cos(v) * r * 2.2, vy: -Math.sin(v) * r * 2.2, d: 440, r: TYPES[tx[q & 1]].r, s: 3 }); } await this.w(430); if (dos) { await K(CRUCE.cruzaArriba, 90, ace); const p = this.punto(s, 0); this.fx.push({ k: 'impact', x: c.x, y: p.y - 10 * me.u, r: 20, t: 0, d: 260, R: TYPES[tx[1]].r, dir: 1 }); sfx('block'); await this.w(150); }
    }
    const baja = () => { if (L.aura) this.tw(240, t => L.auraK = 1 - t).then(() => L.aura = null); this.mira(); };
    if (m.c === 'est' && !hostil) { sfx(m.t === 'forja' ? 'buff' : m.t); L.aura = [TYPES[m.t].r[2], TYPES[m.t].r[2]]; this.tw(200, t => L.auraK = t); K(GESTO.junta, 130).then(() => K(GESTO.invoca, 130)); await this.w(260); const c = this.center(u); Parts.burst(m.t, c.x, c.y, 22, .9); await this.w(320); baja(); vuelve(240); return; }
    const c = this.center(F);
    const saeta = m.fx.far || duo && !dos && w.f === 'arco'; if (m.c === 'fis' && !saeta) {
      const V = GOLPES[w.f], una = duo && !dos, A = una ? V.find(a => a.f) || V[0] : formaDe(w, m), cruce = duo && dos, AL = s ? .36 : .42, salto = (cruce ? 42 : A.salto || 0) * (s ? .3 : .55), R = t => TYPES[t === 'forja' ? w.t[0] : t].r, grande = fuerte || duo;
      /* corre hacia el rival: el Portador se aleja de nosotros, el rival se nos viene encima. Quien cruza termina del otro lado */
      const cruza = !cruce && A.cruza, DX = (ot.x - me.x) + dir * (cruza ? (s ? 34 * me.u : 34 * ot.u) : -60 * (s ? me.u * 1.2 : ot.u)), DY = s ? 42 * me.u : ot.y + 7 - me.y;
      if (una && L.oy) { const o = L.oy; this.tw(160, t => L.oy = o * (1 - t)); } if (cruce) await K(CRUCE.encoge, 120); else for (const [f, ms] of A.carga) { /* da un paso al frente para que el arma se vea entera; el rival se echa atrás */
        const xa = L.ox, ya = L.oy, xb = s ? 5 : 9 * me.u, yb = s ? 0 : -({ 7: 32, 12: 34, 18: 34, 4: 17, 10: 12 }[f.p] ?? 12) * me.u; this.tw(ms, t => { const q = sua(t); L.ox = lerp(xa, xb, q); L.oy = lerp(ya, yb, q); }); await K(f, ms); if (A.chispas) for (let q = 0; q < 6; q++) Parts.add({ x: me.x - dir * (20 + Math.random() * 24) * me.u, y: Math.min(me.y, this.SH) - 4, vx: -dir * Math.random() * 60, vy: -20 - Math.random() * 40, g: 160, d: 300, s: 2, r: R(tx[0]) }); }
      if (grande && !cruce) { if (cruza) { const p = this.enMano(s, i, 10); this.fx.push({ k: 'brillo', x: p.x, y: p.y, r: 13, t: 0, d: 240 }); sfx('crit'); } await this.tw(130, t => L.sx = Math.sin(t * 40) * 1.2); L.sx = 0; }
      const x0 = L.ox, y0 = L.oy; sfx('throw'); polvo(me.x, me.y, salto || cruza ? 16 : 9, cruza ? 1.6 : 1); this.mira(grande ? 1.14 : 1.07, c.x - dir * 16, c.y); L.fan = []; K(cruce ? CRUCE.vuela : A.trae, cruza ? 40 : 90); const yG = (salto && !cruce ? A.golpe[0][0].y || 0 : 0) * AL;
      await this.tw(salto ? 240 : cruza ? 110 : 180, t => { const q = cruza ? t : t * t; if (!salto && !cruza) L.p = Math.floor(t * 3) & 1 ? P_.corre2 : P_.corre; L.ox = lerp(x0, DX, q); L.oy = lerp(y0, DY + yG * ot.u, q) - Math.sin(t * Math.PI) * (salto || 5); L.z = lerp(1, Z, q); if (A.chispas && !cruce) Parts.add({ x: me.x + L.ox - dir * 16, y: Math.min(me.y + L.oy, this.SH) - 3, vx: -dir * (30 + Math.random() * 60), vy: -20 - Math.random() * 40, g: 160, d: 320, s: 2, r: R(tx[0]) }); }); L.fan = null; L.golpe = cruce ? 2 : i;
      /* cada corte deja su marca: media luna, aro de giro, punta o impacto */
      const marca = (k, q, t, esp) => { const x = { t: 'thrust', i: 'impact', 2: 'giro' }[k] || 'slash'; this.fx.push({ k: x, x: c.x, y: c.y, r: c.size * q, t: 0, d: x === 'giro' ? 330 : grande ? 340 : 270, R: R(t), dir: esp ? -dir : dir, inv: k === 1, gr: k === 2 ? 0 : (Math.random() - .5) * .3 }); if (falla) return; Parts.burst(t, c.x, c.y, grande ? 20 : 11, grande ? 1.5 : 1.1); };
      const suelo = () => { this.fx.push({ k: 'grieta', x: c.x, y: ot.y - 1, r: (grande ? 60 : 44) * ot.u * (s ? 1.3 : 1), t: 0, d: 900, R: R(tx[0]), n: Math.random() * 200 | 0 }); polvo(c.x, ot.y, 20, 1.8); polvo(c.x + 12, ot.y, 8, -1.8); for (let q = 0; q < 9; q++) Parts.add({ x: c.x + (Math.random() - .5) * 40, y: Math.min(ot.y, this.SH - 2), vx: (Math.random() - .5) * 90, vy: -70 - Math.random() * 90, g: 300, d: 560, s: 3, c: q & 1 ? '#6a5c50' : '#40362f' }); };
      const O = this.L[1 - s], tiembla = (fz, c = 'i', ult) => this.recibe(1 - s, fz, c, ult, falla, golpes);
      /* cada corte acerca la cámara un poco; el último pega la cara al choque y lo detiene todo */
      const pega = (ult, t, k) => { if (falla) return; if (!OPTS.calm) this.cam.z = Math.min(1.5, this.cam.z + .035); if (!ult) { this.para = 30; return; } const fin = this.remata; this.mira(fin ? 1.42 : grande ? 1.32 : 1.18, c.x - dir * 8, c.y); this.para = fin ? 260 : grande ? 130 : 80; if (fin) { this.negro = .5; this.rayas = 460; if (!OPTS.calm) this.fx.push({ k: 'corte', x: c.x, y: c.y, a: dir * ({ 0: .55, 1: -.6, 2: -.06, t: -.04 }[k] ?? -.35), t: 0, d: 420, R: R(t) }); sfx('crit'); } };
      if (cruce) {
        const baile = baileDe(...this.slots[s]); if (baile === 'equis') {
        await K(CRUCE.uno, 80, ace); marca(0, 1.1, tx[0]); sfx(tx[0]); this.shake = 160; tiembla(6, 0); await this.w(90);
        await K(CRUCE.equis, 80, ace); marca(0, 1.1, tx[1], 1); sfx(tx[1]); this.shake = 160; tiembla(6, 2); await this.w(80);
        this.tw(110, t => L.oy = DY - 20 * AL * ot.u * t); await K(CRUCE.gira, 70); marca(2, 1.15, tx[0]); sfx('throw'); tiembla(5, 1); await this.w(40); await K(CRUCE.alto, 70); this.rayas = 420; await this.w(130);
        } else if (baile === 'martillo') {
          await K(CRUCE.martillo, 70, ace); marca('i', 1.1, tx[0]); marca(0, 1.1, tx[0]); sfx(tx[0]); suelo(); this.shake = 260; tiembla(8, 0); await this.w(130);
          await K(CRUCE.arranca, 90); marca(1, 1.2, tx[1]); sfx(tx[1]); tiembla(9, 1); this.tw(170, t => L.oy = DY - 34 * AL * ot.u * sua(t)); await this.w(60); await K(CRUCE.cielo, 90); this.rayas = 420; await this.w(150);
        } else {
          const R5 = [['r0', 't', 0], ['r1', 't', 5], ['r2', 1, -4], ['r3', 0, 6], ['r0', 2, -2], ['r1', 't', 8]]; for (const [n, [k, c2, x]] of R5.entries()) { const xa = L.ox; this.tw(46, t => L.ox = lerp(xa, DX + dir * x * ot.u, t)); await K(CRUCE[k], 46, ace); marca(c2, .85 + n * .04, tx[n & 1]); sfx(n & 1 ? 'throw' : tx[0]); tiembla(4 + n * .6, c2); await this.w(20); }
          await K(CRUCE.r4, 60); marca(2, 1.2, tx[0]); marca(2, .9, tx[1]); tiembla(6, 1); this.tw(110, t => L.oy = DY - 16 * AL * ot.u * t); this.rayas = 420; await this.w(150);
        }
        const oyF = L.oy; this.tw(70, t => L.oy = lerp(oyF, DY, t)); await K(baile === 'martillo' ? CRUCE.martillo : baile === 'rafaga' ? CRUCE.abre : CRUCE.final, 80, ace); L.oy = DY; marca(0, 1.3, tx[1]); marca(0, 1.15, tx[0], 1); sfx(tx[0]); tiembla(18, 0, 1); this.estalla(tx[1], c); pega(1, tx[0], 0); suelo(); if (!falla) { this.magia(tx[1], 1 - s, baile === 'martillo' ? 1 : 0, dir, .95); if (tx[0] !== tx[1]) this.w(110).then(() => this.magia(tx[0], 1 - s, 0, -dir, .8)); } await this.w(this.remata ? 330 : 120); this.negro = 0;
      } else {
        let yA = yG, cortes = 0; const total = A.golpe.filter(q => q[0].c != null).length; for (const [f, ms] of A.golpe) {
          if (f.c != null) { cortes++; const ult = cortes === total; if (cruza) { this.negro = 0; this.mira(1.14, c.x, c.y); } marca(f.c, (grande ? 1.05 : .86) * (ult ? 1.1 : .9), cortes & 1 ? tx[0] : tx[1] || tx[0]); sfx(ult ? tx[0] : 'throw'); tiembla(ult ? grande ? 17 : 13 : 5, f.c, ult); pega(ult, tx[0], f.c); if (ult && !falla && !una && m.t !== 'forja') this.magia(m.t, 1 - s, 0, dir, fuerte ? .95 : .66); if (f.j) L.golpe = dos ? 1 - i : i; else L.golpe = i; if (ult && una) { this.rayas = 260; if (m.t2) { marca(f.c === 2 ? 0 : f.c, 1.25, m.t2, 1); sfx(m.t2); } this.estalla(tx[0], c); if (!falla) this.magia(tx[1], 1 - s, 1, dir); } }
          const y1 = (f.y || 0) * AL, y2 = yA, xa = L.ox, xb = DX + dir * (f.x || 0) * ot.u; if (y1 !== y2 || xa !== xb) this.tw(ms, t => { L.oy = DY + lerp(y2, y1, t) * ot.u; L.ox = lerp(xa, xb, t); }); yA = y1; const cae = A.grieta && y2 < 0 && !y1; await K(f, ms, ms > 60 ? sua : t => t); /* el golpe que cuenta se congela un instante */ if (f.c != null && cortes === total && !falla) { await this.w(this.remata ? 330 : grande ? 130 : 80); if (this.remata) this.negro = 0; } if (cae) { suelo(); this.shake = grande ? 320 : 220; sfx('bump'); }
        }
        L.oy = DY + yA * ot.u; if (grande) this.shake = Math.max(this.shake, 280); if (fuerte && !A.grieta) polvo(c.x, ot.y, 14, 1.3);
      }
      baja();
      /* golpes repetidos: se queda encima y vuelve a pegar antes de cada daño */
      if (golpes > 1 && !duo) { let n = 0; this.rep = { n: golpes - 1, da: async () => { const [a, b] = REPITE[n++ & 1], j = dos && n & 1 ? 1 - i : i; L.golpe = j; await L.cuadro(j, b, 50); await L.cuadro(j, a, 60, ace); marca(n & 1, .8, tx[0]); sfx(tx[0]); }, fin: () => vuelve(280, 90) }; await this.w(50); return; }
      await this.w(grande ? 80 : 40); vuelve(300, grande ? 190 : 110); return;
    }
    /* a distancia: tensa el arco o alza el arma, junta fuerza y dispara */
    const CJ = conjuroDe(w.f), tiro = saeta, from = this.punto(s, i), bajo = tiro && !fuerte && m.n.length & 1; if (!duo || tiro && !dos) { L.aura = [TYPES[m.t].r[2], TYPES[m.t2 || m.t].r[2]]; L.auraK = 0; this.tw(300, t => L.auraK = t * (tiro ? .5 : 1)); if (fuerte) { this.negro = .001; this.tw(260, t => this.negro = Math.max(.001, t * .45)); this.mira(1.08, me.x + dir * 30, me.y - 70 * me.u); } }
    if (tiro) { if (fuerte) { polvo(me.x, me.y, 10); K(GESTO.apunta, 110).then(() => K(GESTO.tensaAire, 230)); this.tw(380, t => { L.oy = -26 * me.u * Math.sin(Math.min(1, t * 1.25) * 1.57); L.ox = -14 * dir * me.u * t; }); } else K(bajo ? GESTO.apuntaBajo : GESTO.apunta, 130).then(() => K(bajo ? GESTO.tensaBajo : GESTO.tensa, 240)); }
    else if (!duo) K(CJ[0], 150).then(() => { this.tw(220, t => L.oy = -(fuerte ? 15 : 4) * me.u * sua(t)); return K(fuerte ? { ...CJ[1], p: P_.pliega } : CJ[1], 200); });
    for (let q = 0; q < 16; q++) { const v = Math.random() * 6.28; Parts.add({ x: from.x + Math.cos(v) * 34, y: from.y - 14 * me.u + Math.sin(v) * 34, vx: -Math.cos(v) * 100, vy: -Math.sin(v) * 100, d: 320, r: TYPES[m.t].r, s: 2 }); }
    await this.w(fuerte ? 480 : 390); L.golpe = duo && dos ? 2 : i; const g = tiro ? { ...GESTO.suelta, p: fuerte ? P_.pliega : bajo ? P_.remate : P_.guardia } : duo && dos ? GESTO.lanza : CJ[2], y0 = L.oy, x0 = L.ox; if (fuerte) this.mira(1.1, c.x, c.y); if (tiro) this.fx.push({ k: 'brillo', ...this.enMano(s, i, 12), r: 10, t: 0, d: 160 }); K(duo && dos ? { ...g, o: g.m } : g, tiro ? 70 : 100, ace); this.tw(100, t => { L.ox = lerp(x0, (tiro ? -6 : 7) * dir + x0 * .6, t); L.oy = tiro && fuerte ? y0 : y0 * (1 - t); }).then(() => { if (!tiro) polvo(me.x, me.y, 6); }); if (!tiro) await this.w(100); sfx(m.t); Object.assign(from, this.enMano(s, i, tiro ? 8 : w.f === 'guanteletes' || w.f === 'escudo' ? 6 : 30));
    if (!tiro) { /* cada elemento llega a su modo: corre por el suelo, cae del cielo o vuela */
      const T2 = duo && m.ts ? m.ts : duo && m.t2 && m.t2 !== m.t ? [m.t, m.t2] : [m.t], y1 = Math.min(me.y, this.SH - 4), g = fuerte || duo ? 1 : 0; if (CJ === CONJURO.clava && !duo) { this.fx.push({ k: 'grieta', x: from.x, y: y1 - 2, r: 34 * me.u, t: 0, d: 700, R: TYPES[m.t].r, n: Math.random() * 200 | 0 }); this.shake = 160; sfx('bump'); }
      await Promise.all(T2.map(async (T, k) => { if (k) await this.w(150); if (DEL_SUELO.includes(T)) { for (let q = 1; q < 4; q++) { const z = q / 4, X = lerp(from.x, c.x, z), Y = lerp(y1, ot.y, z); this.fx.push({ k: 'magia', T, x: X, y: Y, n: 30 * lerp(me.u, ot.u, z), g: 0, dir, t: 0, d: 380 }); Parts.burst(T, X, Y - 6, 6, .7); await this.w(65); } }
        else if (DEL_CIELO.includes(T)) { this.fx.push({ k: 'runa', x: c.x, y: ot.y - 1, r: Math.round(34 * ot.u), t: 0, d: 460, R: TYPES[T].r }); await this.w(190); }
        else { const f = { k: 'orb', x: from.x, y: from.y, r: g ? 9 : 6, t: 0, d: 9999, R: TYPES[T].r, dir }; this.fx.push(f); await this.tw(230, q => { f.x = lerp(from.x, c.x, q); f.y = lerp(from.y, c.y, q) - Math.sin(q * Math.PI) * 14; f.e = lerp(1, s ? 1.3 : .8, q); Parts.add({ x: f.x, y: f.y, r: TYPES[T].r, d: 260, s: 3, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20 }); }); f.d = 0; }
        if (falla) this.recibe(1 - s, 0, 'i', 1, true); this.magia(T, 1 - s, g, dir, m.p ? 1 : .75); sfx(T); await this.w(T === 'forja' ? 300 : T === 'agua' ? 260 : 170); if (!falla) { const z = { fuego: 1, natura: 't', tierra: 1, viento: 1, hielo: 1, rayo: 0, luz: 0, forja: 0, agua: 2, sombra: 't', mito: 0 }[T]; this.recibe(1 - s, g ? 9 : 6, z, g && z === 1, false, golpes); Parts.burst(T, c.x, c.y, g ? 34 : 20, g ? 1.5 : 1); } if (g) this.shake = 300; await this.w(g ? 260 : 170); }));
      baja(); this.negro = 0; vuelve(260); if (g && !falla) { this.shake = 320; this.flash = { c: TYPES[m.t2 || m.t].r[1], t: 120 }; tween(120, t => { if (this.flash) this.flash.t = 120 * (1 - t); }).then(() => this.flash = null); } return;
    }
    await Promise.all((duo ? [0, 1] : [0]).map(k => { const f = { k: tiro ? 'arrow' : 'orb', x: from.x, y: from.y, r: duo ? 12 : fuerte ? 10 : 7, t: 0, d: 9999, R: TYPES[tx[k] === 'forja' && tiro ? w.t[0] : tx[k]].r, dir, sube: c.y - from.y }, T = tx[k]; this.fx.push(f); return this.tw(tiro ? 200 : duo ? 420 : 300, q => { f.x = lerp(from.x, c.x, q); f.y = lerp(from.y, c.y, q) - Math.sin(q * Math.PI) * (tiro ? 4 : 14) + (duo ? Math.sin(q * 9 + k * Math.PI) * 16 * (1 - q) : 0); f.e = lerp(1, s ? 1.4 : .75, q); if (!tiro) Parts.add({ x: f.x, y: f.y, r: TYPES[T].r, d: 260, s: 3, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20 }); }).then(() => { f.d = 0; Parts.burst(T, c.x, c.y, fuerte ? 34 : 20, fuerte ? 1.5 : 1); }); }));
    baja(); this.negro = 0; if (!tiro) this.fx.push({ k: 'runa', x: c.x, y: ot.y - 1, r: Math.round(40 * ot.u), t: 0, d: 520, R: TYPES[m.t].r }); vuelve(260); if (fuerte || duo) { this.shake = 320; this.estalla(m.t2 || m.t, c); }
  }
  /* el elemento se levanta sobre un bando; e: tamaño */
  magia(T, s, g, dir, e = 1) { const p = this.donde(s); this.fx.push({ k: 'magia', T, x: p.x + this.L[s].ox, y: Math.min(p.y, this.SH - 4), n: Math.min(108, 92 * p.u * e), g, dir, t: 0, d: g ? 820 : 640 }); }
  /* quien recibe se dobla según de dónde viene el golpe; si el ataque falla, se quita */
  recibe(s, fz, c, ult, falla, golpes = 1) {
    const O = this.L[s], em = s ? 1 : -1, i = O.W[0] ? 0 : 1; if (O.rec) return; if (falla) { if (this.evade) return; this.evade = 1; sfx('miss'); O.gesto(i, GESTO.esquiva, 60, 420, 220); this.tw(620, t => O.sx = Math.sin(Math.min(1, t * 1.3) * Math.PI) * em * 30).then(() => O.sx = 0); return; }
    O.blanco = 50; this.ultimo = c; O.gesto(i, RECIBE[c] || RECIBE.i, 55, golpes ? 320 : 120, 260); this.tw(ult ? 240 : 120, t => O.sx = em * fz * Math.sin(Math.PI * (ult ? t ** .55 : t))).then(() => O.sx = 0);
    /* el último golpe lo arrastra: los pies levantan tierra */
    if (ult && c !== 1) { const p = this.donde(s); for (let q = 0; q < 9; q++) Parts.add({ x: p.x + (Math.random() - .3) * 24 * em, y: Math.min(p.y, this.SH - 3), vx: em * (20 + Math.random() * 70), vy: -8 - Math.random() * 22, d: 420, s: 3, c: q & 1 ? '#b8a890' : '#80705c' }); }
    if (c === 1 && ult && !OPTS.calm) { const u = this.donde(s).u; O.vuela = 1; this.tw(420, t => { if (!O.rec) O.oy = -Math.sin(t * Math.PI) * 17 * u; }).then(() => { O.vuela = 0; if (!O.rec) { O.oy = 0; const p = this.donde(s); for (let q = 0; q < 8; q++) Parts.add({ x: p.x + (Math.random() - .5) * 34, y: Math.min(p.y, this.SH - 3), vx: (Math.random() - .5) * 60, vy: -10 - Math.random() * 20, d: 340, s: 3, c: q & 1 ? '#b8a890' : '#80705c' }); } }); }
  }
  /* dónde está ahora la mano i, con todo y salto o carrera; l: cuánto más allá, sobre el arma */
  enMano(s, i, l = 0) { const L = this.L[s], p = this.donde(s), q = L.mano(i, this.slots[s][i]), H = L.hombro(i), a = q.a * Math.PI / 180; return { x: p.x + L.ox + (s ? -1 : 1) * (q.x + H[0] + Math.cos(a) * l) * p.u, y: p.y + L.oy + (q.y + H[1] - Math.sin(a) * l) * p.u }; }
  estalla(t, c) { this.fx.push({ k: 'impact', x: c.x, y: c.y, r: c.size, t: 0, d: 320, R: TYPES[t].r, dir: 1 }); this.negro = 0; this.shake = 340; this.flash = { c: TYPES[t].r[1], t: 180 }; tween(180, t => { if (this.flash) this.flash.t = 180 * (1 - t); }).then(() => this.flash = null); }
  async animHit(e, more) {
    const s = e.u.s, F = this.F[s]; if (!s) buzz(e.crit || e.eff > 1 ? 60 : 25, e.crit ? .9 : .4); sfx(e.eff > 1 ? 'super' : e.eff < 1 ? 'weak' : 'hit'); if (e.crit) { sfx('crit'); this.shake = 200; } if (e.eff > 1) this.shake = Math.max(this.shake, 180); this.negro = 0;
    this.pop(e.u, e.dm, e.crit ? '#ffe060' : e.eff > 1 ? '#ff9868' : e.eff < 1 ? '#c0c8d0' : '#ffffff'); if (e.crit || e.eff > 1) { const c = this.center(e.u); Parts.burst('forja', c.x, c.y, 10, 1.3); }
    /* el cuerpo se dobla y las armas ceden; en un crítico todo se congela un instante */
    const L = this.L[s], em = s ? 1 : -1, fz = e.crit || e.eff > 1 ? 12 : 7; L.blanco = e.crit ? 110 : 70; if (e.crit) await this.w(70); if (!L.rec) L.gesto(L.W[0] ? 0 : 1, e.crit && !more ? GESTO.vuelaAtras : this.ultimo != null ? RECIBE[this.ultimo] : fz > 7 ? GESTO.dueleMas : GESTO.duele, 60, more ? 60 : fz > 7 ? 230 : 130, 260);
    this.tw(260, t => { L.sx = em * fz * Math.sin(t * Math.PI) + Math.sin(t * 26) * 2 * (1 - t); }).then(() => L.sx = 0); if (!more) this.ultimo = null; if (e.crit && !more && !L.rec && !L.vuela) { const p = this.donde(s); this.tw(300, t => { L.oy = -Math.sin(t * Math.PI) * 15 * p.u; L.ox = em * 10 * p.u * Math.sin(t * Math.PI * .5); }).then(() => { sfx('bump'); for (let q = 0; q < 10; q++) Parts.add({ x: p.x + em * 10 + (Math.random() - .5) * 30, y: Math.min(p.y, this.SH - 3), vx: em * Math.random() * 60, vy: -10 - Math.random() * 24, d: 380, s: 4, c: q & 1 ? '#b8a890' : '#80705c' }); return this.tw(220, t => L.ox = em * 10 * p.u * (1 - t)); }).then(() => { if (!L.rec) L.ox = L.oy = 0; }); } if (more) { this.hpTo(F, e.hp); await this.w(170); } else { await this.hpTo(F, e.hp); await this.w(90); }
  }
  async animSeal(e) {
    const D = this.d(e.w), c = this.punto(1, e.h), H0 = this.L[0]; H0.gesto(0, GESTO.lanza, 150, 160, 280); const a = this.donde(0), f = { k: 'seal', id: e.id, x: a.x, y: a.y - 80 * a.u, t: 0, d: 1e9, rot: 0 }; this.fx.push(f); sfx('throw'); const gy = this.donde(1).y - 2;
    await this.tw(420, t => { f.x = lerp(a.x, c.x, t); f.y = lerp(a.y - 80 * a.u, c.y, t) - Math.sin(t * Math.PI) * 34; f.rot = t * 12; }); f.rot = 0; sfx('burst'); D.fl = 300; Parts.burst('luz', c.x, c.y, 16); await this.tw(300, t => D.sc = 1 - t); await this.tw(260, t => f.y = lerp(c.y, gy, t * t)); sfx('bump'); await this.w(260);
    for (let i = 0; i < Math.max(e.ok ? 3 : 0, e.sh); i++) { sfx('shake'); await this.tw(260, t => { f.x = c.x + Math.sin(t * Math.PI * 2) * 4; f.rot = Math.sin(t * Math.PI * 2); }); await this.w(300); }
    if (e.ok) { sfx('catch'); f.ok = true; for (let i = 0; i < 12; i++) Parts.add({ x: f.x, y: f.y, vx: Math.cos(i * .52) * 60, vy: Math.sin(i * .52) * 60 - 20, d: 700, c: '#ffe880', k: 'star' }); await this.w(900); this.slots[1][e.h] = null; f.d = 0; f.t = 1; }
    else { sfx('burst'); f.d = 0; f.t = 1; Parts.burst(e.w.t[0], c.x, c.y, 22); await this.tw(200, t => D.sc = t); }
  }

  /* ---------- dibujo ---------- */
  peleador(cx, s) {
    const L = this.L[s], p = this.donde(s), sl = this.slide * (s ? 1 : -1) * View.W * .6, U = this.slots[s]; const alto = AEREAS.includes(L.p) ? 12 * p.u : 0; if (s || L.oy < -12) shadow(cx, p.x + L.ox + L.sx + sl, Math.min(p.y - 1 + alto, this.SH - 3 - L.oy) + L.oy, 30 * p.u * L.z, 6 * p.u * L.z, .34 * L.vis);
    /* aura: dos llamas de luz detrás del cuerpo */
    if (L.aura && L.auraK > 0 && !OPTS.calm) { cx.save(); cx.globalCompositeOperation = 'lighter'; L.aura.forEach((col, i) => { const im = resplandor(col, 60), w = (74 + Math.sin(Clock.t / 60 + i * 2) * 6) * p.u, h = (150 + Math.sin(Clock.t / 80 + i) * 12) * p.u * L.auraK; cx.globalAlpha = .85 * L.auraK; cx.drawImage(im, Math.round(p.x + L.ox + (i ? 11 : -11) * p.u - w / 2), Math.round(p.y + L.oy - h * .82), Math.round(w), Math.round(h)); }); cx.restore(); if (Math.random() < .5) Parts.add({ x: p.x + L.ox + (Math.random() - .5) * 60 * p.u, y: Math.min(this.SH, p.y) - Math.random() * 40, vy: -60 - Math.random() * 60, d: 420, s: 3, c: L.aura[Math.random() * 2 | 0] }); }
    else if (L.halo && !OPTS.calm && L.vis > .5) { cx.save(); cx.globalCompositeOperation = 'lighter'; L.halo.forEach((col, i) => { const im = resplandor(col, 60), w = (96 + Math.sin(Clock.t / 190 + i * 2) * 8) * p.u, h = (150 + Math.sin(Clock.t / 230 + i) * 10) * p.u; cx.globalAlpha = s ? .42 : .8; cx.drawImage(im, Math.round(p.x + L.ox + (i ? 13 : -13) * p.u - w / 2), Math.round(p.y + L.oy - h * .84), Math.round(w), Math.round(h)); }); cx.restore(); if (Math.random() < .2) Parts.add({ x: p.x + (Math.random() - .5) * 70 * p.u, y: p.y - Math.random() * 60, vy: -30 - Math.random() * 40, d: 700, s: 2, c: L.halo[Math.random() * 2 | 0] }); }
    L.dibuja(cx, p.x + sl, p.y, p.u, U, U.map(w => w && this.d(w)));
  }
  /* presentación del duelo: franjas de cine y nombre del rival */
  drawTelon(cx, W, H) {
    const t = this.telon, tr = this.o.tr, h = Math.round(H * .07 * t), y = Math.round(H * .66), C = TUNICS[tr.look.tunic]; box(0, 0, W, h, '#08060e'); box(0, H - h, W, h, '#08060e'); const x = Math.round((1 - t) * -W);
    for (let j = 0; j < 30; j++) box(x + (j >> 1) - 10, y + j, W + 20, 1, j < 2 || j > 27 ? '#f0c858' : mix(C[2], '#0c0814', .45 + j / 90)); cx.save(); cx.translate(x + W / 2, y + 5); cx.scale(2, 2); textC(fit(tr.n, W / 2 - 8), 0, -2, '#fff6dc', '#180c18'); cx.restore(); if (tr.boss) textC('Gran duelo', x + W / 2, y - 14, '#ffd870', '#180c18');
  }
  /* placa de un guerrero: nombre, vida, Ímpetu y lo que lleva en las manos */
  altoPlaca(s) { return 27 + this.slots[s].filter(Boolean).length * 12 + (s ? 0 : 2); }
  panel(s, x, y, w) {
    const F = this.F[s], g = this.b.g[s], h = this.altoPlaca(s), nm = s ? this.o.tr ? this.o.tr.n.split(',')[0] : this.o.dark ? 'Errante mayor' : 'Errante' : G.name, ix = x + 5, iw = w - 10; x = Math.round(x + this.slide * (s ? -1 : 1) * 160);
    const X = x + 5; win(x - 1, y - 3, w + 2, h + 5, this.mode !== 'msg' && !s ? 'papel' : 'noche');
    /* Ímpetu: tres rombos que se llenan */
    for (let i = 0; i < IMPETU; i++) { const q = X + iw - 6 - (IMPETU - 1 - i) * 9, on = i < F.imp, c = on ? F.imp >= IMPETU && Math.sin(Clock.t / 130) > 0 || F.brilla > 250 ? '#fff4c0' : '#ffb838' : '#3a333c'; for (let j = -3; j <= 3; j++) { const r = 3 - Math.abs(j); box(q - r, y + 7 + j, r * 2 + 1, 1, c); } }
    text(fit(nm, iw - 32), X, y + 1); const r = clamp(F.hp / F.mx, 0, 1), st = F.sta ? 23 : 0, num = s ? '' : `${Math.ceil(F.hp)}/${F.mx}`, nw = s ? 0 : textW(num) + 4; hpBar(X + st, y + 16, iw - st - nw, r, false); if (st) staTag(F.sta, X, y + 13); if (!s) textR(num, X + iw, y + 11);
    let yy = y + 24; this.slots[s].forEach((a, k) => { if (!a) return; const D = this.d(a), nv = 'Nv' + D.lv, solo = !this.slots[s][1 - k]; box(X, yy + 2, 8, 8, TYPES[a.t[0]].c); if (a.t[1]) box(X + 4, yy + 2, 4, 8, TYPES[a.t[1]].c); if (!solo) textC('DI'[k], X + 4, yy - 1, '#ffffff', '#181420'); text(fit(wName(a), iw - textW(nv) - 16), X + 11, yy - 1, '#d8ccb8', SH_D); textR(nv, X + iw, yy - 1, '#b09c7c', SH_D); if (!s) xpBar(X + 11, yy + 10, iw - 11, D.xp); yy += 12; });
  }
  /* lo que va en el suelo, bajo los pies: grietas y círculos de runas */
  drawSuelo(cx) {
    for (const f of this.fx) { const t = f.t / f.d, R = f.R;
      if (f.k === 'grieta') { const a = Math.min(1, t * 9), v = t > .6 ? 1 - (t - .6) / .4 : 1; cx.globalAlpha = v; for (let i = 0; i < 9; i++) { let an = i * .698 + rn(i, f.n) * .5, x = f.x, y = f.y; const L = f.r * (.5 + rn(i + 9, f.n) * .6) * a; for (let k = 0; k < L; k += 2) { an += (rn(k, i + f.n) - .5) * .9; x += Math.cos(an) * 2; y += Math.sin(an) * .7; const g = k < L * .4 ? 2 : 1; box(x, y, 2, g + 1, '#0c080c'); if (t < .55 && k < L * .75) box(x, y, 2, 1, t < .2 ? R[0] : t < .38 ? R[1] : R[2]); } } cx.globalAlpha = 1; }
      if (f.k === 'runa') { const v = t < .2 ? t * 5 : 1 - (t - .2) / .8, r = f.r * (.7 + Math.min(1, t * 4) * .3); cx.globalAlpha = v; for (let i = 0; i < 90; i++) { const a = i * .0698 + t * 1.6; box(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * .28, 2, 1, R[1]); if (i % 3) box(f.x + Math.cos(a) * r * .74, f.y + Math.sin(a) * r * .2, 1, 1, R[2]); if (i % 15 === 0) for (let k = 0; k < 10 * v; k++) box(f.x + Math.cos(a) * r * .87, f.y + Math.sin(a) * r * .24 - k * 2, 1, 2, k < 3 ? '#ffffff' : R[1]); } cx.globalAlpha = 1; }
    }
  }
  drawFx(cx) {
    for (const f of this.fx) {
      const t = clamp(f.t / f.d, 0, 1), R = f.R || [], x = f.x, y = f.y;
      if (f.k === 'slash' || f.k === 'giro') { const aro = f.k === 'giro', r = Math.round(f.r * (aro ? .95 : 1.05)), im = lunaFx(R, r, Math.min(9, t * 10 | 0), aro), n = im.width / 2; cx.save(); cx.translate(par(x - (aro ? 0 : f.dir * r * .42)), par(y + (aro ? 4 : r * .3 * (f.inv ? -1 : 1)))); if (f.gr) cx.rotate(f.gr); cx.scale(f.dir, f.inv ? -1 : 1); cx.drawImage(im, -n / 2, -n / 2, n, n); cx.restore(); }
      if (f.k === 'magia') { const im = magiaFx(f.T, f.n, f.g, Math.min(CUADROS_M - 1, t * CUADROS_M | 0)); cx.save(); cx.translate(par(x), par(y)); cx.scale(f.dir, 1); cx.drawImage(im, -im.px / 2, -im.py / 2); cx.restore(); }
      if (f.k === 'brillo') { const q = Math.sin(t * Math.PI) * f.r; for (let k = -q; k <= q; k++) { const g = Math.abs(k) < q * .3 ? 1 : 0; box(x + k, y - g, 1, 1 + g * 2, '#ffffff'); box(x - g, y + k, 1 + g * 2, 1, '#ffffff'); } }
      if (f.k === 'impact') { const im = choqueFx(R, f.r * 1.15, Math.min(7, t * 8 | 0)), n = im.width / 2; cx.drawImage(im, par(x) - n / 2, par(y) - n / 2, n, n); }
      /* el golpe que acaba el duelo: una línea de luz parte la pantalla */
      if (f.k === 'corte') { const l = View.W * .9 * Math.min(1, .55 + t * 6), g = 4 * (1 - t) ** 1.4, c = Math.cos(f.a), s = Math.sin(f.a); for (const [q, col] of [[2.1, R[2]], [1.4, R[1]], [.7, '#ffffff']]) { cx.fillStyle = col; cx.beginPath(); cx.moveTo(x - c * l, y - s * l); cx.lineTo(x - s * g * q, y + c * g * q); cx.lineTo(x + c * l, y + s * l); cx.lineTo(x + s * g * q, y - c * g * q); cx.fill(); } }
      /* punta: un huso de luz que atraviesa, con dos hilos */
      if (f.k === 'thrust') { const l = f.r * 2.1, a = clamp(t * 3.2, 0, 1) * l, b = clamp(t * 1.9 - .55, 0, 1) * l, gr = f.gr || 0; for (let k = b; k < a; k++) { const q = (k - b) / (a - b || 1), g = Math.sin(q ** 1.8 * 3.14) * 5 * (1 - t * .6), X = x + (k - f.r * 1.15) * f.dir, Y = y - (k - f.r * 1.15) * gr; if (g > 1) { box(X, Y - g, 1, g * 2, R[2]); box(X, Y - g * .66, 1, g * 1.32, R[1]); } box(X, Y - g * .3, 1, Math.max(1, g * .6), '#ffffff'); if (k & 3) { box(X, Y - 9 - q * 2, 1, 1, R[1]); box(X, Y + 9 + q * 2, 1, 1, R[1]); } } }
      if (f.k === 'orb') { const s = (f.r + Math.sin(f.t / 30)) * (f.e || 1); for (const [k, c] of [[1.5, R[3]], [1.15, R[2]], [.8, R[1]], [.45, '#ffffff']]) { const q = Math.round(s * k); for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); box(x - w, y + j, w * 2, 1, c); } } }
      if (f.k === 'arrow') { const an = Math.atan2(f.sube, 90), G = f.r > 9, n = G ? 40 : 18; for (let k = 0; k < n; k++) { const X = x - k * f.dir * Math.cos(an), Y = y - k * Math.sin(an), g = G ? Math.max(0, 5 - k / 8) : 0; if (g) { box(X, Y - g, 2, g * 2 + 1, R[2]); box(X, Y - g / 2, 2, g + 1, R[1]); } box(X, Y, 2, 1, k < 3 ? R[1] : G ? '#ffffff' : k > 13 ? R[2] : '#e8d0a0'); } box(x - 1, y - (G ? 3 : 1), G ? 6 : 4, G ? 7 : 3, '#ffffff'); }
      if (f.k === 'shield') { cx.strokeStyle = t < .5 ? '#ffffff' : '#90c8ff'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i <= 6; i++) cx.lineTo(Math.round(x + Math.cos(i * 1.047 + .52) * f.r * (1 + t * .2)), Math.round(y + Math.sin(i * 1.047 + .52) * f.r * (1 + t * .2))); cx.globalAlpha = 1 - t; cx.stroke(); cx.globalAlpha = 1; }
      if (f.k === 'seal') { const im = itemIcon(f.id); cx.save(); cx.translate(Math.round(x), Math.round(y)); cx.rotate(Math.round((f.rot || 0) * 2) / 2 * .4); cx.drawImage(im, -8, -8); cx.restore(); }
    }
    this.drawAro(); for (const p of this.pops) { const t = p.t / 900, y = p.y - Math.sin(Math.min(1, t * 2) * 1.57) * 16; if (t > .8 && Math.floor(p.t / 40) & 1) continue; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) textC(p.s, p.x + a, y + b, '#28202c'); textC(p.s, p.x, y, p.c); }
  }
  draw(cx) {
    const W = View.W, SH = this.SH, b = this.b, PH = View.H - SH; cx.save(); cx.beginPath(); cx.rect(0, 0, W, SH + 1); cx.clip(); if (this.shake > 0 && !OPTS.calm) cx.translate(Math.round(Math.sin(this.shake / 14) * 3), Math.round(Math.cos(this.shake / 11) * 2));
    cx.save(); { const C = this.cam; if (C.z > 1.004) { const z = C.z; cx.translate(-clamp(C.x * z - W / 2, 0, W * (z - 1)), -clamp(C.y * z - SH / 2, 0, SH * (z - 1))); cx.scale(z, z); } }
    cx.drawImage(battleBg(this.o.bg, W, SH), 0, 0);
    const p1 = this.donde(1), hc = TYPES[this.slots[1][0]?.t[0] || this.o.foe[0].t[0]].r[2]; if (!OPTS.calm) { const im = resplandor(hc, Math.round(92 * p1.u)); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (.5 + Math.sin(Clock.t / 500) * .08) * this.L[1].vis * (1 - this.slide); cx.drawImage(im, Math.round(p1.x - im.width / 4), Math.round(p1.y - 58 * p1.u - im.height / 4)); cx.restore(); }
    if (this.negro > 0) { cx.globalAlpha = this.negro; box(0, 0, W, SH, '#06040c'); cx.globalAlpha = 1; }
    this.drawSuelo(cx); this.drawJefe(cx, 0);
    /* quien viene hacia nosotros tapa al otro */
    if (this.L[1].z > 1.05) { this.peleador(cx, 0); this.peleador(cx, 1); } else { this.peleador(cx, 1); this.peleador(cx, 0); }
    Parts.draw(cx); this.drawJefe(cx, 1); this.drawFx(cx); cx.restore();
    /* rayas de fuerza que apuntan al choque */
    if (this.rayas > 0 && !OPTS.calm) { const p = this.center(this.b.g[1 - Math.max(0, this.ataca)]), n = Clock.t / 45 | 0; cx.fillStyle = '#ffffff'; for (let i = 0; i < 34; i++) { const a = i * .185 + rn(i, n) * .16, r = Math.min(W, SH * 1.6) * (.42 + rn(n, i) * .2), g = .012 + rn(i + 7, n) * .016; cx.globalAlpha = .16 + rn(i, 3 + n) * .3; cx.beginPath(); cx.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); cx.lineTo(p.x + Math.cos(a - g) * W * 1.3, p.y + Math.sin(a - g) * W * 1.3); cx.lineTo(p.x + Math.cos(a + g) * W * 1.3, p.y + Math.sin(a + g) * W * 1.3); cx.fill(); } cx.globalAlpha = 1; }
    const pw = Math.min(136, Math.round(W * (View.portrait ? .56 : W < 330 ? .47 : .4))), h0 = this.altoPlaca(0), y0 = SH - h0 - 3; const lj = this.L[0], sube = lj.vis > 0 && (Math.abs(lj.ox) > 8 || this.negro > .15 || this.ataca >= 0 || Math.abs(this.L[1].ox) > 8); /* durante el ataque las placas salen de cuadro; vuelven a tiempo para ver bajar la vida */
    this.velo = clamp((this.velo || 0) + (sube && this.ataca >= 0 && !this.rep ? .14 : -.2), 0, 1); this.velo0 = clamp((this.velo0 || 0) + (sube && this.ataca === 0 ? .14 : -.2), 0, 1); const h1 = this.altoPlaca(1) + 8, y9 = y0 + Math.round((h0 + 8) * this.velo0 ** 2); if (this.velo < 1) this.panel(1, 4 + View.sl, 4 - Math.round(h1 * this.velo ** 2), pw); if (this.velo0 < 1) this.panel(0, W - pw - 4 - View.sr, y9, pw);
    this.drawTitulo(cx); if (!this.drawAviso(cx, pw, y0) && !this.titulo && 1 - this.slide > .9 && this.velo0 < .2) { const m = modoDe(...this.slots[0]); if (m) textR(fit(m.es && this.mode !== 'msg' && Math.floor(Clock.t / 2400) & 1 ? m.es.n : m.n, pw + 20), W - 6 - View.sr, y0 - 13, '#ffe8a0', '#1c1018'); }
    if (this.flash && !OPTS.calm) { cx.globalAlpha = this.flash.t / 420; box(0, 0, W, SH, this.flash.c); cx.globalAlpha = 1; } cx.restore();
    if (this.tgt) for (const k of this.tgt.c) { const p = this.punto(1, k); zone(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, () => this.tapT(k), () => this.tgt && (this.tgt.i = this.tgt.c.indexOf(k))); if (this.tgt.c[this.tgt.i] === k) textC('▼', p.x, p.y - p.size / 2 - 12 + Math.sin(Clock.t / 120) * 2, '#f04830', '#ffffff'); }
    win(0, SH, W, PH, 'noche'); View.dentro(() => this.drawBottom(0, SH, View.W, PH));
    if (b.wild && !this.lvl && (this.mode === 'cmd' || BattleScene.auto)) { const on = BattleScene.auto, bw = conTeclas() ? 62 : 52, bx = W - bw - 5 - View.sr; buttonT(bx, 4, bw, 17, on ? 'Parar' : 'Auto', false, { c: on ? '#a04c44' : '#3c6c8c' }, 'Q'); zone(bx - 4, 0, bw + 8, 26, () => this.cambiaAuto()); }
    if (this.telon > 0) this.drawTelon(cx, W, View.H); if (this.lvl) this.drawLvl(W, SH);
  }
  tapT(k) { const T = this.tgt; if (!T) return; T.i = T.c.indexOf(k); sfx('ok'); T.res(k); }
  drawBottom(x, y, w, h) {
    const L = '#f8f8f0', S = '#16222c', tall = h > 80, back = (X, Y, W, H) => { button(X, Y, W, H, 'Volver', false, { c: '#5c6470' }); zone(X, Y, W, H, () => this.key('b')); };
    if (this.mode === 'msg') { let k = Math.floor(this.typed); wrap(this.msg, w - 24).slice(0, 5).forEach((l, i) => { text(l, 12, y + 9 + i * 14, L, S, Math.max(0, k)); k -= l.length + 1; }); return; }
    if (this.mode === 'cmd' && this.list) { if (tall) text('Tu turno: elige una acción', 12, y + 6, L, S); const t = tall ? 20 : 5; this.list.rh = Math.floor((h - t - 6) / Math.ceil(this.list.items.length / this.list.cols)); this.list.draw(5, y + t, w - 9, h - t - 5); }
    if (this.mode === 'moves' && this.list) {
      const it = this.list.items[this.list.cur], m = it.m, re = reaccionDe(this.b.g[1].sta, m), q = estima(this.b, m, this.arma, this.b.g[0].d.indexOf(this.arma)), ef = re ? [`¡${re}!`, '#ffe060'] : effLabel(this.b, this.arma, m), info = (X, Y) => { typeTag(m.t, X, Y + 1, 36); text(CAT_N[m.c], X + 40, Y, L, S); };
      if (tall) { info(10, y + 7); text(`Usos ${it.pp}/${m.pp}`, 90, y + 7, L, S); textR(`${ef[0]} ${q}`, w - 10, y + 7, ef[1], S); const d = fit(describeMove(m), w - 24); text(d, 11, y + 20, '#b8d0dc', S); this.list.rh = Math.floor((h - 58) / 2); this.list.draw(6, y + 33, w - 12, h - 58 + 2); back(w - 58, y + h - 22, 50, 16); text(m.p ? `Potencia ${m.p}${m.fx.hits ? ' por golpe' : ''}` : 'Técnica de apoyo', 11, y + h - 19, '#f0d890', S); }
      else { const bw = w - 98; this.list.rh = Math.floor((h - 10) / 2); this.list.draw(5, y + 5, bw, h - 10); const X = bw + 8; info(X, y + 6); text(`${it.pp}/${m.pp}`, X, y + 19, it.pp ? L : '#ff8870', S); text(q && `Quita ${q.slice(1)}`, X + 34, y + 19, '#f0d890', S); text(ef[0], X, y + 32, ef[1], S); }
    }
    if (this.mode === 'target' && this.tgt) { text('Elige qué arma domar', 12, y + 8, L, S); const a = this.b.g[1].d[this.tgt.c[this.tgt.i]]; text(`${wName(a)} Nv${a.lv}`, 12, y + 22, '#f0d890', S); back(w - 60, y + 6, 52, tall ? 22 : 18); }
  }
  drawLvl(W, SH) { const { up, w } = this.lvl, x = W - 122, y = SH - 104; win(x, y, 118, 100); textC(fit(wName(w), 104), x + 59, y + 6); STAT_K.forEach((k, i) => { text(STAT_N[k], x + 9, y + 19 + i * 12); textR('+' + (up.now[i] - up.old[i]), x + 82, y + 19 + i * 12, '#d85030', SH_D); textR(up.now[i], x + 109, y + 19 + i * 12); }); }
}
const pickR = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Detalles: qué ganas y qué arriesgas con lo que empuñas ---------- */
const pc_ = x => Math.round(x * 100) + '%';
function ventajas([a, b]) {
  const m = modoDe(a, b), l = [a, b].filter(Boolean), si = [], no = [];
  if (m.k === 'una') { si.push(`Golpes +${pc_((m.atq || UNA.atq) - 1)}`, `Defensa +${pc_(UNA.def * (m.g2 ? GRANDE.def : 1) - 1)}, velocidad +${pc_(UNA.vel - 1)}`, `Cubrirte frena el ${pc_(1 - UNA.cubre)} del daño`); if (m.almas > 1) { si.unshift('Cuatro almas: ningún elemento le pega de más', `Quinta forma: números hasta +${pc_(ALMAS2.atq - 1)} y crítico +${ALMAS2.cr}%`); no.push('No admite otra arma al lado'); } else if (m.almas) { si.unshift('Tus dos elementos en un arma; el combinado usa ambos', `Cuarta forma: números hasta +${pc_(ALMAS.atq - 1)} y crítico +${ALMAS.cr}%`); no.push('No admite otra arma al lado', 'Tiene las debilidades de sus dos elementos'); } if (l[0].ley) { si.unshift('Mito: ningún elemento la resiste'); no.push('Otro Mito la hiere más'); } if (m.g2) no.push('Pide las dos manos: nada más cabe'); no.push('Solo cuatro técnicas y sin alternar manos'); }
  else { si.push(`Ocho técnicas y un combinado: ${m.duo.n}`, m.d); if (m.es) si.push(`${m.es.n}: ${m.es.d.toLowerCase()}`); if (m.gem) si.push('Armas gemelas: +8% de crítico'); no.push('Sumas las debilidades de las dos', 'Los barridos te pegan +25%'); }
  const T = tiposDe(l), r = TYPE_IDS.map(t => [t, typeMult(t, T)]); if (l.some(w => w.ley)) r.push(['mito', typeMult('mito', T)]); if (l.some(w => w.fus > 1)) for (const x of r) x[1] = Math.min(1, x[1]); return { m, si, no, debil: r.filter(x => x[1] > 1).map(x => x[0]), fuerte: r.filter(x => x[1] < 1).map(x => x[0]) };
}
class EstiloScene {
  constructor(mine, foe, nom) { this.t = 0; this.l = [['Tú', mine], foe && [nom, foe]].filter(Boolean); }
  key(a) { if (a === 'b' || a === 'a' && this.l.length < 2) { sfx('back'); return this.done(); } if (this.l.length > 1) { this.t ^= 1; sfx('move'); } }
  draw(cx) {
    const W = View.W, H = View.H, d = this.l[this.t][1], v = ventajas(d), w = Math.min(W - 10, 360), x = Math.round((W - w) / 2); menuBg('Estrategia de combate', '#5c4c80', 'arsenal'); backBtn(this); let y = 20;
    if (this.l.length > 1) { pestanas(x, y, Math.min(w, 210), this.l.map(l => l[0]), this.t, i => this.t = i); y += 18; } win(x, y, w, H - y - 3); y += 6; const X = x + 10, iw = w - 20, bajo = H - 6, dos = iw > 260;
    d.filter(Boolean).forEach((a, i) => { cx.drawImage(weaponSprite(a, 24), X + i * (iw / 2), y - 2); text(fit(wName(a), iw / 2 - 30), X + 27 + i * (iw / 2), y + 4); }); y += 24; text(v.m.n, X, y, GOLD, SH_L); y += 14;
    const lista = (l, s, c, X, ww, y) => { for (const t of l) for (const [i, q] of wrap(t, ww - 10).entries()) { if (y > bajo - 12) return y; if (!i) text(s, X, y, c, SH_D); text(q, X + 10, y); y += 12; } return y; };
    if (dos) y = Math.max(lista(v.si, '+', '#78c868', X, iw * .54, y), lista(v.no, '-', '#e07858', X + iw * .56, iw * .44, y)) + 3; else y = lista(v.no, '-', '#e07858', X, iw, lista(v.si, '+', '#78c868', X, iw, y)) + 3;
    for (const [n, l] of [['Débil contra', v.debil], ['Resiste', v.fuerte]]) { if (y > bajo - 12) return; text(n, X, y, '#b0a490', SH_D); let q = X + 68; if (!l.length) text('nada', q, y); for (const t of l) { if (q + 36 > X + iw) { q = X + 68; y += 13; } typeTag(t, q, y + 1); q += 38; } y += 14; }
    if (y < bajo - 12) { text(fit(`${v.m.k === 'una' && !v.m.almas ? 'Golpe maestro' : 'Combinado'}: ${v.m.duo.n}`, iw), X, y, '#ffb838', SH_D); y += 12; const f = v.m.duo; wrap(`Cuesta ${IMPETU} de Ímpetu. Potencia ${f.p}. ${describeMove(f)}`, iw).slice(0, Math.floor((bajo - y) / 12)).forEach((l, i) => text(l, X, y + i * 12, '#b0a490', SH_D)); }
  }
}
