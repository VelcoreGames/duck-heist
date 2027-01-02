/* ============================================================
   MÓDULO 8 · MOSAICOS, OBJETOS Y EDIFICIOS (todo procedural)
   Se dibuja en pixel fino: 2 pixeles de dibujo por cada unidad del
   juego, o sea casillas de 32×32.
   Suelo: g hierba  p camino  w agua  l lava  n nieve  a ceniza
          i losa helada  x hielo resbaladizo  c piedra  k alfombra
          W madera  b puente  v vacío
   Objetos: T árbol  H hierba alta  J hierba oscura  # roca  F valla
            f flores  B arbusto  r peñasco  L farol  K pilar  m setas  q estatua
   ============================================================ */
const PAL = {
  pradera: { g: ['#b4c850', '#94b040', '#789838', '#5c7c30', '#405c28'], d: ['#dcac68', '#c89450', '#b07c40', '#885830', '#5c3820'], tree: ['#a4c44c', '#74a43c', '#4c8438', '#306434', '#1c442c'], rock: ['#d8c8a8', '#b4a080', '#8c7860', '#645044', '#40302c'], tall: ['#c4d85c', '#84b040', '#508838', '#305c30', '#1c3c28'] },
  bosque: { g: ['#8cb450', '#6c9840', '#50803c', '#3a6636', '#284a2e'], d: ['#c4a06c', '#a88454', '#8c6a44', '#664a34', '#443024'], tree: ['#7cac48', '#4c883c', '#306838', '#1e4c30', '#123428'], rock: ['#b8bca0', '#949a80', '#6e7662', '#4c5448', '#303830'], tall: ['#a0cc58', '#5c9c40', '#387438', '#205030', '#123424'] },
  volcan: { g: ['#a47c6c', '#886258', '#6e4e4a', '#543a3c', '#38282c'], d: ['#c89c7c', '#aa8066', '#8c6654', '#684842', '#46302e'], tree: ['#907068', '#6c5050', '#4c383c', '#34262c', '#1e161c'], rock: ['#b88068', '#925c50', '#6c423e', '#482c30', '#2a1a20'], tall: ['#ffc860', '#e88c40', '#b85434', '#783030', '#481e28'] },
  ruinas: { g: ['#ffffff', '#eef4fc', '#dce8f6', '#bccee6', '#90a8cc'], d: ['#d8e2ee', '#bccadc', '#9eb0ca', '#7a8eb0', '#586a90'], tree: ['#ffffff', '#d4e8f4', '#5c9c94', '#347074', '#1c4850'], rock: ['#e4eef8', '#b0c4dc', '#8098b8', '#586c94', '#38466c'], tall: ['#f8ffff', '#b8e0ec', '#78b0cc', '#4c7ca4', '#305078'] },
  bastion: { g: ['#a8c060', '#88a850', '#6c9048', '#50743e', '#385632'], d: ['#e0d4c4', '#c4b6a8', '#a4968c', '#786c6c', '#504850'], tree: ['#94bc50', '#649840', '#407838', '#285834', '#183c2c'], rock: ['#dcd6dc', '#b0aab8', '#847e90', '#5a546a', '#383448'], tall: ['#dce0f0', '#a4acc8', '#747ca0', '#4c5478', '#303450'] },
  puerto: { g: ['#c8c088', '#aca470', '#8c8858', '#686a46', '#464c38'], d: ['#e4cc98', '#ccb07c', '#ac9064', '#846c4c', '#5c4a38'], tree: ['#8cb878', '#5c9468', '#3c7058', '#285048', '#183634'], rock: ['#c4ccc8', '#98a4a8', '#6c7c88', '#485868', '#2c3a4c'], tall: ['#d4d890', '#98ac68', '#648458', '#3c5c4c', '#24403c'] },
  gruta: { g: ['#b4a490', '#948478', '#746660', '#544a4c', '#383238'], d: ['#c4b49c', '#a4947c', '#847464', '#5c5050', '#3c3438'], tree: ['#a4c44c', '#74a43c', '#4c8438', '#306434', '#1c442c'], rock: ['#a4988c', '#807670', '#5c5458', '#3e3a44', '#242230'], tall: ['#d8f0e8', '#98ccc4', '#5c9898', '#3c6870', '#28444c'] },
  raices: { g: ['#788460', '#5c6a4c', '#465440', '#323e34', '#202a28'], d: ['#98805c', '#786448', '#5c4c3a', '#42382e', '#2a2422'], tree: ['#7cac48', '#4c883c', '#306838', '#1e4c30', '#123428'], rock: ['#806850', '#64503e', '#4a3a32', '#342a28', '#1e191c'], tall: ['#b8d868', '#74a044', '#447438', '#285030', '#163424'] },
  anegado: { g: ['#8cb8b8', '#689498', '#4c747c', '#345460', '#203844'], d: ['#8cb8b8', '#689498', '#4c747c', '#345460', '#203844'], tree: ['#8cb878', '#5c9468', '#3c7058', '#285048', '#183634'], rock: ['#a8c4c4', '#7c9ca4', '#54747f', '#38505f', '#20323f'], tall: ['#88e8d8', '#48b0ac', '#2c8088', '#205864', '#143c48'] },
  canon: { g: ['#e0b080', '#c89060', '#a87048', '#805038', '#583428'], d: ['#ecc89c', '#d4a878', '#b4845c', '#8c6048', '#604034'], tree: ['#a8b070', '#7c8c54', '#586c44', '#3c4c38', '#24302a'], rock: ['#e09868', '#bc7048', '#904c38', '#64342c', '#3c2020'], tall: ['#f0dc90', '#ccac60', '#9c7c44', '#6c5034', '#443024'] },
  mina: { g: ['#ac8c70', '#8c6e58', '#6c5246', '#4e3a36', '#342624'], d: ['#bc9c78', '#9c7c5c', '#7c5f48', '#5a4438', '#3a2c28'], tree: ['#a8b070', '#7c8c54', '#586c44', '#3c4c38', '#24302a'], rock: ['#a87858', '#845a44', '#604034', '#422c28', '#281a1a'], tall: ['#ffe0a0', '#d8a860', '#a07444', '#684830', '#402c24'] },
  horno: { g: ['#9c6860', '#7c4e4c', '#5c383c', '#42282e', '#2c1a20'], d: ['#b88470', '#986454', '#744842', '#523232', '#362224'], tree: ['#907068', '#6c5050', '#4c383c', '#34262c', '#1e161c'], rock: ['#a05c50', '#783e3c', '#54282e', '#381a22', '#201016'], tall: ['#fff0a0', '#ffb448', '#e06830', '#8c3028', '#481c20'] },
  glaciar: { g: ['#dcecf8', '#b4d0e8', '#8cb0d4', '#6488b4', '#40608c'], d: ['#c8dcec', '#a0bcd8', '#7898bc', '#547498', '#385070'], tree: ['#ffffff', '#d4e8f4', '#5c9c94', '#347074', '#1c4850'], rock: ['#c4e0f4', '#8cb4d8', '#5c84b4', '#3c5c8c', '#243c64'], tall: ['#ffffff', '#c4ecfc', '#84c0e4', '#5088b8', '#305884'] },
  interior: { g: ['#e0b884', '#c89868', '#a87848', '#7c5434', '#543422'], d: ['#dcac68', '#c89450', '#b07c40', '#885830', '#5c3820'], tree: ['#a4c44c', '#74a43c', '#4c8438', '#306434', '#1c442c'], rock: ['#e4d4b8', '#c4ac8c', '#9c8068', '#6c5448', '#443230'], tall: ['#c4d85c', '#84b040', '#508838', '#305c30', '#1c3c28'] },
  santuario: { g: ['#8088b4', '#646c98', '#4e547c', '#383c60', '#242844'], d: ['#8088b4', '#646c98', '#4e547c', '#383c60', '#242844'], tree: ['#a4c44c', '#74a43c', '#4c8438', '#306434', '#1c442c'], rock: ['#a8b0dc', '#7880b0', '#565c8c', '#383c64', '#202444'], tall: ['#c4d85c', '#84b040', '#508838', '#305c30', '#1c3c28'] }
};
/* Zonas de las partes 3 y final: aquí va todo lo propio de cada una, también lo que usan el combate y la exploración
   sky: cielo del combate  luz: color de la luz  part: chispas del combate  air: partículas al caminar  vig: orilla de la pantalla
   losa: piedra labrada  noche: [luz cercana, sombra lejana]  hoyo: 1 si es bajo techo de roca */
const BIOMA = {
  cumbre: { g: ['#9ca0bc', '#7880a0', '#5a6284', '#40486a', '#2a304c'], d: ['#b4acb4', '#948c9c', '#726a80', '#544c64', '#383248'], tree: ['#90acb0', '#5c8088', '#3c5c68', '#26404c', '#142630'], rock: ['#a8a4cc', '#7c78a4', '#58547c', '#3c3a5c', '#242240'], tall: ['#fff4a0', '#d4c878', '#848c78', '#50586c', '#303850'], sky: ['#0c0c20', '#1c1c3c', '#383860', '#70689c'], luz: '#a8a8e8', part: '#d0d8ff', air: [44, -14, 46, ['#a8b8e8', '#7088c0'], 0], vig: ['rgba(120,130,220,0)', 'rgba(14,10,44,.46)'], losa: ['#b8b4cc', '#948fac', '#706a8a', '#504a68', '#343048'], noche: ['#dcdcf4', '#7c7cb0'] },
  torre: { g: ['#9ca4bc', '#788098', '#585f78', '#3e445c', '#282c40'], d: ['#c8a078', '#a07c5c', '#7c5c48', '#583e38', '#3a2828'], tree: ['#90acb0', '#5c8088', '#3c5c68', '#26404c', '#142630'], rock: ['#d09870', '#9c6c54', '#684a4c', '#443440', '#26202e'], tall: ['#ffffc0', '#f0e078', '#a8a078', '#606478', '#343a54'], sky: ['#0c0a16', '#1a1828', '#34304c', '#6c5c78'], luz: '#d8c088', part: '#fff8a0', air: [26, 2, -16, ['#fff8a0', '#a8c8ff'], 2], vig: ['rgba(255,240,160,0)', 'rgba(10,6,22,.58)'], losa: ['#a8b0c8', '#848ca8', '#626a88', '#464c68', '#2c3048'], noche: ['#f4ecd8', '#686484'], hoyo: 1 },
  capilla: { g: ['#f4ead0', '#d8c8a8', '#b4a488', '#88796a', '#5c504c'], d: ['#f0dcb0', '#d4bc90', '#b09870', '#847054', '#5a4a40'], tree: ['#94bc50', '#649840', '#407838', '#285834', '#183c2c'], rock: ['#fff4dc', '#d8c8b0', '#a8988c', '#74686c', '#443c48'], tall: ['#ffffff', '#f4e4a8', '#ccb070', '#907850', '#5c4c3c'], sky: ['#181428', '#3c3048', '#7c6460', '#e0c088'], luz: '#f4dca0', part: '#fff4c0', air: [30, 1, -5, ['#fff8d8', '#ffe0a0'], 2], vig: ['rgba(255,240,190,.05)', 'rgba(40,20,40,.44)'], losa: ['#fff8e4', '#e4d6bc', '#c4b49c', '#96887c', '#64585c'], noche: ['#fff8e4', '#988894'] },
  umbria: { g: ['#8c8498', '#6c6480', '#504a66', '#38344c', '#242034'], d: ['#a094a0', '#7c7084', '#5c5268', '#40384e', '#2a2436'], tree: ['#786888', '#584a6c', '#3e3452', '#2a223c', '#181226'], rock: ['#9c90a8', '#746884', '#524864', '#383048', '#201a2c'], tall: ['#e0c8f8', '#a080c8', '#685090', '#443464', '#2a2040'], sky: ['#08060e', '#161024', '#2c2040', '#5c4470'], luz: '#9880c8', part: '#c8a0ff', air: [26, 5, -3, ['#b890ff', '#7858b8'], 2], vig: ['rgba(90,60,140,0)', 'rgba(8,2,20,.6)'], losa: ['#a8a0b4', '#847c94', '#625a74', '#464058', '#2c2838'], noche: ['#dcd0f0', '#645c8c'] },
  cripta: { g: ['#8c8890', '#6c6874', '#504c5a', '#383542', '#24222e'], d: ['#9c8c84', '#786a68', '#5a4e50', '#3e363c', '#282228'], tree: ['#786888', '#584a6c', '#3e3452', '#2a223c', '#181226'], rock: ['#948ca4', '#6c647e', '#4a4460', '#322c44', '#1c1828'], tall: ['#f0e0ff', '#b898d8', '#705898', '#443464', '#281e40'], sky: ['#060408', '#100c18', '#221a30', '#44345c'], luz: '#8870c0', part: '#d0b0ff', air: [22, 0, -7, ['#c0a0ff', '#8060c0'], 2], vig: ['rgba(60,40,100,0)', 'rgba(4,0,14,.68)'], losa: ['#98909c', '#756e7e', '#565062', '#3c384a', '#262330'], noche: ['#f0e0e8', '#4c4468'], hoyo: 1 },
  ciudad: { g: ['#94888c', '#746a72', '#564e5a', '#3c3642', '#26222c'], d: ['#b09080', '#8c7068', '#685250', '#483a3e', '#2e262c'], tree: ['#907068', '#6c5050', '#4c383c', '#34262c', '#1e161c'], rock: ['#b0988c', '#84706c', '#5c4e54', '#403640', '#241e28'], tall: ['#ffc070', '#c87c44', '#7c4c3c', '#4c343c', '#2e2230'], sky: ['#100c14', '#2c1a20', '#64302c', '#d87840'], luz: '#e89058', part: '#ffb060', air: [34, 4, -20, ['#ffb060', '#c8a8a0', '#ff7838'], 0], vig: ['rgba(255,140,60,.05)', 'rgba(24,8,14,.5)'], losa: ['#a89ca0', '#847a82', '#625a66', '#46404c', '#2c2832'], noche: ['#f8dcc8', '#806474'] },
  primera: { g: ['#847888', '#5c5264', '#40384a', '#2a2434', '#181420'], d: ['#d0a868', '#9c7848', '#6c5038', '#44322c', '#282024'], tree: ['#907068', '#6c5050', '#4c383c', '#34262c', '#1e161c'], rock: ['#786c80', '#544a60', '#3a3346', '#262030', '#14101c'], tall: ['#fff0a0', '#ffb448', '#e06830', '#8c3028', '#481c20'], sky: ['#040206', '#140a12', '#401a18', '#c86828'], luz: '#f0a050', part: '#ffd070', air: [40, 2, -24, ['#ffd070', '#ff8838', '#c8a0ff'], 0], vig: ['rgba(255,170,70,.05)', 'rgba(8,0,8,.64)'], losa: ['#8c7c88', '#665a68', '#483e4c', '#302936', '#1c1822'], noche: ['#ffe4c0', '#58465c'], hoyo: 1 }
};
for (const z in BIOMA) { const { g, d, tree, rock, tall } = BIOMA[z]; PAL[z] = { g, d, tree, rock, tall }; }
/* Zaah está enfermo mientras Vhorr siga en pie (ver módulo 36) */
const EN_GUERRA = () => !G?.flags?.fin;
/* apaga un color: le quita vida (s) y lo lleva hacia un tono de ceniza (k) */
const marchita = (c, s, k = 0, t = '#2c2834') => { const [r, g, b] = rgb(c), l = Math.round(r * .3 + g * .55 + b * .15); return mix(mix(c, hex([l, l, l]), s), t, k); };
/* mundo sobrio: se quita color y luz a la paleta de cada zona */
const apaga = (h, s = .66, l = .84) => { const p = rgb(h), g = p[0] * .3 + p[1] * .59 + p[2] * .11; return hex(p.map((v, i) => clamp((g + (v - g) * s) * l + [2, 0, 5][i], 0, 255))); };
for (const z in PAL) for (const q in PAL[z]) PAL[z][q] = PAL[z][q].map(c => apaga(c));
/* dos juegos de paleta: el de siempre, que vuelve con la paz, y el marchito de la guerra */
const PAL_PAZ = Object.fromEntries(Object.entries(PAL).map(([z, q]) => [z, { ...q }])), PAL_MAL = Object.fromEntries(Object.entries(PAL).map(([z, q]) => [z, { ...q }]));
for (const [z, s, k] of [['pradera', .46, .12], ['bosque', .38, .14], ['puerto', .36, .12], ['bastion', .28, .1]]) for (const q of ['g', 'd', 'tree', 'tall']) PAL_MAL[z][q] = PAL_MAL[z][q].map(c => marchita(c, q === 'd' ? s * .8 : s, k));
const AGUA = ['#c8f4ec', '#7cd0cc', '#4ca8b4', '#34809c', '#245c80'], AGUA_MALA = ['#a8bcb8', '#6c8c8c', '#4c6c74', '#385260', '#283a4c'], TRONCO = ['#c08c58', '#946238', '#6c4428', '#48291c', '#2c1814'], TRONCO_MALO = TRONCO.map(c => marchita(c, .5, .16));
const MADERA = ['#dca468', '#b87c48', '#905a34', '#643c26', '#40241a'], PIEDRA = ['#d4d0cc', '#b0aaa8', '#8a8488', '#625c66', '#403a48'], TINTA = '#2c1a1c';
const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
const par = v => Math.round(v * 2) / 2;                      // a la rejilla fina
/* Rayos y destellos libres: se dibujan aparte en pixel fino para que no salgan lisos */
let _gr = null;
function grueso(cx, fn) {
  const w = View.W * 2, h = View.H * 2; if (!_gr || _gr.width !== w || _gr.height !== h) { _gr = mk(w, h); _gr.hd = 1; }
  const g = _gr.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(2, 0, 0, 2, 0, 0); g.globalAlpha = 1; fn(g); cx.drawImage(_gr, 0, 0);
}

/* ---------- Ruido y pincel fino ---------- */
const _rn = (() => { const R = mulberry(90210), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = R(); return a; })();
const rn = (x, y) => _rn[(y & 255) << 8 | x & 255];
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = rn(X, Y), q = rn(X + 1, Y), r = rn(X, Y + 1), s = rn(X + 1, Y + 1); return p + (q - p) * u + (r - p + (p - q - r + s) * u) * v; };
const _u = {}; const u32 = h => _u[h] ??= (() => { const p = rgb(h); return (255 << 24 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; })();
const tono = (c, k) => { const f = v => v * k > 255 ? 255 : v * k | 0; return ((c & 0xff000000) | f(c >> 16 & 255) << 16 | f(c >> 8 & 255) << 8 | f(c & 255)) >>> 0; };
class Pin {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = typeof c === 'string' ? u32(c) : c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { c = typeof c === 'string' ? u32(c) : c; for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y | 0) + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x | 0) + w); i++) this.d[j * this.w + i] = c; }
  /* relleno por función: fn(x,y) devuelve color o nada */
  area(x, y, w, h, fn) { for (let j = Math.max(0, y | 0); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, x + w); i++) { const c = fn(i, j); if (c) this.set(i, j, c); } }
  oscuro(x, y, k = .7) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.d[i]) this.d[i] = tono(this.d[i], k); }
  line(x0, y0, x1, y1, c, g = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); this.rect(x - (g >> 1), y - (g >> 1), g, g, typeof c === 'function' ? c(i / n) : c); } }
  /* copa, piedra o nube: volumen con luz arriba a la izquierda, textura y contorno propio */
  bola(cx, cy, rx, ry, P, o = {}) {
    const { tex = .5, rough = .1, line = P[4], s = 0, luz = 0, cel = 2, lob = 5 } = o, L = line && u32(line), C = P.map(u32), m = Math.min(rx, ry);
    for (let y = Math.max(0, Math.floor(cy - ry * 1.25)); y <= Math.min(this.h - 1, cy + ry * 1.25); y++) for (let x = Math.max(0, Math.floor(cx - rx * 1.25)); x <= Math.min(this.w - 1, cx + rx * 1.25); x++) {
      const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = Math.hypot(dx, dy); if (d > 1.25) continue;
      const a = Math.atan2(dy, dx) / 6.2832 + .5, e = 1 + rough * (Math.abs(Math.sin(a * 3.1416 * lob + s)) * 1.3 - .75 + (rn(a * m * 3 + s * 7 | 0, 40 + s) - .5) * .5); if (d > e) continue;
      if (L && d > e - 1.25 / m) { this.d[y * this.w + x] = L; continue; }
      const f = y >> 1, h = cel === 2 ? rn((x + (f & 1)) >> 1, f + s * 13) * .65 + rn(x, y) * .35 : vn(x / cel + s * 9, y / cel), z = -dx * .5 - dy * .78 + luz + (h - .5) * tex * 1.7;
      this.d[y * this.w + x] = C[z > .66 ? 0 : z > .2 ? 1 : z > -.26 ? 2 : z > -.68 ? 3 : 4];
    }
  }
  outline(c = TINTA) { c = u32(c); const a = [], W = this.w; for (let y = 0; y < this.h; y++) for (let x = 0; x < W; x++) if (!this.d[y * W + x] && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) a.push(y * W + x); for (const i of a) this.d[i] = c; }
  canvas() { const c = mk(this.w, this.h), x = c.getContext('2d'), im = x.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); x.putImageData(im, 0, 0); c.hd = 1; return c; }
}
/* Tablas de madera con veta */
function tablas(P, x, y, w, h, R = MADERA, paso = 7, vert = false) { P.area(x, y, w, h, (i, j) => { const a = vert ? i - x : j - y, b = vert ? j : i, t = Math.floor(a / paso), q = a % paso, n = rn(b + t * 37 >> 3, t * 5 + a), v = rn(t, 77); return q === paso - 1 ? R[3] : q === 0 ? R[0] : n > .82 ? R[2] : n < .1 ? R[0] : v > .6 ? mix(R[1], R[2], .35) : R[1]; }); }
/* Piedras irregulares (celdas); devuelve tono según el lugar dentro de cada piedra */
function laja(x, y, sx, sy, R, s = 0) {
  const X = Math.floor(x / sx), Y = Math.floor(y / sy); let a = 99, b = 99, ox = 0, oy = 0, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = X + i, v = Y + j, dx = x / sx - u - .2 - rn(u + s, v) * .6, dy = y / sy - v - .2 - rn(u, v + s + 90) * .6, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; ox = dx; oy = dy; id = rn(u + 9, v + 31); } else if (d < b) b = d; }
  const e = (b - a) * Math.min(sx, sy); if (e < 1.5) return R[4]; if (e < 3) return -ox - oy > .1 ? R[0] : R[3]; const z = -ox * .5 - oy * .8 + (id - .5) * .7 + (rn(x, y) - .5) * .35; return z > .38 ? R[0] : z > -.12 ? R[1] : R[2];
}
/* Relieve automático para piezas hechas con Raster: filo de luz, filo de sombra y grano */
function relieve(R, g = .1) {
  const w = R.w, h = R.h, o = R.d.slice(), al = (x, y) => x >= 0 && y >= 0 && x < w && y < h && o[(y * w + x) * 4 + 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!al(x, y)) continue; const i = (y * w + x) * 4; let k = 1; if (!al(x - 1, y) || !al(x, y - 1)) k = 1.22; else if (!al(x + 1, y) || !al(x, y + 1)) k = .7; else if (!al(x + 2, y + 1) || !al(x + 1, y + 2)) k = .84; const n = rn(x >> 1, y); if (n > .86) k *= 1 + g; else if (n < .14) k *= 1 - g; for (let q = 0; q < 3; q++) R.d[i + q] = Math.min(255, o[i + q] * k + (k > 1 ? 6 : 0)); }
  return R;
}
/* Desgaste para construcciones hechas con rectángulos: grano, manchas, humedad abajo */
function patina(c, musgo) {
  const x = c.getContext('2d'), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4; if (d[q + 3] < 200) continue; const l = d[q] + d[q + 1] + d[q + 2]; if (l < 170) continue; const v = vn(i / 9, j / 6) * .6 + rn(i, j) * .4; let k = v > .72 ? 1.1 : v < .3 ? .86 : 1; if (rn(i >> 1, j) > .97) k = .72; for (let z = 0; z < 3; z++) d[q + z] = Math.min(255, d[q + z] * k); if (musgo && vn(i / 7, j / 7 + 40) + j / h * .35 > .98 && rn(i, j) > .25) { const m = rgb(rn(i, j) > .6 ? musgo[1] : musgo[2]); for (let z = 0; z < 3; z++) d[q + z] = d[q + z] * .25 + m[z] * .75; } }
  x.putImageData(im, 0, 0);
}
/* Raster en pixel fino con las medidas de siempre */
class RasterF extends Raster {
  constructor(w, h) { super(w * 2, h * 2); this.f = 1; }
  grp(x, y, deg, k = 1) { return super.grp(x * 2, y * 2, deg, k * 2); }
  canvas() { const c = super.canvas(); c.hd = 1; return c; }
}

const Tiles = {
  cache: {},
  /* cambia de paleta al entrar o salir de la guerra; lo ya pintado se vuelve a pintar */
  temporada() { const malo = EN_GUERRA(); if (this.malo === malo) return; this.malo = malo; Object.assign(PAL, malo ? PAL_MAL : PAL_PAZ); this.cache = {}; this.suelos = []; },
  get(k, w, h, fn) { if (this.cache[k]) return this.cache[k]; const c = mk(w, h); fn(c.getContext('2d'), c); return this.cache[k] = c; },
  /* lienzo fino con las medidas de siempre */
  hd(k, w, h, fn) { if (this.cache[k]) return this.cache[k]; const c = mk(w * 2, h * 2), x = c.getContext('2d'); c.hd = 1; x.scale(2, 2); fn(x, c); return this.cache[k] = c; },
  fino(k, w, h, fn) { if (this.cache[k]) return this.cache[k]; const P = new Pin(w * 2, h * 2); fn(P); return this.cache[k] = P.canvas(); },
  /* solo se guardan los tres últimos suelos: son lienzos grandes */
  suelos: [], suelo(m) { let s = this.suelos.find(q => q[0] === m.id); if (!s) { s = [m.id, this.paint(m)]; this.suelos.push(s); if (this.suelos.length > 3) this.suelos.shift(); } return s[1]; },

  /* ---------- suelo ---------- */
  paint(map) {
    const W = map.w * 32, H = map.h * 32, P = new Pin(W, H), D = P.d, C = PAL[map.biome], G = C.g.map(u32), T = C.d.map(u32), nieve = map.biome === 'ruinas', ceniza = map.biome === 'volcan', at = (x, y) => map.g[y < 0 ? 0 : y >= map.h ? map.h - 1 : y][x < 0 ? 0 : x >= map.w ? map.w - 1 : x];
    const libre = new Uint8Array(W * H);                    // 1 = suelo vivo, admite matas
    if (!map.indoor) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = rn(x, y), v = vn(x / 38, y / 30) * .62 + vn(x / 9 + 60, y / 7) * .3 + r * .08, i = y * W + x;
      if (!nieve && vn(x / 44 + 90, y / 34 + 20) * .72 + vn(x / 7, y / 6 + 30) * .28 > .765) { D[i] = r > .93 ? T[1] : r < .06 ? T[3] : ceniza ? T[3] : T[2]; continue; }
      D[i] = G[v > .7 ? 1 : v > .4 ? 2 : 3]; libre[i] = 1; if (nieve) { D[i] = G[v > .62 ? 0 : v > .34 ? 1 : 2]; if (r > .994) D[i] = G[3]; } if (ceniza && r > .985) D[i] = G[4];
    }
    /* terrenos de borde orgánico: se suaviza la pertenencia de cada casilla y se le suma ruido */
    const same = (a, b) => a === b || (a === 'p' && 'bcik'.includes(b)) || ('wl'.includes(a) && b === 'b') || (a === 'w' && b === 'x' && !nieve);
    for (const t of ['p', 'x', 'w', 'l']) {
      const M = map.g.map(f => f.map(c => same(t, c) ? 1 : 0)); if (!map.g.some(f => f.includes(t))) continue; const mt = (x, y) => M[y < 0 ? 0 : y >= map.h ? map.h - 1 : y][x < 0 ? 0 : x >= map.w ? map.w - 1 : x];
      const K = t === 'p' ? T : (t === 'w' ? (EN_GUERRA() ? AGUA_MALA : AGUA) : t === 'l' ? ['#fff0a0', '#ffc048', '#f47c28', '#d04820', '#8c2420'] : ['#ffffff', '#dcf4ff', '#b4def4', '#88bce0', '#6498c8']).map(u32), B = C.rock.map(u32), liq = t === 'w' || t === 'l';
      for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
        let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += mt(tx + i, ty + j); if (!n) continue;
        for (let y = ty * 32; y < ty * 32 + 32; y++) for (let x = tx * 32; x < tx * 32 + 32; x++) {
          const a = (x + .5) / 32 - .5, b = (y + .5) / 32 - .5, X = Math.floor(a), Y = Math.floor(b), u = a - X, v = b - Y, r = rn(x, y);
          const f0 = (mt(X, Y) * (1 - u) + mt(X + 1, Y) * u) * (1 - v) + (mt(X, Y + 1) * (1 - u) + mt(X + 1, Y + 1) * u) * v, f = f0 + (vn(x / 11, y / 11 + 50) - .5) * (liq ? .16 : .3) + (vn(x / 3, y / 3) - .5) * (t === 'p' ? .12 : .04), i = y * W + x;
          const lim = liq ? .44 : .5; if (f < lim - .05) continue; libre[i] = 0;
          if (t === 'p') { if (f < lim) { D[i] = G[f < lim - .02 ? 3 : 4]; continue; } const q = vn(x / 26 + 9, y / 16) * .6 + vn(x / 6, y / 4 + 70) * .4; D[i] = f < lim + .05 ? T[3] : f < lim + .1 && r > .4 ? T[2] : r > .985 ? T[3] : r < .012 ? T[0] : q > .62 ? T[0] : q > .36 ? T[1] : T[2]; continue; }
          if (t === 'x') { D[i] = f < lim ? K[4] : f < lim + .05 ? K[0] : ((x + y * .8 + vn(x / 20, y / 20) * 16) % 58 < 3) ? K[0] : ((x + y * .8) % 97 < 2) ? K[3] : vn(x / 24, y / 18) > .6 ? K[1] : K[2]; continue; }
          const n2 = mt(tx, ty - 1), top = !n2 && y - ty * 32 < 20;    // orilla norte: talud en sombra
          if (f < lim) { D[i] = B[f < lim - .025 ? 3 : 4]; continue; } if (f < lim + .05) { D[i] = top ? B[4] : r > .5 ? B[2] : B[3]; continue; } if (top && f < lim + .2) { D[i] = r > .8 ? B[2] : f < lim + .16 ? B[3] : B[4]; continue; }
          const s = f - (top ? .16 : 0); if (s < lim + .09) { D[i] = K[0]; continue; } const w = vn(x / 13 + 7, y / 6 + vn(x / 20, y / 20) * 3), w2 = vn(x / 22, y / 15 + 33);
          D[i] = s < lim + .14 ? K[1] : Math.abs(w - .5) < .028 ? K[t === 'l' ? 0 : 1] : t === 'l' ? (w2 > .62 ? K[4] : w > .55 ? K[1] : w > .35 ? K[2] : K[3]) : f0 > .93 && w2 > .45 ? K[4] : w2 > .5 ? K[3] : K[2];
        }
      }
      if (liq) for (let y = 6; y < H - 6; y += 9) for (let x = 6; x < W - 6; x += 11) {    // piedras de la orilla
        const X = x + (rn(x, y) * 8 | 0), Y = y + (rn(y, x) * 6 | 0), a = X / 32 - .5, b = Y / 32 - .5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, f = (mt(i, j) * (1 - u) + mt(i + 1, j) * u) * (1 - v) + (mt(i, j + 1) * (1 - u) + mt(i + 1, j + 1) * u) * v;
        if (f > .34 && f < .5 && rn(X, Y) > .28) { const z = 4 + rn(X + 5, Y) * 4.5; for (let q = 0; q < z * 1.6; q++) for (let p = -z; p < z; p++) if (q < 3) P.oscuro(X + p + 2, Y + z * .7 + q, .8); P.bola(X, Y, z, z * .78, t === 'l' ? C.rock : nieve ? C.rock : PIEDRA, { tex: .3, rough: .12, s: X & 7, cel: 3, lob: 3, line: t === 'l' ? '#241418' : '#40343c' }); }
      }
    }
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { const g = map.g[y][x]; if ('vciWkb'.includes(g) || map.indoor) this.losa(P, map, x, y, g, at, libre); }
    if (!map.indoor) this.matas(P, map, libre, G, C);
    this.sombras(P, map);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.o[y][x] === '#') this.cliff(P, map, x, y);
    return P.canvas();
  },
  /* suelos construidos: siguen la casilla */
  losa(P, map, tx, ty, g, at, libre) {
    const X = tx * 32, Y = ty * 32, C = PAL[map.biome], me = (i, j) => at(tx + i, ty + j) === g; if ('gnapwlx'.includes(g)) return; for (let j = 0; j < 32; j++) libre.fill(0, (Y + j) * P.w + X, (Y + j) * P.w + X + 32);
    if (g === 'v') return P.area(X, Y, 32, 32, (x, y) => rn(x, y) > .994 ? '#6070b0' : map.biome === 'santuario' ? vn(x / 20, y / 20) > .6 ? '#181c3c' : '#12142c' : '#181420');
    if (g === 'c') { const S = BIOMA[map.biome]?.losa || (map.biome === 'bastion' ? ['#dcd4d8', '#c0b6c0', '#a298a8', '#7c7288', '#5c5268'] : ['#d8ccc0', '#bcaea4', '#9c8e88', '#74686a', '#54484e']), e = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(d => !'ckb'.includes(at(tx + d[0], ty + d[1]))); P.area(X, Y, 32, 32, (x, y) => { const i = x - X, j = y - Y, d = Math.min(e[0] ? i : 99, e[1] ? 31 - i : 99, e[2] ? j : 99, e[3] ? 31 - j : 99); if (d < vn(x / 7, y / 7) * 9) return 0; const c = laja(x, y, 15, 11, S, 3); return c === S[4] && vn(x / 12, y / 12) > .6 && map.biome !== 'volcan' ? C.g[3] : c; }); return; }
    if (g === 'i') { const S = BIOMA[map.biome]?.losa || (map.biome === 'santuario' ? C.g : ['#ecf6fc', '#cce0f0', '#a8c4de', '#7c9cc4', '#587aa8']); P.area(X, Y, 32, 32, (x, y) => { const j = y & 15, o = (y >> 4) & 1, i = (x + o * 16) & 31, n = vn(x / 8, y / 6) * .7 + rn(x, y) * .3; return j === 15 || i === 31 ? S[4] : j === 0 || i === 0 ? S[0] : j === 14 || i === 30 ? S[3] : rn((x + o * 16) >> 5, y >> 4) > .82 && Math.abs((i - 8) - j + (rn(j, 5) * 3 | 0)) < 1 ? S[4] : n > .68 ? S[1] : n < .3 ? S[3] : S[2]; }); return; }
    if (g === 'W') { P.area(X, Y, 32, 32, (x, y) => { const t = y >> 3, q = y & 7, e = (x + t * 41) % 74, n = rn(x + t * 29 >> 2, y); return q === 7 ? '#6c4228' : e === 0 ? '#6c4228' : (e === 3 || e === 71) && q === 3 ? '#50301e' : q === 0 ? '#dca870' : n > .85 ? '#b07c4c' : n < .1 ? '#d8a068' : rn(((x + t * 41) / 74 | 0) + t * 3, 8) > .5 ? '#c48c58' : '#ba8250'; }); return; }
    if (g === 'k') { const e = [me(-1, 0), me(1, 0), me(0, -1), me(0, 1)]; P.area(X, Y, 32, 32, (x, y) => { const i = x - X, j = y - Y, d = Math.min(e[0] ? 99 : i, e[1] ? 99 : 31 - i, e[2] ? 99 : j, e[3] ? 99 : 31 - j), m = Math.abs((x & 15) - 8) + Math.abs((y & 15) - 8); return d === 0 ? '#6c1c2c' : d < 3 ? (d === 1 ? '#ffdc78' : '#d49c34') : d === 3 ? '#6c1c2c' : d === 6 ? '#dc9040' : m < 2 ? '#f0b850' : m === 5 ? '#d85058' : (x + y & 3) === 0 ? '#8c2438' : rn(x, y) > .8 ? '#ac3044' : '#9c2a3e'; }); return; }
    if (g === 'b') { const v = (me(0, -1) || me(0, 1)) && !(me(-1, 0) || me(1, 0)); tablas(P, X, Y, 32, 32, MADERA, 8, !v); const L = v ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]; L.forEach(([a, b], k) => { if (me(a, b)) return; const x = v ? X + k * 27 : X, y = v ? Y : Y + k * 25; P.rect(x, y, v ? 5 : 32, v ? 32 : 7, TINTA); P.rect(x + (v ? 1 : 0), y + (v ? 0 : 1), v ? 3 : 32, v ? 32 : 4, MADERA[1]); P.rect(x + (v ? 1 : 0), y + (v ? 0 : 1), v ? 1 : 32, v ? 32 : 1, MADERA[0]); for (let q = 4; q < 32; q += 14) P.rect(v ? x : x + q, v ? y + q : y - 2, 5, v ? 4 : 10, MADERA[3]); }); }
  },
  /* matas, tréboles, piedritas y florecitas sueltas */
  matas(P, map, libre, G, C) {
    const W = P.w, H = P.h, ok = (x, y) => x > 0 && y > 0 && x < W && y < H && libre[y * W + x], nieve = map.biome === 'ruinas', R = mulberry(W * 3 + H);
    for (let y = 4; y < H - 4; y += 11) for (let x = 4; x < W - 6; x += 13) {
      const X = x + R() * 12 | 0, Y = y + R() * 9 | 0, k = R(); if (!ok(X, Y) || !ok(X + 4, Y)) continue; const denso = vn(X / 50 + 14, Y / 40) > .5;
      if (k < (denso ? .55 : .22)) { const n = 3 + (R() * 4 | 0), a = nieve ? C.d[2] : null; for (let i = 0; i < n; i++) { const h = 3 + (R() * 5 | 0), q = X + i * 2, b = R() * 3 - 1.5; for (let j = 0; j < h; j++) P.set(q + b * (j / h) * (j / h) * 2, Y - j, a || (j > h - 2 ? G[0] : j > h * .4 ? G[1] : G[4])); P.set(q + 1, Y, a || G[4]); P.set(q + 1, Y - 1, a || G[3]); } }
      else if (k < .62) { P.rect(X, Y, 2, 1, G[k > .59 ? 4 : 1]); P.set(X + 1, Y - 1, G[k > .59 ? 4 : 0]); P.set(X + 3, Y + 2, G[k > .59 ? 3 : 1]); }
      else if (k > .965) P.bola(X, Y, 2.5 + R() * 2.5, 2 + R() * 1.6, C.rock, { tex: .2, rough: .05, s: X & 7, cel: 3 });
      else if (k > .945 && (map.biome === 'pradera' || map.biome === 'bastion')) { const f = ['#fff8e0', '#f8d850', '#f0a0b8'][X % 3]; P.set(X, Y - 1, f); P.set(X - 1, Y, f); P.set(X + 1, Y, f); P.set(X, Y + 1, f); P.set(X, Y, '#e09030'); P.set(X, Y + 2, G[4]); }
      else if (k > .93 && map.biome === 'bosque') { P.line(X, Y, X + 8, Y + (R() * 5 - 2 | 0), C.d[3]); P.line(X + 4, Y, X + 6, Y - 4, C.d[4]); }
    }
  },
  /* sombra que echan árboles, casas y peñas; se junta en una máscara para no encimar */
  sombras(P, map) {
    const W = P.w, H = P.h, S = new Uint8Array(W * H), el = (cx, cy, rx, ry) => { for (let y = Math.max(0, cy - ry | 0); y < Math.min(H, cy + ry); y++) for (let x = Math.max(0, cx - rx | 0); x < Math.min(W, cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + (rn(x >> 1, y >> 1) - .5) * .16) S[y * W + x] = 1; }, re = (x0, y0, w, h) => { for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) S[y * W + x] = 1; };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { const o = map.o[y][x], X = x * 32 + 16, Y = y * 32; if (o === 'T') el(X + 6, Y + 26, map.biome === 'ruinas' ? 26 : 34, 14); if (o === 'B' || o === 'r') el(X + 3, Y + 27, 18, 7); if (o === 'K' || o === 'q') el(X + 6, Y + 28, 20, 8); if (o === 'L') el(X + 3, Y + 29, 9, 4); if (o === 'F') re(x * 32, Y + 29, 32, 5); if (o === '#' && map.o[y + 1]?.[x] !== '#') re(x * 32 + 2, Y + 32, 34, map.indoor ? 8 : 12); if (o === '#' && map.o[y][x + 1] !== '#' && !map.indoor) re(X + 16, Y + 6, 7, 32); }
    for (const q of map.props) { if (q.si) continue; re(q.x * 32 + 6, (q.y + q.h) * 32 - 4, q.w * 32 + 6, 16); re((q.x + q.w) * 32 - 2, q.y * 32 + 60, 16, q.h * 32 - 58); } for (const e of map.ents) if (!['warp', 'npc', 'trainer', 'guard', 'freeze', 'brillo', 'gate'].includes(e.k)) el(e.x * 32 + 19, e.y * 32 + 28, 18, 6);
    for (let i = 0; i < S.length; i++) if (S[i]) P.d[i] = tono(P.d[i], .66);
  },
  cliff(P, map, tx, ty) {
    const R = PAL[map.biome].rock, X = tx * 32, Y = ty * 32, is = (i, j) => { const a = tx + i, b = ty + j; return a < 0 || b < 0 || a >= map.w || b >= map.h || map.o[b][a] === '#'; }, pared = map.biome === 'interior', sant = map.biome === 'santuario', G = PAL[map.biome].g, l = !is(-1, 0), r = !is(1, 0), a = !is(0, -1), nieve = map.biome === 'ruinas', verde = map.biome === 'pradera' || map.biome === 'bosque';
    if (!is(0, 1)) P.area(X, Y, 32, 32, (x, y) => {
      const i = x - X, j = y - Y;
      if (pared) { if (j > 27) return j === 28 ? '#a87048' : j === 31 ? TINTA : '#7c4c30'; if (j < 4) return j === 3 ? '#50301e' : j === 0 ? '#c89058' : '#90603c'; if (tx % 3 === 0 && i < 6) return i === 0 || i === 5 ? '#50301e' : i === 1 ? '#c89058' : '#94643e'; const n = vn(x / 9, y / 7) * .7 + rn(x, y) * .3; return j < 9 ? '#b89c7c' : n > .7 ? '#ecdcbc' : n < .28 ? '#ccb490' : '#e0cca8'; }
      if (sant) { const o = (y >> 3) & 1, q = (x + o * 8) & 15, w = y & 7; return j > 29 ? R[4] : w === 7 || q === 15 ? R[4] : w === 0 ? R[0] : q === 0 ? R[1] : rn(x, y) > .85 ? R[1] : R[2]; }
      if ((l && i < 2) || (r && i > 29)) return R[4]; const lip = 5 + vn(x / 5, ty) * 6; if (j < lip) return j > lip - 2 ? (verde ? G[4] : R[3]) : verde ? (rn(x >> 1, y >> 1) > .6 ? G[1] : G[2]) : nieve ? R[0] : R[rn(x >> 1, y) > .5 ? 0 : 1];
      const c = laja(x, y, 13, 17, R, 7), k = R.indexOf(c); return j > 28 ? R[4] : R[Math.min(4, k + (j > 21 ? 1 : 0) + (r && i > 24 ? 1 : 0) + (j < lip + 3 ? 1 : 0))];
    }); else P.area(X, Y, 32, 32, (x, y) => {
      const i = x - X, j = y - Y; if (pared) return j > 29 || (l && i < 2) || (r && i > 29) ? '#1c1216' : '#30202a'; if (sant) return rn(x >> 1, y >> 1) > .92 ? R[3] : R[4];
      if ((l && i < 2) || (r && i > 29) || (a && j < 2)) return R[4]; if ((l && i < 5) || (a && j < 5)) return verde ? G[1] : R[0]; if (r && i > 26) return verde ? G[3] : R[2];
      if (!verde && !['volcan', 'gruta', 'raices', 'canon', 'mina', 'horno', 'cumbre', 'umbria'].includes(map.biome) && !BIOMA[map.biome]?.hoyo) { const c = laja(x, y, 26, 19, R, 5); return c === R[4] ? R[3] : c === R[2] ? R[1] : c; } const v = vn(x / 15, y / 11) * .65 + vn(x / 4, y / 4) * .25 + rn(x, y) * .1; if (verde) return v > .62 ? G[2] : v > .36 ? G[3] : v > .3 ? R[2] : R[3]; return Math.abs(vn(x / 17 + 5, y / 17) - .5) < .02 ? R[4] : v > .64 ? R[0] : v > .42 ? R[1] : R[2];
    });
  },
  liquid(kind, f) {
    return this.fino('liq' + kind + f, 16, 16, P => {
      const a = kind === 'w' ? EN_GUERRA() ? ['#b0c4c4', '#7c9898'] : ['#e8fffa', '#a0e4dc'] : ['#fff4b0', '#ffc850'], s = Math.sin(f / 8 * 6.283);
      for (const [x, y, w] of [[3, 6, 9], [19, 13, 7], [8, 24, 10], [25, 28, 5]]) { const o = x + Math.round(s * 2), b = y + Math.round(Math.cos(f / 8 * 6.283 + x) * 1); for (let i = 0; i < w; i++) P.set((o + i) & 31, b - (i > 2 && i < w - 3 ? 1 : 0), a[1]); if ((f + x) % 8 < 3) { P.set((o + 3) & 31, b - 2, a[0]); P.set((o + 4) & 31, b - 2, a[0]); } }
      if (kind === 'l' && f % 4 < 2) { P.bola(23, 7, 3, 2.4, ['#fff8c0', '#ffd860', '#ff9830', '#d85020', '#a02c20'], { tex: 0 }); }
    });
  },
  tall(biome, dark, f) {
    return this.fino('tall' + biome + dark + f, 16, 18, P => {
      let C = PAL[biome].tall; if (dark) C = C.map(v => mix(v, biome === 'volcan' ? '#401040' : '#102848', .42)); const R = mulberry(biome.length * 7 + 3);
      P.area(0, 1, 32, 35, (x, y) => y < 6 ? (rn(x, 3) * 7 < y ? (rn(x, y) > .5 ? C[2] : C[3]) : 0) : rn(x, y >> 1) > .55 ? C[3] : C[4]);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = i * 4 + (r & 1) * 2 - 1 + (R() * 2 | 0), y = 14 + r * 6 + (R() * 3 | 0), h = 10 + (R() * 5 | 0), b = (R() - .5) * 5 + (f ? 1.6 : -.4); for (let j = 0; j < h; j++) { const t = j / h, X = Math.round(x + b * t * t) & 31, c = t > .82 ? C[0] : t > .5 ? C[1] : t > .2 ? C[2] : C[3]; P.set(X, y - j, c); if (t < .6) P.set(X + 1 & 31, y - j, t > .3 ? C[2] : C[3]); } }
    });
  },
  /* ---------- árboles: v 0-7 ---------- */
  tree(biome, v) {
    return this.fino('tree' + biome + v, 44, 54, P => {
      const C = PAL[biome].tree, R = mulberry(v * 77 + 5), cx = 44, B = 103, tronco = (h, w, K = EN_GUERRA() ? TRONCO_MALO : TRONCO) => { P.area(cx - w * 2, B - h, w * 4, h + 2, (x, y) => { const t = (B - y) / h, a = w * (t < .18 ? 1.7 - t * 3.8 : 1) * (1 - t * .15), d = (x + .5 - cx - Math.sin(y / 9 + v) * 1.2) / a; if (Math.abs(d) > 1) return 0; return Math.abs(d) > 1 - 1.2 / a ? K[4] : rn(x, y >> 2) > .8 ? K[3] : d < -.35 ? K[0] : d < .25 ? K[1] : K[2]; }); };
      if (biome === 'ruinas' || biome === 'cumbre') {
        tronco(18, 4, ['#a88468', '#80604c', '#5c4438', '#3c2c2c', '#241c24']); [[90, 27], [73, 23], [56, 18], [40, 12]].forEach(([b, w], k) => { const h = 30 - k * 2; P.area(cx - w - 2, b - h, w * 2 + 4, h + 5, (x, y) => { const t = (y - b + h) / h, e = w * t, d = x + .5 - cx, dr = Math.abs(d) < e - 2 ? 4 * rn(x >> 2, k + v) : 0; if (Math.abs(d) > e || t > 1 + dr / h) return 0; if (Math.abs(d) > e - 1.4 || t > .97 + dr / h) return C[4]; const z = rn(x + (y & 1), (y >> 1) + k * 9); return t < .34 + z * .3 - d / w * .35 ? (z > .3 ? C[0] : C[1]) : rn(x >> 1, y >> 2) > .8 && d < 0 ? C[1] : d < -w * .1 ? (z > .5 ? biome === 'cumbre' ? C[1] : '#7cb8ac' : C[2]) : z > .6 ? C[2] : C[3]; }); }); return;
      }
      if (biome === 'canon') {                             // saguaro o mezquite seco
        if (v & 1) { const K = ['#b89070', '#906a50', '#684a3c', '#46302c', '#281a1c'], rama = (x, y, a, l, g) => { if (l < 5) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P.line(x, y, X, Y, K[4], g + 2); P.line(x, y, X, Y, K[g > 2 ? 1 : 2], g); rama(X, Y, a - .45 - R() * .3, l * .68, Math.max(1, g - 1)); rama(X, Y, a + .5 + R() * .3, l * .64, Math.max(1, g - 1)); }; tronco(44, 5, K); rama(cx, B - 40, -2.1, 19, 4); rama(cx, B - 42, -.9, 18, 4); for (let i = 0; i < 34; i++) P.rect(18 + R() * 52, 22 + R() * 34, 2, 2, C[i % 4]); return; }
        const tubo = (x, y0, y1, w) => P.area(x - w - 1, y0 - w, w * 2 + 3, y1 - y0 + w, (i, j) => { const d = (i + .5 - x) / w, c = j < y0 ? Math.hypot(d, (j - y0) / w) : Math.abs(d); return c > 1 ? 0 : c > 1 - 1.3 / w ? C[4] : (i - Math.round(x - w)) % 4 === 0 ? C[3] : d < -.3 ? C[0] : d < .3 ? C[1] : C[2]; });
        const a = v > 3 ? 1 : 0; tubo(cx - 17, 46 + a * 10, 66 + a * 6, 5); tubo(cx + 18, 36 + a * 8, 58 + a * 6, 5); P.area(cx - 20, 64 + a * 6, 16, 8, (x, y) => y > 70 + a * 6 || y < 65 + a * 6 ? C[4] : C[2]); P.area(cx + 4, 56 + a * 6, 17, 8, (x, y) => y > 62 + a * 6 || y < 57 + a * 6 ? C[4] : C[2]); tubo(cx, 22, B, 8); if (v === 2) P.bola(cx, 13, 4, 3, ['#ffd0c0', '#f07868', '#c04850', '#802c3c', '#481828'], { tex: .2 }); return;
      }
      if (biome === 'volcan' || biome === 'umbria' || biome === 'ciudad') {
        const K = C; tronco(v & 1 ? 56 : 66, 6, K); const rama = (x, y, a, l, g) => { if (l < 5) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P.line(x, y, X, Y, K[4], g + 2); P.line(x, y, X, Y, K[g > 2 ? 1 : 2], g); if (g > 1) P.line(x - 1, y - 1, X - 1, Y - 1, K[0]); rama(X, Y, a - .5 - R() * .3, l * .66, Math.max(1, g - 1)); rama(X, Y, a + .45 + R() * .3, l * .62, Math.max(1, g - 1)); };
        rama(cx, B - 50, -2.2 - R() * .3, 20, 4); rama(cx, B - 56, -.9 + R() * .3, 19, 4); rama(cx, B - 36, v & 1 ? -.4 : -2.8, 14, 3); if (biome !== 'ciudad') for (let i = 0; i < 26; i++) { const y = B - 4 - i * 2; P.rect(cx - 1 + Math.sin(i / 2 + v) * 2, y, 2, 2, biome === 'umbria' ? i % 5 ? '#6c48a0' : '#c8a0ff' : i % 5 ? '#f07c30' : '#ffd868'); } return;
      }
      if (biome === 'bastion') { tronco(20, 4); for (const [y, r] of [[72, 21], [44, 16], [21, 11]]) P.bola(cx, y, r, r * .88, C, { tex: .42, rough: .03, s: v }); return; }
      if (v > 7) {                                         // árbol muerto: ramas peladas, corteza rajada y, a veces, una soga vieja
        const K = biome === 'puerto' ? ['#a8a094', '#7c766e', '#58545a', '#3a3840', '#201e28'] : ['#94867c', '#6c5f5a', '#4c4244', '#332c32', '#1a161c'], rama = (x, y, a, l, g) => { if (l < 4) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P.line(x, y, X, Y, K[4], g + 2); P.line(x, y, X, Y, K[g > 2 ? 1 : 2], g); if (g > 1) P.line(x - 1, y - 1, X - 1, Y - 1, K[0]); rama(X, Y, a - .42 - R() * .4, l * .7, Math.max(1, g - 1)); rama(X, Y, a + .4 + R() * .4, l * .66, Math.max(1, g - 1)); };
        tronco(v & 1 ? 58 : 48, 6, K); rama(cx - 1, B - 44, -2.15 - R() * .3, 21, 4); rama(cx + 1, B - 47, -.95 + R() * .3, 20, 4); rama(cx, B - 56, -1.5, 15, 3); rama(cx, B - 30, v & 1 ? -.35 : -2.8, 13, 3); P.area(cx - 3, B - 34, 5, 12, (x, y) => Math.hypot((x - cx + .5) / 2.4, (y - B + 28) / 6) < 1 ? '#0c080e' : 0); for (let i = 0; i < 8; i++) P.rect(20 + R() * 48, 24 + R() * 34, 2, 2, i % 2 ? '#6c4c38' : '#4c3a34'); return;
      }
      const flor = biome === 'pradera' && v === 7, fruta = biome === 'pradera' && v === 6, oro = v === 4 || v === 5, F = flor ? ['#ffe4e4', '#fcc0c4', '#ec94a0', '#c86480', '#7c3450'] : C, O = biome === 'bosque' ? ['#8c9c48', '#647c38', '#486430', '#304a2c', '#1c3026'] : ['#d8b84c', '#b08c38', '#846c30', '#5c5028', '#3c3420'], ln = flor ? '#7c3450' : C[4];
      tronco(42, biome === 'bosque' ? 7 : 5.5); P.line(cx - 2, B - 30, cx - 15, B - 46, '#6c4428', 4); P.line(cx + 2, B - 28, cx + 15, B - 44, '#48291c', 4); P.line(cx - 3, B - 31, cx - 15, B - 47, '#946238', 2);
      const L = [[cx + 2, 24, 19, 17], [cx - 19, 42, 19, 16], [cx + 20, 40, 18, 16], [cx - 2, 47, 21, 17], [cx + 14, 60, 17, 12], [cx - 15, 62, 17, 12]]; L.forEach(([x, y, a, b], i) => P.bola(x + R() * 4 - 2, y + R() * 4 - 2, a, b, oro && (i === 2 || i === 5 || (v === 5 && i === 0)) ? O : F, { tex: flor ? .55 : .5, rough: flor ? .13 : .1, s: v * 3 + i, line: ln, luz: i < 1 ? .16 : i > 3 ? -.1 : 0, lob: flor ? 8 : 5 }));
      if (fruta) for (const [x, y] of [[36, 22], [54, 30], [24, 44], [42, 50], [62, 44], [30, 62], [56, 62], [48, 38]]) { P.bola(x, y, 4, 4, ['#ffd890', '#f8a040', '#e07028', '#b04820', '#5c2418'], { tex: 0, rough: 0 }); P.set(x, y - 4, '#2c4420'); }
      if (flor) for (let i = 0; i < 26; i++) { const x = 20 + R() * 50, y = 14 + R() * 54; if (P.get(x, y)) { P.set(x, y, '#d8506c'); P.set(x + 1, y, '#fff4f0'); } }
      if (biome === 'bosque') for (let i = 0; i < 6; i++) { const x = 20 + i * 9, y = 64 + (i % 3) * 4, h = 7 + R() * 9; for (let j = 0; j < h; j++) P.set(x + Math.sin(j / 2) * 1.2, y + j, j % 3 ? C[2] : C[1]); }
    });
  },
  obj(ch, biome, f = 0) {
    const C = PAL[biome], G = C.g, K = C.rock, T = C.tree;
    if (ch === 'q') return this.hd('o' + ch + biome, 16, 32, (c, cv) => { px(c, 1.5, 24.5, 13, 7.5, K[4]); px(c, 2, 25, 12, 6.5, K[2]); px(c, 2, 25, 12, 1.5, K[0]); px(c, 2, 30, 12, 1.5, K[3]); px(c, 4, 27.5, 8, 2, K[3]); c.drawImage(charSprite({ skin: 0, style: 4, hair: 0, tunic: 5 }, 'down', 0, true), -2, 1); const im = c.getImageData(0, 0, 32, 50), k5 = K.map(rgb); for (let i = 0; i < im.data.length; i += 4) if (im.data[i + 3]) { const l = im.data[i] * .3 + im.data[i + 1] * .55 + im.data[i + 2] * .15, q = k5[l > 185 ? 0 : l > 120 ? 1 : l > 78 ? 2 : l > 45 ? 3 : 4]; im.data.set(q, i); } c.putImageData(im, 0, 0); patina(cv, biome === 'ruinas' ? null : G); });
    return this.fino('o' + ch + biome + f, 16, 32, P => {
      if (ch === 'F') { for (const y of [42, 53]) { P.rect(0, y - 1, 32, 7, TINTA); P.area(0, y, 32, 5, (x, q) => q === y ? MADERA[0] : q === y + 4 ? MADERA[3] : rn(x >> 2, q) > .75 ? MADERA[2] : MADERA[1]); } for (const x of [4, 20]) { P.rect(x - 1, 34, 9, 30, TINTA); P.rect(x + 1, 33, 5, 2, TINTA); P.area(x, 35, 7, 28, (i, j) => i === x ? MADERA[0] : i > x + 4 ? MADERA[3] : j < 37 ? MADERA[0] : rn(i, j >> 2) > .7 ? MADERA[2] : MADERA[1]); P.set(x + 3, 44, '#40302c'); P.set(x + 3, 55, '#40302c'); } }
      if (ch === 'f') {
        const cs = (biome === 'bosque' ? [['#fff0a0', '#e8c040'], ['#ffffff', '#c8d8f0']] : biome === 'ruinas' ? [['#c8e8ff', '#80b0e8'], ['#ffffff', '#a8c8f0']] : biome === 'bastion' ? [['#ffc8e8', '#d870b0'], ['#fff0f8', '#d8a0c8']] : [['#ff9080', '#d84840'], ['#ffffff', '#d8d0e0'], ['#d8a0f0', '#9458c0'], ['#ffe470', '#e8a030']]), s = f & 1, q = cs[(f >> 1) % cs.length];
        [[6, 40], [21, 44], [12, 53], [26, 57], [4, 60]].forEach(([x, y], i) => { const c = i === 3 ? cs[(f >> 1) + 1 & (cs.length - 1)] : q; P.line(x, y + 7, x + s, y + 1, G[4]); P.set(x - 1, y + 5, G[1]); P.set(x - 2, y + 4, G[1]); P.set(x + 2, y + 5, G[3]); P.set(x + 3, y + 4, G[1]); const X = x + s; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) P.rect(X + a - (a ? 0 : 1), y + b - (b ? 0 : 1), a ? 1 : 3, b ? 1 : 3, b > 0 || a > 0 ? c[1] : c[0]); P.rect(X - 1, y - 1, 3, 3, c[0]); P.set(X, y, '#f0a830'); });
      }
      if (ch === 'm') for (const [x, y, r, c] of [[9, 50, 6, ['#ffa890', '#e05848', '#b83838', '#802430', '#481820']], [22, 55, 5, ['#ffe0a0', '#e8a848', '#c07c30', '#885020', '#4c2818']], [15, 59, 3, ['#ffa890', '#e05848', '#b83838', '#802430', '#481820']]]) { P.rect(x - 2, y, 5, r + 1, '#5c4038'); P.rect(x - 1, y, 3, r, '#f0e0c4'); P.rect(x + 1, y, 1, r, '#c8ac8c'); P.bola(x + .5, y - 1, r, r * .72, c, { tex: .1, rough: 0 }); P.rect(x - 2, y - 3, 2, 1, '#fff4e4'); P.set(x + 2, y - 2, '#fff4e4'); }
      if (ch === 'B') { if (biome === 'pradera' || biome === 'bastion') P.bola(23, 50, 8, 8, ['#d8b84c', '#b08c38', '#846c30', '#5c5028', '#3c3420'], { s: 5 }); P.bola(13, 49, 12.5, 12, T, { s: 2, luz: .1 }); P.bola(24, 56, 7, 6.5, T, { s: 4 }); P.rect(4, 61, 24, 1, T[4]); }
      if (ch === 'r') { P.bola(19, 46, 11, 11, K, { tex: .35, rough: .08, cel: 4, lob: 3, s: 2 }); P.bola(13, 53, 12, 9.5, K, { tex: .4, rough: .08, cel: 4, lob: 3, s: 5 }); P.line(14, 47, 17, 53, K[3]); P.line(17, 53, 15, 57, K[4]); if (biome !== 'volcan') for (let i = 0; i < 9; i++) P.line(3 + i * 3, 63, 2 + i * 3 + (i & 1) * 2, 60 - (i % 3), biome === 'ruinas' ? K[0] : G[1]); }
      if (ch === 'L') { const F = ['#98a0b4', '#6c7488', '#4c5268', '#343848', '#1c1c28'], l = f ? '#fff8d8' : '#ffeeb0'; P.rect(13, 25, 7, 36, F[4]); P.rect(14, 25, 2, 35, F[1]); P.rect(16, 25, 3, 35, F[3]); P.rect(12, 38, 9, 4, F[4]); P.rect(13, 39, 7, 1, F[0]); P.rect(9, 58, 15, 6, F[4]); P.rect(10, 59, 13, 2, F[1]); P.rect(10, 61, 13, 2, F[3]); P.rect(7, 5, 19, 21, F[4]); P.rect(9, 8, 15, 16, '#f8b840'); P.rect(11, 9, 11, 14, '#ffd870'); P.rect(13, 11, 7, 11, l); P.rect(15, 13, 3, 8, '#ffffff'); P.rect(16, 8, 1, 16, F[3]); P.rect(8, 6, 17, 1, F[0]); P.rect(10, 2, 13, 4, F[4]); P.rect(12, 3, 9, 1, F[1]); P.rect(15, 0, 3, 3, F[4]); P.rect(6, 24, 21, 3, F[4]); P.rect(7, 24, 19, 1, F[1]); }
      if (ch === 'K') { P.area(4, 8, 24, 48, (x, y) => { const i = x - 4; if (i === 0 || i === 23) return K[4]; const s = i % 6, n = rn(x, y >> 1); return s === 5 ? K[3] : s === 0 ? K[0] : i < 8 ? (n > .85 ? K[0] : K[1]) : i < 15 ? K[1] : n > .8 ? K[3] : K[2]; }); for (const [y, h] of [[2, 10], [53, 10]]) { P.rect(1, y, 30, h, K[4]); P.rect(2, y + 1, 28, h - 2, K[1]); P.rect(2, y + 1, 28, 2, K[0]); P.rect(2, y + h - 3, 28, 2, K[3]); P.rect(22, y + 3, 8, h - 6, K[2]); } P.line(12, 20, 16, 27, K[4]); P.line(16, 27, 14, 33, K[4]); if (biome !== 'volcan' && biome !== 'santuario') P.area(2, 40, 28, 22, (x, y) => P.get(x, y) && vn(x / 5, y / 5) + (y - 40) / 60 > .82 ? (rn(x, y) > .5 ? G[1] : G[2]) : 0); }
    });
  },
  /* Entidades interactivas. st = estado (abierto, activo...) */
  ent(k, st, biome, o = {}) {
    return this.hd(['e', k, st, biome, o.c || ''].join('_'), 24, 40, (c, cv) => {
      const O = TINTA, K = PAL[biome].rock, G = PAL[biome].g, R = new RasterF(24, 40); R.grp(12, 39, 90, 1); const fin = (l = O) => { relieve(R); R.outline(l); c.drawImage(R.canvas(), 0, 0); }, pin = (y, fn) => { const P = new Pin(48, 80); fn(P); c.drawImage(P.canvas(), 0, 0); };
      if (k === 'sign') pin(0, P => { P.rect(21, 58, 7, 21, O); P.area(22, 58, 5, 20, (x, y) => x < 24 ? MADERA[0] : x < 26 ? MADERA[1] : MADERA[3]); P.rect(9, 46, 31, 19, O); P.rect(8, 48, 33, 15, O); tablas(P, 10, 47, 29, 17, MADERA, 6); P.rect(9, 49, 1, 13, MADERA[1]); P.rect(39, 49, 1, 13, MADERA[3]); for (const [x, y, w] of [[14, 50, 19], [14, 55, 13], [29, 55, 5], [14, 60, 16]]) P.rect(x, y, w, 2, MADERA[4]); for (const x of [11, 37]) P.set(x, 48, '#e8e0d0'); for (let i = 0; i < 9; i++) P.line(16 + i * 2, 79, 15 + i * 2 + (i & 1) * 2, 75 - i % 3, G[i % 2 + 1]); });
      if (k === 'chest') { const m = o.c === 'r' ? ['#d0a8ff', '#9460d0', '#6c40a4', '#482878', '#281448'] : ['#e8a468', '#c07840', '#94542c', '#683820', '#3c2014'], H = ['#fff4b0', '#f0c048', '#b88028', '#704818']; pin(0, P => { P.rect(9, 52, 31, 27, O); tablas(P, 10, 64, 29, 14, m, 5); if (st) { P.rect(9, 44, 31, 18, O); tablas(P, 11, 45, 27, 6, m, 5); P.rect(11, 52, 27, 11, '#1c1014'); P.rect(12, 58, 25, 4, '#50301c'); P.rect(14, 57, 5, 2, H[1]); P.rect(25, 58, 6, 2, H[1]); } else P.area(10, 50, 29, 13, (x, y) => { const q = y - 50, e = q < 2 ? 3 - q : 0; if (x < 10 + e || x > 38 - e) return 0; return q === 0 ? m[0] : q === 12 ? m[4] : (q % 5 === 4) ? m[3] : rn(x >> 2, y) > .75 ? m[2] : q < 5 ? m[0] : m[1]; }); for (const x of [13, 33]) { P.rect(x - 1, st ? 63 : 50, 5, st ? 15 : 28, H[3]); P.rect(x, st ? 63 : 50, 3, st ? 15 : 28, H[1]); P.rect(x, st ? 63 : 50, 1, st ? 15 : 28, H[0]); } P.rect(10, 62, 29, 3, H[3]); P.rect(10, 62, 29, 2, H[1]); P.rect(10, 62, 29, 1, H[0]); P.rect(10, 76, 29, 2, m[3]); if (!st) { P.rect(20, 58, 9, 11, O); P.rect(21, 59, 7, 9, H[1]); P.rect(21, 59, 7, 1, H[0]); P.rect(23, 62, 3, 2, O); P.rect(24, 63, 1, 4, O); } }); }
      if (k === 'anvil') { R.strip(-1, 5, 0, 8, 8, (u, d) => Math.floor(u) === 2 ? '#643c26' : d < 0 ? '#a87048' : '#7c4c30'); R.strip(5, 8, 0, 6, 6, '#5c667c'); R.strip(8, 11, 0, 3.4, 3.4, '#48506a'); R.strip(11, 17, 0, 7.4, 8.4, (u, d) => u > 16 ? '#f4f8ff' : u > 15.4 ? '#c4d0e4' : d < -3 ? '#8894b0' : '#667090'); R.poly([[16.8, -7], [15.4, -12], [12, -7]], '#a8b4cc'); fin(); px(c, 14.5, 21, 5, 1.5, '#ff9c40'); px(c, 15.5, 21, 2, .5, '#fff0a0'); }
      if (k === 'forge') pin(0, P => { const S = ['#c8a08c', '#a07868', '#7c5850', '#5c3e3c', '#382428']; P.area(2, 20, 44, 59, (x, y) => { const w = y < 40 ? 13 + (y - 20) * .38 : 21.5, d = Math.abs(x + .5 - 24); if (d > w) return 0; if (d > w - 1.5) return O; return laja(x, y, 9, 7, S, 4); }); P.rect(6, 15, 36, 7, O); P.rect(7, 16, 34, 2, S[0]); P.rect(7, 18, 34, 3, S[2]); P.area(9, 48, 30, 30, (x, y) => { const d = Math.hypot((x - 24) / 15, (y - 64) / (y < 64 ? 15 : 40)); return d > 1 ? 0 : d > .87 ? S[4] : d > .74 ? S[3] : '#1c0c10'; }); for (let x = 14; x < 35; x++) { const h = 8 + rn(x, st + 3) * 12 - Math.abs(x - 24) * .5; for (let q = 0; q < h; q++) P.set(x, 76 - q, q < h * .35 ? '#fff0a8' : q < h * .65 ? '#ffb838' : '#ec6420'); } P.rect(12, 75, 25, 3, '#3c2018'); for (let x = 13; x < 36; x += 5) P.rect(x, 74, 4, 3, '#643824'); });
      if (k === 'baul') { R.strip(0, 14, 0, 9, 9, (u, d) => Math.floor(u) === 8 ? '#f0c850' : Math.abs(d) > 7 ? '#8090b0' : u > 12 ? '#80a0d8' : d < 0 ? '#5078b8' : '#3c5c94'); fin(); px(c, 11, 29, 3, 4, '#ffe890'); px(c, 12, 30, 1, 2, O); }
      if (k === 'rock') pin(0, P => { P.bola(27, 58, 15, 15, K, { tex: .4, rough: .08, cel: 4, lob: 3, s: 1 }); P.bola(18, 66, 14, 12, K, { tex: .4, rough: .08, cel: 4, lob: 3, s: 6 }); P.bola(35, 70, 8, 8, K, { tex: .4, rough: .08, cel: 4, lob: 3, s: 3 }); for (const [a, b, x, y] of [[24, 45, 21, 54], [21, 54, 27, 61], [27, 61, 23, 70], [23, 70, 26, 78], [21, 54, 13, 58], [27, 61, 36, 60], [36, 60, 39, 66]]) { P.line(a + 1, b + 1, x + 1, y + 1, K[0]); P.line(a, b, x, y, '#1c1216', 2); } });
      if (k === 'thorn') pin(0, P => { P.bola(24, 64, 18, 14, ['#6c9444', '#48743a', '#2e5430', '#1c3a28', '#10241c'], { s: 4, rough: .16, lob: 8 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, x = 24 + Math.cos(a) * 12, y = 63 + Math.sin(a) * 9; for (let t = 0; t < 26; t++) { const b = a + t / 9, X = x + Math.cos(b) * 8, Y = y + Math.sin(b) * 7; P.set(X, Y, i & 1 ? '#8c5c40' : '#6c4034'); P.set(X, Y + 1, '#2c1818'); if (t % 7 === 3) { P.line(X, Y, X + Math.cos(b) * 4, Y + Math.sin(b) * 4, '#f0e4b8'); } } } for (const [x, y] of [[14, 56], [33, 60], [22, 70], [28, 50]]) { P.bola(x, y, 3.4, 3.2, ['#ffb8c0', '#f06080', '#c83058', '#801c40', '#48102c'], { tex: .2, rough: .1, s: 2 }); P.set(x, y, '#ffe890'); } });
      if (k === 'monolith') { const g = st ? '#8cf8ff' : '#4c5478'; R.poly([[0, -8], [3, -7], [28, -5], [32, 0], [28, 5], [3, 7], [0, 8]], (u, d) => d < -3 ? '#a8a4c8' : d < 2 ? '#7c78a4' : '#585480'); R.ring(20, 0, 2, 3.2, g); R.strip(8, 15, 0, .6, .6, g); R.strip(12, 13, 0, 3, 3, g); R.strip(24, 26, 0, .6, .6, g); fin('#24203c'); }
      if (k === 'vein') { const col = o.c || '#98a0ac'; pin(0, P => { P.bola(28, 64, 14, 15, K, { tex: .4, rough: .1, cel: 4, lob: 3, s: 1 }); P.bola(17, 69, 12, 10, K, { tex: .4, rough: .1, cel: 4, lob: 3, s: 4 }); if (!st) for (const [x, y, h] of [[16, 66, 10], [24, 58, 13], [32, 62, 11], [22, 74, 8], [36, 72, 8]]) { P.area(x - 4, y - h, 9, h + 3, (i, j) => { const q = j - y + h, w = q < 4 ? q : q > h ? h + 3 - q : 4, d = i - x; return Math.abs(d) > w ? 0 : Math.abs(d) === w ? mix(col, '#181020', .65) : d < -1 ? mix(col, '#ffffff', .65) : d < 1 ? mix(col, '#ffffff', .2) : mix(col, '#181020', .25); }); } else for (const [x, y] of [[17, 66], [26, 60], [33, 66]]) P.bola(x, y, 4, 3, [K[3], K[3], K[4], K[4], K[4]], { tex: .2 }); }); }
      if (k === 'rune') { R.strip(0, 6, 0, 7, 7, (u, d) => d < 0 ? K[0] : K[1]); R.strip(6, 20, 0, 5, 5, (u, d) => d < -2 ? K[0] : d < 2 ? K[1] : K[2]); R.disc(22, 0, 5, 5.4, ballTone(st ? [TYPES[o.t].r[0], TYPES[o.t].r[1], TYPES[o.t].r[2]] : ['#8088a0', '#606880', '#484e68'])); R.disc(13, 0, 2.6, 2.6, TYPES[o.t].r[2]); fin('#24203c'); }
      if (k === 'gate') { R.strip(0, 20, 0, 9.6, 9.6, (u, d) => Math.floor(d + 20) % 5 === 0 ? '#e0e8f8' : Math.abs(u - 5) < 1 || Math.abs(u - 15) < 1 ? '#8c98b4' : '#343c54'); fin(); px(c, 10, 26, 5, 5, '#f0c850'); px(c, 12, 27, 1, 3, O); }
      if (k === 'freeze') { px(c, 8, 30, 8, 1, '#ffffff'); px(c, 7, 31, 10, 3, '#d8f4ff'); px(c, 8, 34, 8, 1, '#8cc8ec'); px(c, 10 + st, 28, 1, 2, '#ffffff'); px(c, 13, 27, 1, 3, '#ffffff'); }
      if (k === 'brillo') { px(c, 11, 33, 3, 3, '#f0c040'); px(c, 12, 30, 1, 9, '#fff8c0'); px(c, 8, 34, 9, 1, '#fff8c0'); px(c, 12, 34, 1, 1, '#ffffff'); }
      if (k === 'counter') { px(c, 4, 25, 16, 15, O); pin(0, P => { tablas(P, 8, 58, 32, 21, MADERA, 8, true); P.rect(8, 50, 32, 8, MADERA[1]); P.area(8, 50, 32, 7, (x, y) => y === 50 ? '#f4c890' : rn(x >> 2, y) > .8 ? MADERA[1] : MADERA[0]); P.rect(8, 57, 32, 2, MADERA[4]); P.rect(8, 77, 32, 2, MADERA[3]); }); }
      if (k === 'shelf') pin(0, P => { P.rect(5, 30, 38, 49, O); P.rect(6, 31, 36, 47, MADERA[3]); P.rect(6, 31, 36, 3, MADERA[0]); P.rect(6, 31, 3, 47, MADERA[1]); P.rect(39, 31, 3, 47, MADERA[2]); for (let j = 0; j < 3; j++) { const y = 35 + j * 14; P.rect(9, y, 30, 11, '#241418'); let x = 9; for (let i = 0; x < 37; i++) { const w = 3 + (rn(i, j + 9) * 3 | 0), h = 7 + (rn(i + 5, j) * 4 | 0), q = ['#c85848', '#4c88b8', '#5c9c54', '#d8b04c', '#8860a8', '#d8c8a8'][rn(i, j) * 6 | 0]; if (rn(i, j + 3) > .14) { P.rect(x, y + 11 - h, w, h, mix(q, '#181018', .45)); P.rect(x, y + 11 - h, w - 1, h, q); P.rect(x, y + 11 - h, 1, h, mix(q, '#ffffff', .4)); P.rect(x, y + 13 - h, w - 1, 1, '#f0d898'); } x += w; } P.rect(9, y + 11, 30, 3, MADERA[1]); P.rect(9, y + 11, 30, 1, MADERA[0]); } });
      if (k === 'rack') pin(0, P => { P.rect(5, 34, 38, 45, O); tablas(P, 6, 35, 36, 43, ['#8c5c40', '#6c4430', '#543426', '#3c241c'], 9, true); P.rect(6, 35, 36, 4, MADERA[1]); P.rect(6, 35, 36, 1, MADERA[0]); P.rect(6, 58, 36, 4, MADERA[1]); P.rect(6, 58, 36, 1, MADERA[0]); P.rect(6, 62, 36, 1, O); [[13, 0], [23, 1], [33, 2]].forEach(([x, t]) => { P.rect(x - 2, 41, 5, 20, O); P.rect(x - 1, 40, 3, 21, ['#c8d8ec', '#f0d890', '#a8c8b0'][t]); P.rect(x - 1, 40, 1, 21, '#ffffff'); P.set(x, 39, O); P.rect(x - 4, 61, 9, 4, O); P.rect(x - 3, 62, 7, 2, '#f0c048'); P.rect(x - 1, 65, 3, 9, '#94603c'); P.rect(x - 2, 73, 5, 3, '#d89c30'); }); });
      if (k === 'bed') pin(0, P => { P.rect(6, 32, 36, 47, O); tablas(P, 7, 33, 34, 7, MADERA, 7); P.rect(8, 40, 32, 34, '#f0e8dc'); P.rect(11, 41, 26, 10, '#a89cb0'); P.rect(11, 41, 26, 8, '#ffffff'); P.rect(12, 47, 24, 1, '#d8d4e4'); P.area(7, 52, 34, 22, (x, y) => { const q = y - 52; return q < 4 ? (q === 3 ? '#c0b4b8' : '#fff8ec') : ((x >> 3) + (q >> 3)) & 1 ? (rn(x, y) > .85 ? '#b83c44' : '#d05450') : rn(x, y) > .85 ? '#a02c3c' : '#b84048'; }); tablas(P, 7, 73, 34, 5, MADERA, 5); });
      if (k === 'table') pin(0, P => { for (const x of [8, 36]) { P.rect(x - 1, 66, 6, 13, O); P.rect(x, 66, 4, 12, MADERA[2]); } P.rect(4, 51, 40, 19, O); tablas(P, 5, 52, 38, 13, MADERA, 6); P.rect(5, 65, 38, 4, MADERA[2]); P.rect(5, 65, 38, 1, MADERA[3]); P.rect(9, 54, 13, 9, '#c8b088'); P.rect(9, 53, 13, 9, '#f4e8c8'); P.line(11, 56, 19, 58, '#a88458'); P.line(13, 60, 18, 55, '#b84840'); P.bola(31, 57, 5, 4.4, ['#c8e4f8', '#7cb0dc', '#4c80b4', '#305484', '#1c2c48'], { tex: .1, rough: 0 }); P.rect(29, 54, 5, 2, '#8c5430'); P.rect(30, 48, 1, 4, '#e8e4ec'); P.rect(32, 46, 1, 4, '#e8e4ec'); });
      if (k === 'plant') pin(0, P => { P.area(14, 62, 20, 17, (x, y) => { const w = 9 - (y - 62) * .16, d = x + .5 - 24; return Math.abs(d) > w ? 0 : Math.abs(d) > w - 1.2 || y === 78 ? O : y < 66 ? '#f0a070' : d < -3 ? '#e08c5c' : d < 4 ? '#c06c44' : '#8c4830'; }); const T = PAL.pradera.tree; for (let i = 0; i < 13; i++) { const a = -3.0 + i * .235, l = 17 + (i * 7 % 9); for (let t = 0; t < l; t++) { const X = 24 + Math.cos(a) * t, Y = 62 + Math.sin(a) * t * 1.35 + t * t * .02, w = t > 5 ? 2 - Math.abs(t / l - .6) * 3 : 0; for (let q = -w; q <= w; q++) P.set(X + q, Y + (q < 0 ? 0 : 1), q < 0 ? T[0] : i & 1 ? T[1] : T[2]); } } P.outline(T[4]); });
      if (k === 'barrel') pin(0, P => { P.area(8, 46, 32, 33, (x, y) => { const t = (y - 46) / 32, w = 11.5 + Math.sin(t * 3.14) * 3.5, d = x + .5 - 24; if (Math.abs(d) > w) return 0; if (Math.abs(d) > w - 1.2 || y > 77) return O; if (y < 53) { const e = Math.hypot(d / 11, (y - 50) / 3.4); return e > 1 ? MADERA[1] : e > .8 ? MADERA[3] : (x + y) % 9 < 2 ? '#c8f0f0' : '#4c94b0'; } if ((y > 56 && y < 60) || (y > 69 && y < 73)) return y === 57 || y === 70 ? '#b8c0d0' : d > 6 ? '#4c5268' : '#7c8498'; const s = Math.floor((d / w + 1) * 4.5); return Math.abs((d / w + 1) * 4.5 - s) < .16 ? MADERA[3] : d < -5 ? MADERA[0] : d < 5 ? MADERA[1] : MADERA[2]; }); });
      if (k === 'throne') { R.strip(0, 34, 0, 9, 9, (u, d) => Math.abs(d) > 6.6 || u > 31 ? '#f0c850' : u < 10 ? '#c84858' : '#982c44'); R.poly([[33, -9], [38, -9], [33, -4]], '#ffe890'); R.poly([[33, 9], [38, 9], [33, 4]], '#d09828'); R.poly([[33, -3], [39, 0], [33, 3]], '#ffe890'); fin(); }
    });
  },
  /* Edificios: tamaño en mosaicos; la puerta queda en la columna dx */
  house(w, h, dx, roof, icon) {
    const malo = EN_GUERRA(); return this.hd(['house', w, h, dx, roof, icon, malo].join('_'), w * 16 + 4, h * 16 + 14, (c, cv) => {
      const W = w * 32, H = h * 32 + 28, X0 = 4, P = new Pin(W + 8, H), O = TINTA, ry = Math.floor(h * 32 * .56) + 24, s = w * 7 + h;
      const F = { rojo: ['#f0a078', '#cc6c4c', '#a44838', '#74302c', '#481c20'], azul: ['#a0b8d8', '#6c8cb8', '#4c6894', '#344868', '#202c44'], verde: ['#b4c47c', '#849c54', '#5c7840', '#405830', '#243420'], morado: ['#c8a4cc', '#9870a4', '#704c80', '#4c345c', '#2c1c38'] }[roof].map(c => malo ? marchita(c, .5, .24) : c), Y = ['#fff0d0', '#ecd8b0', '#d0b48c', '#a88868', '#785c4c'].map(c => malo ? marchita(c, .42, .3) : c);
      /* muro de cal con vigas y zócalo de piedra */
      P.rect(X0 + 2, ry - 6, W - 4, H - ry + 6, O); P.area(X0 + 4, ry - 6, W - 8, H - ry + 4, (x, y) => { const v = vn(x / 10, y / 8) * .65 + rn(x, y) * .35; if (y < ry + 9) return y < ry + 5 ? Y[4] : Y[3]; if (y > H - 13) return laja(x, y, 11, 7, PIEDRA, s); return v > .7 ? Y[0] : v < .28 ? Y[2] : Y[1]; });
      const viga = (x, y, a, b) => { P.rect(x - 1, y, a + 2, b, O); P.area(x, y, a, b, (i, j) => { const q = a < b ? i - x : j - y, m = Math.min(a, b); return q === 0 ? MADERA[1] : q >= m - 1 ? MADERA[3] : rn(a < b ? i : i >> 3, a < b ? j >> 3 : j) > .72 ? MADERA[3] : MADERA[2]; }); };
      viga(X0 + 4, ry + 30, W - 8, 5); for (let i = 0; i <= w; i++) viga(X0 + clamp(i * 32 - 3, 4, W - 10), ry + 4, 6, H - ry - 16);
      /* ventanas con luz, contraventanas y macetero */
      if (malo) this.atranca(P, { w, dx, X0, ry, H, s });
      else for (let i = 0; i < w; i++) if (i !== dx) { const x = X0 + i * 32 + 8, y = ry + 11; P.rect(x - 1, y - 1, 18, 20, O); P.rect(x, y, 16, 18, MADERA[1]); P.rect(x, y, 16, 1, MADERA[0]); P.area(x + 2, y + 2, 12, 14, (a, b) => { const p = a - x, q = b - y; return p === 7 || p === 8 || q === 8 ? MADERA[3] : p + q < 12 ? '#fff0b0' : q > 11 ? '#e89c48' : '#ffd070'; }); P.rect(x + 3, y + 3, 2, 3, '#ffffff'); P.rect(x - 2, y + 18, 20, 7, O); tablas(P, x - 1, y + 20, 18, 4, MADERA, 4); for (let q = 0; q < 8; q++) { P.bola(x + q * 2.2, y + 18 - (q % 2), 2.6, 2.4, PAL.pradera.tree, { s: q }); } for (let q = 0; q < 4; q++) { P.rect(x + 1 + q * 4, y + 15 + (q & 1) * 2, 2, 2, ['#f07868', '#ffd860', '#ffffff', '#e888c0'][(q + i) & 3]); } }
      /* puerta, dintel, escalón y farolito */
      const D = X0 + dx * 32 + 4; P.rect(D - 3, H - 40, 30, 40, O); P.rect(D - 2, H - 39, 28, 38, MADERA[2]); P.rect(D - 2, H - 39, 28, 2, MADERA[0]); P.rect(D - 2, H - 39, 2, 38, MADERA[1]); P.rect(D + 1, H - 35, 22, 33, O); tablas(P, D + 2, H - 34, 20, 31, ['#c87c48', '#a45c34', '#7c4028', '#54281c'], 5, true); for (const y of [H - 30, H - 11]) { P.rect(D + 2, y, 20, 3, '#4c4854'); P.rect(D + 2, y, 20, 1, '#8c8898'); } P.rect(D + 17, H - 20, 3, 4, '#ffd860'); P.rect(D + 18, H - 17, 2, 2, '#a06820'); P.rect(D - 5, H - 4, 34, 4, O); P.rect(D - 4, H - 4, 32, 3, PIEDRA[1]); P.rect(D - 4, H - 4, 32, 1, PIEDRA[0]);
      if (malo) { for (const y of [H - 25, H - 16]) { P.rect(D - 1, y - 1, 26, 6, O); P.area(D, y, 24, 4, (a, b) => b === y ? '#8c909c' : rn(a, b) > .8 ? '#6c4838' : '#565a68'); for (const a of [D + 1, D + 21]) P.rect(a, y + 1, 2, 2, '#c0c4cc'); } for (const q of [0, 5, 10]) P.line(D + 5 + q, H - 33, D + 1 + q, H - 24, '#1c0e10', 2); }
      { const x = D + 28, y = H - 37; P.rect(x, y - 3, 5, 2, O); P.rect(x + 1, y - 1, 6, 9, O); P.rect(x + 2, y, 4, 7, '#ffc850'); P.rect(x + 3, y + 2, 2, 4, '#fff8d8'); }
      /* tejado: hileras de tejas con sombra, musgo y desgaste */
      const y0 = 12, tj = 7; P.area(0, y0, W + 8, ry - y0 + 4, (x, y) => {
        const t = (y - y0) / (ry + 4 - y0), ins = 16 * (1 - t) * (1 - t * .55), l = ins, r = W + 8 - ins; if (x < l || x >= r) return 0; if (x < l + 1.6 || x >= r - 1.6) return F[4]; if (x < l + 5 && y > y0 + 6) return x < l + 3 ? F[0] : F[2]; if (x >= r - 5 && y > y0 + 6) return F[3];
        const f = (y - y0) / tj | 0, q = (y - y0) % tj, a = x + (f & 1) * 5 + 40, col = a / 10 | 0, i = a % 10, v = rn(col + s, f), caída = q === tj - 1 || (q === tj - 2 && (i < 2 || i > 7)); if (vn(x / 9 + s, y / 8) + (y - y0) / 420 > .84 && rn(x, y) > .2) return PAL.pradera.tree[rn(x >> 1, y) > .6 ? 1 : rn(x, y) > .5 ? 2 : 3];
        if (caída) return F[4]; if (i === 0) return F[3]; const k = q === 0 ? 3 : q === 1 ? 2 : v > .82 ? 0 : v < .16 ? 2 : 1, z = i > 6 ? k + 1 : i < 3 && q > 1 ? k - (v > .3 ? 1 : 0) : k; return F[clamp(z + (t > .9 ? 1 : 0) + (x > W * .8 && rn(x, y) > .5 ? 1 : 0), 0, 4)];
      });
      P.rect(1, ry + 2, W + 6, 4, O); P.area(2, ry + 2, W + 4, 3, (x, y) => y === ry + 2 ? MADERA[0] : y === ry + 3 ? MADERA[1] : MADERA[3]);
      P.rect(13, y0 - 5, W - 18, 9, O); P.area(14, y0 - 4, W - 20, 7, (x, y) => { const q = y - y0 + 4, i = (x + 2) % 14; return i === 0 ? O : q === 0 ? F[0] : q > 4 ? F[3] : i < 5 ? F[0] : i > 10 ? F[2] : F[1]; }); for (const x of [15, W - 14]) { P.line(x, y0 - 9, x + 6, y0 + 4, O, 5); P.line(x, y0 - 9, x + 6, y0 + 4, MADERA[1], 3); P.line(x + 6, y0 - 9, x, y0 + 4, O, 5); P.line(x + 6, y0 - 9, x, y0 + 4, MADERA[2], 3); }
      { const x = W - 44; P.rect(x, 3, 20, 30, O); P.area(x + 1, 5, 18, 27, (i, j) => laja(i, j, 8, 6, PIEDRA, 2)); P.rect(x - 2, 0, 24, 6, O); P.rect(x - 1, 1, 22, 2, PIEDRA[0]); P.rect(x - 1, 3, 22, 2, PIEDRA[2]); for (let q = 0; q < 20; q++) P.oscuro(x + q, 33 + (q & 1), .7); }
      c.scale(.5, .5); const im = P.canvas(); im.hd = 0; c.drawImage(im, 0, 0); c.scale(2, 2);
      if (icon) { const X = 2 + dx * 16 + 8, Yi = ry / 2 - 10, R = new RasterF(22, 22); R.grp(11, 11, 90, 1); R.disc(0, 0, 9.4, 9.4, '#8c5a34'); R.disc(0, 0, 8.2, 8.2, (x, y) => x - y > 0 ? '#fff0cc' : '#e4cc98'); if (icon === 'yunque') { R.strip(1, 4, 0, 5, 5.4, '#58607c'); R.strip(-2, 1, 0, 2, 2, '#444a64'); R.strip(-4, -2, 0, 4, 4, '#58607c'); } else { R.disc(0, 0, 4.6, 4.6, ballTone(['#f0b068', '#d07838', '#984c28'])); R.strip(-2, 2, 0, .8, .8, '#fff'); R.strip(1.2, 2.2, 0, 2, 2, '#fff'); } relieve(R, .05); R.outline(O); c.drawImage(R.canvas(), X - 11, Yi - 11); }
    });
  },
  /* casa con miedo: tablas clavadas, rendijas de luz, rayas en la cal y humo en la pared */
  atranca(P, { w, dx, X0, ry, H, s }) {
    const V = ['#a08468', '#7c624c', '#58443a', '#3c2e2a', '#221a1a'], tabla = (x0, y0, x1, y1, g = 5) => { P.line(x0, y0, x1, y1, TINTA, g + 2); P.line(x0, y0, x1, y1, t => rn(t * 23 + x0, y0) > .7 ? V[2] : V[1], g); P.line(x0, y0 - 2, x1, y1 - 2, V[0], 1); P.rect(x0 + 1, y0 - 1, 2, 2, '#c8ccd4'); P.rect(x1 - 2, y1 - 1, 2, 2, '#c8ccd4'); };
    for (let i = 0; i < w; i++) if (i !== dx) {
      const x = X0 + i * 32 + 8, y = ry + 11, luz = rn(s + i * 7, 21) > .42; P.rect(x - 2, y - 2, 20, 22, TINTA); P.rect(x - 1, y - 1, 18, 20, V[2]); P.rect(x - 1, y - 1, 18, 1, V[0]);
      P.area(x + 1, y + 1, 14, 16, (a, b) => luz ? (a + b) % 9 < 2 ? '#8c4820' : '#e89038' : '#0e0a10'); if (rn(s, i + 3) > .5) { tabla(x - 3, y + 3, x + 18, y + 2); tabla(x - 2, y + 9, x + 19, y + 11); tabla(x - 3, y + 17, x + 18, y + 16); } else { tabla(x - 2, y + 1, x + 18, y + 16); tabla(x - 2, y + 16, x + 18, y + 2); tabla(x - 3, y + 9, x + 19, y + 9, 4); }
    }
    P.area(X0 + 4, ry + 4, w * 32 - 8, H - ry - 16, (x, y) => { const v = vn(x / 15 + s, y / 9); return v > .74 && P.get(x, y) ? tono(P.get(x, y), .7) : 0; });
    /* una raya de carbón por cada quien que salió de esta casa y no volvió */
    const n = 2 + (s % 4), X = X0 + (dx > 1 ? 36 : w * 32 - 30); for (let i = 0; i < n; i++) P.line(X + i * 4, ry + 37, X + i * 4 - 1, ry + 46, '#241418', 2);
  },
  temple(open, biome) {
    return this.hd('temple' + open + biome, 84, 78, (c, cv) => {
      const K = biome === 'ruinas' ? ['#f0f8ff', '#b4cce4', '#7c98c0', '#465c88'] : ['#f0e8dc', '#c4b8b0', '#8c8090', '#524860'], O = '#28243c'; c.translate(2, 0);
      px(c, 0, 70, 80, 8, O); px(c, 1, 71, 78, 3, K[0]); px(c, 1, 74, 78, 3, K[2]); px(c, 4, 28, 72, 43, O); px(c, 5, 29, 70, 41, K[2]);
      for (const x of [6, 20, 52, 66]) { px(c, x, 28, 9, 43, O); px(c, x + 1, 29, 7, 41, K[1]); px(c, x + 1, 29, 2, 41, K[0]); px(c, x + 6, 29, 2, 41, K[2]); px(c, x - 1, 28, 11, 4, O); px(c, x, 29, 9, 2, K[0]); }
      px(c, 31, 42, 18, 29, O); if (open) { px(c, 32, 43, 16, 28, '#101024'); px(c, 34, 60, 12, 11, '#1c2450'); px(c, 36, 66, 8, 5, '#3c58a0'); } else { px(c, 32, 43, 16, 28, K[1]); px(c, 39, 43, 2, 28, K[3]); px(c, 32, 43, 16, 1, K[0]); for (const y of [50, 60]) { px(c, 34, y, 4, 5, K[2]); px(c, 42, y, 4, 5, K[2]); } }
      for (let y = 0; y < 24; y++) { const w = Math.round(y * 1.75); px(c, 40 - w, y + 4, w * 2, 1, y > 20 ? K[2] : K[1]); px(c, 40 - w, y + 4, 2, 1, O); px(c, 38 + w, y + 4, 2, 1, O); if (w > 4) px(c, 42 - w, y + 4, 2, 1, K[0]); } px(c, 0, 27, 80, 4, O); px(c, 1, 27, 78, 2, K[0]);
      px(c, 35, 14, 10, 10, O); px(c, 36, 15, 8, 8, open ? '#68e8f8' : '#58608c'); px(c, 39, 16, 2, 6, open ? '#ffffff' : '#383c64');
      for (const x of [6, 20, 52, 66]) for (const d of [3, 5]) px(c, x + d, 33, .5, 35, K[2]); for (let i = 0; i < 9; i++) px(c, 4 + i * 8 + (i % 3), 71 + (i & 1) * 3, .5, 3, K[3]); patina(cv, biome === 'ruinas' ? null : PAL.pradera.g);
    });
  },
  keep() {
    return this.hd('keep', 212, 128, (c, cv) => {
      const K = ['#e4e0e8', '#b4b0c0', '#84809c', '#544e6c'], O = '#28243c'; c.translate(2, 0);
      const brick = (x, y, w, h) => { px(c, x, y, w, h, O); px(c, x + 1, y + 1, w - 2, h - 2, K[1]); for (let j = 0; j * 6 < h - 4; j++) for (let i = 0; i * 12 < w; i++) { const X = x + 1 + i * 12 + (j & 1) * 6; if (X < x + w - 2) px(c, X, y + 2 + j * 6, 1, Math.min(5, h - 4 - j * 6), K[2]); px(c, x + 1, y + 1 + j * 6, w - 2, 1, K[2]); } px(c, x + 1, y + 1, 3, h - 2, K[0]); px(c, x + w - 5, y + 1, 4, h - 2, K[2]); for (let i = 0; i * 10 < w - 6; i++) { px(c, x + i * 10, y - 6, 7, 8, O); px(c, x + 1 + i * 10, y - 5, 5, 6, K[0]); } };
      brick(24, 44, 160, 84); brick(74, 20, 60, 108); brick(0, 26, 36, 102); brick(172, 26, 36, 102);
      for (const x of [12, 184]) { px(c, x, 44, 10, 18, O); px(c, x + 1, 45, 8, 16, '#ffd868'); px(c, x + 4, 45, 2, 16, O); } for (const x of [44, 58, 142, 156]) { px(c, x, 64, 8, 14, O); px(c, x + 1, 65, 6, 12, '#ffc850'); }
      px(c, 88, 80, 32, 48, O); px(c, 90, 82, 28, 46, '#5c3830'); for (let i = 0; i < 5; i++) px(c, 90 + i * 6, 82, 1, 46, '#30202c'); px(c, 92, 92, 24, 2, '#d0a040'); px(c, 92, 114, 24, 2, '#d0a040');
      for (const x of [50, 140]) { px(c, x, 84, 18, 34, O); px(c, x + 1, 84, 16, 32, '#a82c48'); px(c, x + 1, 84, 16, 3, '#f0c850'); px(c, x + 6, 94, 6, 12, '#f0c850'); px(c, x + 3, 98, 12, 3, '#f0c850'); }
      patina(cv, PAL.bastion.g); const R = new RasterF(40, 40); R.grp(20, 20, 90, 1); R.disc(0, 0, 15, 15, ballTone(TRIM[2])); R.disc(0, 0, 11, 11, '#a82c48'); relieve(R); R.outline(O); c.drawImage(R.canvas(), 84, 34); c.drawImage(weaponSprite({ f: 'espada', t: ['forja'], st: 2, relic: 1 }, 30), 89, 39);
    });
  }
};
Tiles.malo = true; Object.assign(PAL, PAL_MAL);
