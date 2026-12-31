/* ============================================================
   MÓDULO 8 · MOSAICOS, OBJETOS Y EDIFICIOS (todo procedural)
   Suelo: g hierba  p camino  w agua  l lava  n nieve  a ceniza
          i losa helada  x hielo resbaladizo  c piedra  k alfombra
          W madera  b puente  v vacío
   Objetos: T árbol  H hierba alta  J hierba oscura  # roca  F valla
            f flores  B arbusto  r peñasco  L farol  K pilar  m setas  q estatua
   ============================================================ */
const PAL = {
  pradera: { g: ['#9ae67c', '#7cd468', '#5cb854', '#3a8c44'], tree: ['#a8e868', '#5cc054', '#349048', '#1e6238'], rock: ['#e4cc9c', '#c0a070', '#94744c', '#5e4632'], tall: ['#a4ec74', '#4cb858', '#2a8c4c', '#17603c'] },
  bosque: { g: ['#78cc70', '#58b45c', '#409a50', '#28703e'], tree: ['#7cd060', '#36964a', '#1f6e42', '#124a34'], rock: ['#c4c4a0', '#949878', '#687058', '#40483c'], tall: ['#88d868', '#38a050', '#1c7444', '#0e4e34'] },
  volcan: { g: ['#8c6c64', '#6e504e', '#583e40', '#3c2a30'], tree: ['#8c6860', '#604448', '#443038', '#281c26'], rock: ['#b47860', '#845048', '#5c3438', '#381e28'], tall: ['#ffb450', '#d8683c', '#94383a', '#5c2430'] },
  ruinas: { g: ['#ffffff', '#ecf4fc', '#ccdcf0', '#9cb4d8'], tree: ['#ffffff', '#c8e4f0', '#4c9088', '#285c64'], rock: ['#e0f0fc', '#a4c0dc', '#7090b8', '#445c88'], tall: ['#f4ffff', '#a4d8e8', '#5ca4c4', '#3c7098'] },
  bastion: { g: ['#90d07c', '#70b868', '#549c58', '#387448'], tree: ['#88cc70', '#409458', '#286c48', '#184a38'], rock: ['#dcd8dc', '#a8a4b4', '#787488', '#4a4658'], tall: ['#d8dcec', '#98a0bc', '#687094', '#444a6c'] },
  interior: { g: ['#d8b080', '#c09464', '#a07448', '#785030'], tree: ['#a8e868', '#5cc054', '#349048', '#1e6238'], rock: ['#d8c8b0', '#b09c84', '#847060', '#544440'], tall: ['#a4ec74', '#4cb858', '#2a8c4c', '#17603c'] },
  santuario: { g: ['#7078a0', '#585f88', '#454a70', '#303454'], tree: ['#a8e868', '#5cc054', '#349048', '#1e6238'], rock: ['#9ca4d0', '#6c74a4', '#4c5280', '#2e3258'], tall: ['#a4ec74', '#4cb858', '#2a8c4c', '#17603c'] }
};
const PATHC = { pradera: ['#fcecbc', '#f0d898', '#d8b470', '#a8844c'], bosque: ['#e4d0a0', '#d0b680', '#b0925c', '#7c6440'], volcan: ['#c09c84', '#a07c6c', '#806058', '#503a3c'], ruinas: ['#d8e8f4', '#bcd0e4', '#94acc8', '#6880a4'], bastion: ['#ece4d8', '#d4c8bc', '#aca098', '#746a70'] };
const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };

/* Todo el dibujo del juego usa un solo tamaño de pixel: bloques de 2×2. Cada bloque toma el color que más se repite; si empatan, el más oscuro, para no perder contornos */
function bloques(c) {
  const x = c.getContext('2d'), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), v = [0, 0, 0, 0], lum = p => (p & 255) * 3 + (p >> 8 & 255) * 6 + (p >> 16 & 255);
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
    const a = j * w + i, r = i + 1 < w ? 1 : 0, b = j + 1 < h ? w : 0; v[0] = d[a]; v[1] = d[a + r]; v[2] = d[a + b]; v[3] = d[a + b + r]; let q = v[0], m = -1;
    for (let k = 0; k < 4; k++) { let t = 0; for (let l = 0; l < 4; l++) if (v[l] === v[k]) t++; if (!(v[k] >>> 24)) t = t > 2 ? 9 : 0; if (t > m || t === m && lum(v[k]) < lum(q)) { m = t; q = v[k]; } }
    d[a] = d[a + r] = d[a + b] = d[a + b + r] = q;
  }
  x.putImageData(im, 0, 0);
}
const par = v => Math.round(v / 2) * 2;                      // a la rejilla de 2
/* Lo que se dibuja libre en cada cuadro (rayos, destellos) pasa por un lienzo a la mitad y se agranda */
let _gr = null;
function grueso(cx, fn) {
  const w = Math.ceil(View.W / 2), h = Math.ceil(View.H / 2); if (!_gr || _gr.width !== w || _gr.height !== h) _gr = mk(w, h);
  const g = _gr.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(.5, 0, 0, .5, 0, 0); g.globalAlpha = 1; fn(g);
  cx.save(); cx.imageSmoothingEnabled = false; cx.drawImage(_gr, 0, 0, w * 2, h * 2); cx.restore();
}
const Tiles = {
  cache: {},
  get(k, w, h, fn) { if (this.cache[k]) return this.cache[k]; const c = mk(w, h); fn(c.getContext('2d'), c); if (!/^(vig|halo|big)/.test(k)) bloques(c); return this.cache[k] = c; },
  /* textura de hierba/suelo base en coordenadas de mundo */
  base(c, X, Y, P, soft) {
    px(c, X, Y, 16, 16, P[1]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const h = hash2(X / 4 + i, Y / 4 + j, 3), x = X + i * 4 + (h * 97 | 0) % 2, y = Y + j * 4 + (h * 53 | 0) % 2;
      if (h < (soft ? .1 : .2)) { px(c, x, y + 1, 1, 1, P[2]); px(c, x + 1, y, 1, 1, P[2]); px(c, x + 2, y + 1, 1, 1, P[2]); }
      else if (h > .9) { px(c, x, y, 2, 1, P[0]); px(c, x + 1, y + 1, 1, 1, P[0]); }
    }
  },
  paint(c, map) {
    const P = PAL[map.biome], G = P.g, same = (a, b) => a === b || (a === 'p' && 'bcik'.includes(b)) || (a === 'w' && b === 'b') || (a === 'l' && b === 'b') || (a === 'w' && b === 'x' && map.id !== 'ruinas');
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const g = map.g[y][x], X = x * 16, Y = y * 16, at = (i, j) => map.g[clamp(y + j, 0, map.h - 1)][clamp(x + i, 0, map.w - 1)];
      if (g === 'v') { px(c, X, Y, 16, 16, map.biome === 'santuario' ? '#12142c' : '#181420'); continue; }
      if ('gna'.includes(g)) { this.base(c, X, Y, G, map.biome === 'ruinas'); if (g === 'a' && hash2(x, y, 9) > .8) { px(c, X + 3, Y + 5, 5, 1, G[3]); px(c, X + 7, Y + 6, 1, 4, G[3]); px(c, X + 8, Y + 9, 4, 1, G[3]); } continue; }
      if (g === 'c' || g === 'i') {
        const S = g === 'i' ? (map.biome === 'santuario' ? P.g : ['#e8f4fc', '#c4d8ec', '#a0bcd8', '#7090b8']) : ['#e8e4e4', '#ccc8cc', '#aca8b4', '#807c90']; px(c, X, Y, 16, 16, S[1]); const o = (x + y) & 1;
        px(c, X, Y, 16, 1, S[0]); px(c, X, Y + 15, 16, 1, S[2]); px(c, X + 15, Y, 1, 16, S[2]); if (o) { px(c, X + 7, Y, 1, 16, S[2]); px(c, X + 8, Y + 1, 1, 14, S[0]); } if (hash2(x, y, 2) > .75) { px(c, X + 4, Y + 6, 3, 1, S[2]); px(c, X + 6, Y + 7, 1, 3, S[2]); } if (hash2(x, y, 5) > .85) px(c, X + 10, Y + 10, 3, 2, S[2]); continue;
      }
      if (g === 'W') { px(c, X, Y, 16, 16, '#d8a870'); for (let j = 0; j < 4; j++) { px(c, X, Y + j * 4 + 3, 16, 1, '#b07c4c'); px(c, X + ((x * 5 + j * 7 + y * 3) % 16), Y + j * 4, 1, 3, '#b07c4c'); px(c, X, Y + j * 4, 16, 1, '#e8bc88'); } continue; }
      if (g === 'k') { const e = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(d => at(...d) !== 'k'); px(c, X, Y, 16, 16, '#b83848'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) & 1) px(c, X + i * 4 + 1, Y + j * 4 + 1, 2, 2, '#c85058'); if (e[0]) { px(c, X, Y, 2, 16, '#f0c450'); px(c, X + 2, Y, 1, 16, '#802838'); } if (e[1]) { px(c, X + 14, Y, 2, 16, '#f0c450'); px(c, X + 13, Y, 1, 16, '#802838'); } if (e[2]) px(c, X, Y, 16, 2, '#f0c450'); if (e[3]) px(c, X, Y + 14, 16, 2, '#f0c450'); continue; }
      if (g === 'b') { const v = at(0, -1) === 'b' || at(0, 1) === 'b' ? !(at(-1, 0) === 'b' && 'pb'.includes(at(1, 0))) && !'wl'.includes(at(0, -1)) : false; px(c, X, Y, 16, 16, '#a87048'); for (let i = 0; i < 4; i++) { if (v) { px(c, X, Y + i * 4, 16, 1, '#d09c68'); px(c, X, Y + i * 4 + 3, 16, 1, '#6c4430'); } else { px(c, X + i * 4, Y, 1, 16, '#d09c68'); px(c, X + i * 4 + 3, Y, 1, 16, '#6c4430'); } } if (!v && at(0, -1) !== 'b') { px(c, X, Y, 16, 2, '#7c5038'); px(c, X, Y, 16, 1, '#e0b480'); } if (!v && at(0, 1) !== 'b') { px(c, X, Y + 13, 16, 3, '#5c3828'); px(c, X, Y + 13, 16, 1, '#e0b480'); } continue; }
      /* terrenos con borde orgánico sobre el suelo base: p, w, l, x */
      this.base(c, X, Y, G, map.biome === 'ruinas');
      const D = (i, j) => !same(g, at(i, j)), L = D(-1, 0), Rr = D(1, 0), U = D(0, -1), B = D(0, 1), ul = D(-1, -1), ur = D(1, -1), dl = D(-1, 1), dr = D(1, 1);
      const C = g === 'p' ? PATHC[map.biome] || PATHC.pradera : g === 'w' ? ['#a8e4fc', '#58a8f0', '#3c84dc', '#2c5cb0'] : g === 'l' ? ['#ffe070', '#f88828', '#e05020', '#9c2820'] : ['#ffffff', '#c4ecfc', '#98d0f0', '#68a4d4'];
      const liq = g === 'w' || g === 'l', bank = liq ? [P.rock[1], P.rock[2], P.rock[3]] : null;
      for (let j0 = 0; j0 < 16; j0++) for (let i0 = 0; i0 < 16; i0++) {
        const i = i0 & 14, j = j0 & 14; let d = 99; const wob = Math.floor(hash2((X + i) >> 1, (Y + j) >> 1, 4) * 2);
        if (L) d = Math.min(d, i); if (Rr) d = Math.min(d, 14 - i); if (U) d = Math.min(d, liq ? j - 2 : j); if (B) d = Math.min(d, 14 - j);
        if (!L && !U && ul) d = Math.min(d, Math.max(i, liq ? j - 2 : j)); if (!Rr && !U && ur) d = Math.min(d, Math.max(14 - i, liq ? j - 2 : j)); if (!L && !B && dl) d = Math.min(d, Math.max(i, 14 - j)); if (!Rr && !B && dr) d = Math.min(d, Math.max(14 - i, 14 - j));
        const rc = (a, b, ci, cj) => { if (a && b) { const dx = ci ? 14 - i : i, dy = cj ? 14 - j : j; if (dx + dy < 6) d = Math.min(d, dx + dy - 3); } }; rc(L, U, 0, 0); rc(Rr, U, 1, 0); rc(L, B, 0, 1); rc(Rr, B, 1, 1);
        const lim = liq ? 1 : 1 + wob; if (d < lim) continue; let col;
        if (d < lim + 1) col = liq ? bank[0] : C[3]; else if (liq && d < lim + 2) col = bank[1]; else if (liq && U && j < 7 && d < lim + 4) col = bank[2]; else if (liq && d < lim + 3) col = C[0];
        else { const h = hash2(X + i0, Y + j0, 7); if (g === 'p') col = d < lim + 2.2 ? C[2] : h > .985 ? C[2] : h < .02 ? C[0] : C[1]; else if (g === 'x') col = ((X + i + Y + j) % 23 < 2) ? C[0] : ((X + i + Y + j) % 37 < 1) ? C[2] : C[1]; else col = d < lim + 5 ? C[1] : C[2]; }
        px(c, X + i0, Y + j0, 1, 1, col);
      }
    }
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.o[y][x] === '#') this.cliff(c, map, x, y);
  },
  cliff(c, map, x, y) {
    const R = PAL[map.biome].rock, X = x * 16, Y = y * 16, is = (i, j) => { const a = x + i, b = y + j; return a < 0 || b < 0 || a >= map.w || b >= map.h || map.o[b][a] === '#'; };
    const inside = map.biome === 'interior' || map.biome === 'santuario';
    if (!is(0, 1)) {                                    // cara frontal
      px(c, X, Y, 16, 16, R[1]); px(c, X, Y, 16, 3, R[0]); px(c, X, Y + 3, 16, 1, R[2]); px(c, X, Y + 13, 16, 3, R[2]); px(c, X, Y + 15, 16, 1, R[3]);
      if (inside) { for (let j = 0; j < 2; j++) { px(c, X, Y + 5 + j * 5, 16, 1, R[2]); px(c, X + (j ? 4 : 11), Y + 6 + j * 5 - 2, 1, 4, R[2]); } }
      else { for (let i = 0; i < 4; i++) { const h = hash2(x * 4 + i, y, 1); px(c, X + i * 4 + (h * 3 | 0), Y + 4 + (h * 4 | 0), 1, 6 + (h * 5 | 0), R[2]); px(c, X + i * 4 + 1 + (h * 3 | 0), Y + 5, 1, 4 + (h * 4 | 0), R[0]); } }
    } else {
      px(c, X, Y, 16, 16, inside ? R[3] : R[1]);
      if (!inside) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const h = hash2(x * 4 + i, y * 4 + j, 6); if (h < .22) { px(c, X + i * 4, Y + j * 4 + 1, 3, 1, R[2]); px(c, X + i * 4 + 2, Y + j * 4 + 2, 1, 2, R[2]); } else if (h > .84) px(c, X + i * 4, Y + j * 4, 2, 1, R[0]); }
      if (!is(0, -1)) { px(c, X, Y, 16, 2, R[0]); px(c, X, Y + 2, 16, 1, R[2]); }
    }
    if (!is(-1, 0)) { px(c, X, Y, 1, 16, R[3]); px(c, X + 1, Y, 2, 16, R[0]); } if (!is(1, 0)) { px(c, X + 15, Y, 1, 16, R[3]); px(c, X + 13, Y, 2, 16, R[2]); }
  },
  liquid(kind, f) {
    return this.get('liq' + kind + f, 16, 16, c => {
      const a = kind === 'w' ? ['#a8e0ff', '#78c0f8'] : ['#ffe878', '#ffb040'];
      for (const [x, y, w] of [[2, 4, 5], [10, 9, 4], [4, 13, 3]]) { const o = (f * 2 + x) % 16; px(c, o, y + (f & 1), w, 1, a[1]); px(c, (o + 1) % 16, y + (f & 1) - 1, Math.max(1, w - 3), 1, a[0]); }
      if (kind === 'l' && f % 2) { px(c, 11, 3, 3, 2, a[0]); px(c, 12, 2, 1, 1, '#ffffff'); }
    });
  },
  tall(biome, dark, f) {
    return this.get('tall' + biome + dark + f, 16, 18, c => {
      let P = PAL[biome].tall; if (dark) P = P.map(v => mix(v, biome === 'volcan' ? '#401040' : '#102848', .42)); px(c, 0, 4, 16, 13, P[2]);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const s = f ? ((i + r) & 1 ? 1 : 0) : 0, x = i * 4 + (r ? 2 : 0) - 1, y = r * 7 + 1; px(c, x + 1 + s, y, 1, 3, P[0]); px(c, x + 1, y + 3, 2, 5, P[1]); px(c, x, y + 4, 1, 5, P[1]); px(c, x + 3, y + 3, 1, 5, P[2]); px(c, x - 1 + s, y + 2, 1, 3, P[0]); px(c, x + 1, y + 7, 3, 2, P[3]); }
      px(c, 0, 16, 16, 1, P[3]);
    });
  },
  tree(biome, v) {
    return this.get('tree' + biome + v, 36, 44, (c, cv) => {
      const T = PAL[biome].tree, R = new Raster(36, 44); R.grp(18, 40, 90, 1);
      if (biome === 'ruinas') { R.strip(-1, 7, 0, 2.4, 2.4, (u, d) => d < 0 ? '#8c6850' : '#5c4238'); for (const [b, h, w] of [[4, 16, 12], [13, 13, 9.6], [22, 14, 7]]) R.poly([[b, -w], [b + h, 0], [b, w], [b - 2, w * .5], [b, 0], [b - 2, -w * .5]], (u, d) => { const z = hash2(u * 2 | 0, d | 0, b); return u > b + h * .45 - Math.abs(d) * .2 + z * 3 && d < w * .4 ? (z > .5 ? T[0] : T[1]) : d < -w * .2 ? mix(T[2], '#ffffff', .15) : d < w * .4 ? T[2] : T[3]; }); }
      else if (biome === 'volcan') {
        if (v % 2) { R.poly([[0, -10], [18, -6], [30, 0], [22, 5], [0, 10]], (u, d) => d < -2 - u * .08 ? T[0] : d < 3 ? T[1] : T[2]); R.poly([[0, 6], [14, 9], [0, 13]], T[2]); R.strip(3, 20, u => 1 + Math.sin(u) * .8, .6, .6, '#f88030'); }
        else { R.strip(-1, 22, u => Math.sin(u / 6) * 1.5, u => 3 - u * .06, u => 3 - u * .06, (u, d) => d < -.5 ? T[0] : T[2]); for (const [a, q, l] of [[12, -1, 10], [16, 1, 9], [21, -1, 6], [21, 1, 7]]) R.poly([[a, 0], [a + 3, 0], [a + l * .9 + 2, q * l], [a + l * .8, q * l]], q < 0 ? T[1] : T[2]); }
      } else {
        const big = biome === 'bosque' ? 1.1 : 1; R.strip(-1, 12, 0, 3, 3, (u, d) => d < -.8 ? '#b88450' : d < 1.2 ? '#8c5c38' : '#5c3828'); R.poly([[-1, -5], [4, -2], [4, 2], [-1, 5]], '#7c5034');
        const leaf = (x, y, u, d) => { const z = x * .55 - y * .8, n = hash2(Math.floor(u / 2), Math.floor(d / 2), v + 3) * .5 - .25; const q = z + n; return q > .55 ? T[0] : q > .02 ? T[1] : q > -.5 ? T[2] : T[3]; };
        if (biome === 'bastion') { R.octo(15, 0, 7, 7.5, leaf); R.octo(27, 0, 6, 6, leaf); R.octo(36, 0, 3.6, 3.6, leaf); }
        else { R.octo(15, -7, 6.5 * big, 7.4 * big, leaf); R.octo(15, 7, 6.5 * big, 7.4 * big, leaf); R.octo(20, 0, 7 * big, 12 * big, leaf); R.octo(28, 0, 7 * big, 8.4 * big, leaf); if (v % 3 === 0 && biome === 'pradera') for (const [u, d] of [[22, -6], [17, 6], [28, 3], [14, -8]]) { R.disc(u, d, 1.3, 1.3, '#f05848'); } }
      }
      if (biome === 'ruinas') R.outline(mix(T[3], '#101828', .45)); else R.tosco(mix(T[3], '#101828', .45)); c.drawImage(R.canvas(), 0, 0);
    });
  },
  obj(ch, biome, f = 0) {
    const G = PAL[biome].g, K = PAL[biome].rock;
    return this.get('o' + ch + biome + f, 16, 32, c => {
      const o = '#28242c';
      if (ch === 'F') { px(c, 0, 21, 16, 3, o); px(c, 0, 27, 16, 3, o); px(c, 0, 22, 16, 1, '#f0d8b0'); px(c, 0, 28, 16, 1, '#f0d8b0'); for (const x of [2, 10]) { px(c, x, 18, 4, 14, o); px(c, x + 1, 19, 2, 12, '#d8b488'); px(c, x + 1, 19, 1, 12, '#fff0d0'); } }
      if (ch === 'f') { const cs = biome === 'bosque' ? ['#f0e060', '#ffffff'] : biome === 'ruinas' ? ['#90c8f8', '#d8f0ff'] : biome === 'bastion' ? ['#e88cc8', '#fff0f8'] : [['#f06858', '#ffe060'], ['#ffffff', '#ffc840'], ['#c078e8', '#ffe8a0']][f >> 1 & 3] || ['#f06858', '#ffe060']; for (const [x, y] of [[3, 19], [10, 22], [5, 27], [12, 29]]) { const s = f & 1; px(c, x + s, y + 2, 1, 3, G[3]); px(c, x - 1 + s, y, 3, 1, cs[0]); px(c, x + s, y - 1, 1, 3, cs[0]); px(c, x + s, y, 1, 1, cs[1]); } }
      if (ch === 'm') for (const [x, y, q] of [[4, 24, 0], [10, 27, 1]]) { px(c, x - 1, y, 5, 3, o); px(c, x, y - 1, 3, 1, o); px(c, x, y, 3, 2, q ? '#e8a040' : '#d85048'); px(c, x, y, 1, 1, '#fff'); px(c, x, y + 3, 3, 2, '#f0e0c8'); }
      if (ch === 'B') { const R = new Raster(16, 32), T = PAL[biome].tree; R.grp(8, 31, 90, 1); R.octo(6, 0, 6, 7, (x, y, u, d) => { const z = x * .55 - y * .8 + hash2(u | 0, d | 0, 2) * .4; return z > .7 ? T[0] : z > .1 ? T[1] : T[2]; }); R.tosco(T[3]); c.drawImage(R.canvas(), 0, 0); }
      if (ch === 'r') { const R = new Raster(16, 32); R.grp(8, 31, 90, 1); R.octo(5, 0, 6.4, 7, (x, y) => { const z = x * .55 - y * .8; return z > .5 ? K[0] : z > -.1 ? K[1] : K[2]; }); R.tosco(K[3]); c.drawImage(R.canvas(), 0, 0); }
      if (ch === 'L') { px(c, 7, 12, 3, 19, o); px(c, 8, 12, 1, 18, '#707c90'); px(c, 5, 29, 7, 3, o); px(c, 6, 30, 5, 1, '#8890a0'); px(c, 4, 2, 9, 11, o); px(c, 5, 4, 7, 8, f ? '#ffe890' : '#ffd860'); px(c, 7, 5, 3, 6, '#ffffff'); px(c, 5, 3, 7, 1, '#707c90'); px(c, 7, 0, 3, 3, o); }
      if (ch === 'K') { px(c, 2, 2, 12, 30, K[3]); px(c, 3, 3, 10, 28, K[1]); px(c, 4, 3, 2, 28, K[0]); px(c, 10, 3, 3, 28, K[2]); for (const x of [7, 9]) px(c, x, 7, 1, 20, K[2]); px(c, 1, 1, 14, 5, K[3]); px(c, 2, 2, 12, 3, K[0]); px(c, 1, 27, 14, 5, K[3]); px(c, 2, 28, 12, 3, K[1]); }
      if (ch === 'q') { px(c, 2, 25, 12, 7, K[3]); px(c, 3, 26, 10, 5, K[1]); px(c, 3, 26, 10, 1, K[0]); c.drawImage(charSprite({ skin: 0, style: 4, hair: 0, tunic: 5 }, 'down', 0), -2, 4); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .62; px(c, 0, 0, 16, 26, K[1]); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    });
  },
  /* Entidades interactivas. st = estado (abierto, activo...) */
  ent(k, st, biome, o = {}) {
    return this.get(['e', k, st, biome, o.c || ''].join('_'), 24, 40, c => {
      const O = '#28242c', K = PAL[biome].rock, R = new Raster(24, 40); R.grp(12, 39, 90, 1); const fin = (l = O) => { R.outline(l); c.drawImage(R.canvas(), 0, 0); };
      if (k === 'sign') { R.strip(0, 7, 0, 1.6, 1.6, '#8c5c38'); R.strip(6, 15, 0, 7.4, 7.4, (u, d) => u > 14 ? '#f0c890' : u < 7 ? '#a06c40' : '#d09c64'); fin(); px(c, 7, 27, 9, 1, '#7c5034'); px(c, 7, 29, 7, 1, '#7c5034'); }
      if (k === 'chest') { const m = o.c === 'r' ? ['#b888f0', '#7848b8', '#503080'] : ['#e09858', '#b06838', '#784028']; R.strip(0, 7, 0, 7, 7, (u, d) => d < -3 ? m[0] : d < 4 ? m[1] : m[2]); if (st) { R.strip(8, 13, 0, 7, 7, '#4c2c28'); R.strip(7, 9, 0, 6, 6, '#1c1418'); } else R.strip(7, 12, 0, u => 7 - (u > 10.5 ? 1.5 : 0), u => 7 - (u > 10.5 ? 1.5 : 0), (u, d) => d < 0 ? m[0] : m[1]); R.strip(6, 7.4, 0, 7, 7, '#f0c850'); fin(); if (!st) { px(c, 11, 31, 3, 4, '#ffe890'); px(c, 12, 32, 1, 2, O); } }
      if (k === 'anvil') { R.strip(0, 3, 0, 6, 6, '#5c667c'); R.strip(3, 7, 0, 3.4, 3.4, '#48506a'); R.strip(7, 12, 0, 7, 8, (u, d) => u > 11 ? '#e8f0fc' : d < -3 ? '#a8b4cc' : '#7c88a4'); R.poly([[11.8, -7], [9, -11], [8, -7]], '#a8b4cc'); fin(); }
      if (k === 'forge') { R.strip(0, 26, 0, u => u > 16 ? 10 - (u - 16) * .5 : 10.6, u => u > 16 ? 10 - (u - 16) * .5 : 10.6, (u, d) => (Math.floor(u) % 5 === 0 || (Math.floor(d + 20 + (Math.floor(u / 5) & 1) * 4) % 8 === 0)) ? '#5c4448' : d < 0 ? '#a47c74' : '#84605c'); R.disc(6, 0, 6.4, 6.4, '#2c1820'); R.disc(4, 0, 4.4, 5, st ? '#ffe070' : '#ffb040'); R.disc(3, 0, 2.6, 3, '#ffffff'); fin(); px(c, 8 + st, 28, 1, 2, '#f87828'); px(c, 14 - st, 29, 1, 2, '#f87828'); }
      if (k === 'baul') { R.strip(0, 14, 0, 9, 9, (u, d) => Math.floor(u) === 8 ? '#f0c850' : Math.abs(d) > 7 ? '#8090b0' : u > 12 ? '#80a0d8' : d < 0 ? '#5078b8' : '#3c5c94'); fin(); px(c, 11, 29, 3, 4, '#ffe890'); px(c, 12, 30, 1, 2, O); }
      if (k === 'rock') { R.octo(7, 0, 7.6, 8, (x, y) => { const z = x * .55 - y * .8; return z > .5 ? K[0] : z > -.1 ? K[1] : K[2]; }); R.tosco(K[3]); c.drawImage(R.canvas(), 0, 0); for (const [x, y] of [[11, 25], [11, 26], [12, 27], [12, 28], [10, 29], [11, 29], [9, 30], [13, 29], [14, 30], [15, 31], [12, 31], [12, 32], [13, 33], [8, 27], [9, 28], [15, 27], [14, 28]]) px(c, x, y, 1, 1, O); }
      if (k === 'thorn') { for (let i = 0; i < 6; i++) { const a = i * 1.05; R.strip(0, 1, 0, 1, 1, '#2c5c34'); R.ring(6 + Math.sin(a * 2) * 3, Math.cos(a) * 4, 3.4, 4.8, i & 1 ? '#3c7c40' : '#285830', null); } for (const [u, d] of [[13, -4], [12, 5], [8, -8], [6, 8], [3, -7], [14, 1], [2, 5]]) R.poly([[u - 1, d - 1.2], [u + 2.4, d + (d > 0 ? 1.8 : -1.8)], [u - 1, d + 1.2]], '#d8e890'); R.disc(9, 2, 1.7, 1.7, '#d84878'); R.disc(4, -4, 1.7, 1.7, '#d84878'); fin('#14301c'); }
      if (k === 'monolith') { const g = st ? '#8cf8ff' : '#4c5478'; R.poly([[0, -8], [3, -7], [28, -5], [32, 0], [28, 5], [3, 7], [0, 8]], (u, d) => d < -3 ? '#a8a4c8' : d < 2 ? '#7c78a4' : '#585480'); R.ring(20, 0, 2, 3.2, g); R.strip(8, 15, 0, .6, .6, g); R.strip(12, 13, 0, 3, 3, g); R.strip(24, 26, 0, .6, .6, g); fin('#24203c'); }
      if (k === 'vein') { const col = o.c || '#98a0ac'; R.poly([[0, -9], [7, -9], [13, -3], [11, 4], [6, 9], [0, 9]], (u, d) => d < -3 ? K[1] : d < 3 ? K[2] : mix(K[2], K[3], .5)); if (!st) for (const [u, d] of [[4, -5], [8, -1], [3, 2], [6, 6], [9, -5], [2, -1]]) R.poly([[u - 1.6, d], [u, d - 1.6], [u + 2.2, d], [u, d + 1.6]], (a, b) => b < d ? mix(col, '#ffffff', .6) : col); fin(K[3]); }
      if (k === 'rune') { R.strip(0, 6, 0, 7, 7, (u, d) => d < 0 ? K[0] : K[1]); R.strip(6, 20, 0, 5, 5, (u, d) => d < -2 ? K[0] : d < 2 ? K[1] : K[2]); R.disc(22, 0, 5, 5.4, ballTone(st ? [TYPES[o.t].r[0], TYPES[o.t].r[1], TYPES[o.t].r[2]] : ['#8088a0', '#606880', '#484e68'])); R.disc(13, 0, 2.6, 2.6, TYPES[o.t].r[2]); fin('#24203c'); }
      if (k === 'gate') { R.strip(0, 20, 0, 9.6, 9.6, (u, d) => Math.floor(d + 20) % 5 === 0 ? '#e0e8f8' : Math.abs(u - 5) < 1 || Math.abs(u - 15) < 1 ? '#8c98b4' : '#343c54'); fin(); px(c, 10, 26, 5, 5, '#f0c850'); px(c, 12, 27, 1, 3, O); }
      if (k === 'freeze') { px(c, 8, 30, 8, 1, '#ffffff'); px(c, 7, 31, 10, 3, '#d8f4ff'); px(c, 8, 34, 8, 1, '#8cc8ec'); px(c, 10 + st, 28, 1, 2, '#ffffff'); px(c, 13, 27, 1, 3, '#ffffff'); }
      if (k === 'brillo') { px(c, 11, 33, 3, 3, '#f0c040'); px(c, 12, 30, 1, 9, '#fff8c0'); px(c, 8, 34, 9, 1, '#fff8c0'); px(c, 12, 34, 1, 1, '#ffffff'); }
      if (k === 'counter') { R.strip(0, 14, 0, 9, 9, (u) => u > 10 ? '#f0c890' : u > 9 ? '#8c5c38' : Math.floor(u) % 4 ? '#b87c4c' : '#98603c'); fin(); }
      if (k === 'shelf') { R.strip(0, 24, 0, 9, 9, (u) => Math.floor(u) % 8 === 0 ? '#d8a870' : '#6c4430'); fin(); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) px(c, 4 + i * 4, 18 + j * 8, 3, 4, ['#e06850', '#58a8d8', '#68b858', '#e8c050', '#a070c8'][(i * 2 + j * 3) % 5]); }
      if (k === 'rack') { R.strip(0, 22, 0, 9, 9, (u, d) => u > 20 || u < 2 || Math.abs(d) > 7.6 ? '#a86c44' : '#5c3c34'); fin(); for (let i = 0; i < 3; i++) { px(c, 6 + i * 5, 20, 2, 12, '#d8e4f0'); px(c, 5 + i * 5, 31, 4, 1, '#f0c850'); px(c, 6 + i * 5, 32, 2, 4, '#8c5c38'); } }
      if (k === 'bed') { R.strip(0, 20, 0, 8, 8, (u) => u > 15 ? '#fff8f0' : u > 13 ? '#f0f0f0' : u < 2 ? '#8c5c38' : '#d85858'); fin(); }
      if (k === 'table') { R.strip(3, 12, 0, 9, 9, (u) => u > 5 ? '#d8a870' : '#a06c44'); R.strip(0, 3, -6, 1.5, 1.5, '#8c5c38'); R.strip(0, 3, 6, 1.5, 1.5, '#8c5c38'); fin(); px(c, 9, 28, 4, 3, '#f8f4e8'); px(c, 14, 29, 3, 3, '#5888c8'); }
      if (k === 'plant') { R.strip(0, 7, 0, 4, 4, (u) => u > 5 ? '#e08858' : '#b86040'); R.disc(14, 0, 7, 6.4, (x, y, u, d) => hash2(u | 0, d | 0, 1) > .5 ? '#58b858' : '#38904c'); fin(); }
      if (k === 'barrel') { R.strip(0, 13, 0, u => 6 + Math.sin(u / 13 * 3.14), u => 6 + Math.sin(u / 13 * 3.14), (u, d) => Math.abs(u - 3) < .8 || Math.abs(u - 10) < .8 ? '#8890a0' : d < -2 ? '#d09c64' : d < 2 ? '#a87048' : '#7c5034'); fin(); }
      if (k === 'throne') { R.strip(0, 34, 0, 9, 9, (u, d) => Math.abs(d) > 6.6 || u > 31 ? '#f0c850' : u < 10 ? '#c84858' : '#982c44'); R.poly([[33, -9], [38, -9], [33, -4]], '#ffe890'); R.poly([[33, 9], [38, 9], [33, 4]], '#d09828'); R.poly([[33, -3], [39, 0], [33, 3]], '#ffe890'); fin(); }
    });
  },
  /* Edificios: tamaño en mosaicos; la puerta queda en la columna dx */
  house(w, h, dx, roof, icon) {
    return this.get(['house', w, h, dx, roof, icon].join('_'), w * 16 + 4, h * 16 + 14, c => {
      const W = w * 16, H = h * 16, T = 12, rf = { rojo: ['#ff9c74', '#e06048', '#b03c3c', '#782838'], azul: ['#94c0f8', '#5888d8', '#3c60ac', '#283c74'], verde: ['#a4e094', '#60b068', '#408450', '#285838'], morado: ['#d0a4f0', '#9468c8', '#684498', '#442c68'] }[roof], O = '#30202c', ry = Math.floor(H * .56) + T;
      c.translate(2, 0); px(c, 1, ry - 4, W - 2, H + T - ry + 3, O); px(c, 2, ry - 4, W - 4, H + T - ry + 2, '#f4e4c4'); px(c, 2, H + T - 5, W - 4, 4, '#a89484'); px(c, 2, H + T - 5, W - 4, 1, '#c8b8a4');
      px(c, 2, ry, W - 4, 3, '#c8a888'); for (let i = 0; i <= w; i++) { const X = clamp(i * 16 - 2, 2, W - 5); px(c, X, ry, 3, H + T - ry - 5, '#a06c48'); px(c, X, ry, 1, H + T - ry - 5, '#c89468'); }
      for (let i = 0; i < w; i++) if (i !== dx) { const X = i * 16 + 4, Y = ry + 5; px(c, X, Y, 8, 9, O); px(c, X + 1, Y + 1, 6, 7, '#80c8f0'); px(c, X + 1, Y + 1, 3, 3, '#d8f4ff'); px(c, X + 1, Y + 4, 6, 1, '#f8f0e0'); px(c, X - 1, Y + 9, 10, 2, '#a06c48'); }
      const D = dx * 16 + 2; px(c, D, H + T - 18, 12, 18, O); px(c, D + 1, H + T - 17, 10, 16, '#8c5030'); px(c, D + 2, H + T - 16, 8, 14, '#b87040'); px(c, D + 5, H + T - 16, 1, 14, '#8c5030'); px(c, D + 8, H + T - 9, 2, 2, '#f8d860');
      for (let y = T - 2; y < ry; y++) { const t = (y - T + 2) / (ry - T + 2), ins = Math.round((1 - t) * 6), row = Math.floor((y - T) / 5); for (let x = ins; x < W - ins; x++) { const e = (y - T + 100) % 5, br = (x + (row & 1) * 4) % 8; px(c, x, y, 1, 1, x === ins || x === W - ins - 1 || y === T - 2 ? rf[3] : e === 4 ? rf[2] : br === 0 ? rf[2] : e === 0 ? rf[0] : rf[1]); } }
      px(c, -2, ry - 1, W + 4, 3, O); px(c, -1, ry - 1, W + 2, 1, rf[0]); px(c, -1, ry, W + 2, 1, rf[2]); px(c, 5, T - 5, W - 10, 4, O); px(c, 6, T - 4, W - 12, 2, rf[0]);
      px(c, W - 22, 0, 10, 16, O); px(c, W - 21, 1, 8, 14, '#b08078'); px(c, W - 21, 1, 3, 14, '#d0a498'); px(c, W - 23, 0, 12, 3, O); px(c, W - 22, 1, 10, 1, '#8c94a4');
      if (icon) { const X = dx * 16 + 8, Y = ry - 9; const R = new Raster(20, 20); R.grp(10, 10, 90, 1); R.disc(0, 0, 8.4, 8.4, (x, y) => x - y > 0 ? '#fff4d0' : '#e8d4a0'); if (icon === 'yunque') { R.strip(1, 4, 0, 5, 5.4, '#58607c'); R.strip(-2, 1, 0, 2, 2, '#444a64'); R.strip(-4, -2, 0, 4, 4, '#58607c'); } else { R.disc(0, 0, 4.6, 4.6, ballTone(['#f0b068', '#d07838', '#984c28'])); R.strip(-2, 2, 0, .8, .8, '#fff'); R.strip(1.2, 2.2, 0, 2, 2, '#fff'); } R.outline(O); c.drawImage(R.canvas(), X - 10, Y - 10); }
    });
  },
  temple(open, biome) {
    return this.get('temple' + open + biome, 84, 78, c => {
      const K = biome === 'ruinas' ? ['#f0f8ff', '#b4cce4', '#7c98c0', '#465c88'] : ['#f0e8dc', '#c4b8b0', '#8c8090', '#524860'], O = '#28243c'; c.translate(2, 0);
      px(c, 0, 70, 80, 8, O); px(c, 1, 71, 78, 3, K[0]); px(c, 1, 74, 78, 3, K[2]); px(c, 4, 28, 72, 43, O); px(c, 5, 29, 70, 41, K[2]);
      for (const x of [6, 20, 52, 66]) { px(c, x, 28, 9, 43, O); px(c, x + 1, 29, 7, 41, K[1]); px(c, x + 1, 29, 2, 41, K[0]); px(c, x + 6, 29, 2, 41, K[2]); px(c, x - 1, 28, 11, 4, O); px(c, x, 29, 9, 2, K[0]); }
      px(c, 31, 42, 18, 29, O); if (open) { px(c, 32, 43, 16, 28, '#101024'); px(c, 34, 60, 12, 11, '#1c2450'); px(c, 36, 66, 8, 5, '#3c58a0'); } else { px(c, 32, 43, 16, 28, K[1]); px(c, 39, 43, 2, 28, K[3]); px(c, 32, 43, 16, 1, K[0]); for (const y of [50, 60]) { px(c, 34, y, 4, 5, K[2]); px(c, 42, y, 4, 5, K[2]); } }
      for (let y = 0; y < 24; y++) { const w = Math.round(y * 1.75); px(c, 40 - w, y + 4, w * 2, 1, y > 20 ? K[2] : K[1]); px(c, 40 - w, y + 4, 2, 1, O); px(c, 38 + w, y + 4, 2, 1, O); if (w > 4) px(c, 42 - w, y + 4, 2, 1, K[0]); } px(c, 0, 27, 80, 4, O); px(c, 1, 27, 78, 2, K[0]);
      px(c, 35, 14, 10, 10, O); px(c, 36, 15, 8, 8, open ? '#68e8f8' : '#58608c'); px(c, 39, 16, 2, 6, open ? '#ffffff' : '#383c64');
    });
  },
  keep() {
    return this.get('keep', 212, 128, c => {
      const K = ['#e4e0e8', '#b4b0c0', '#84809c', '#544e6c'], O = '#28243c'; c.translate(2, 0);
      const brick = (x, y, w, h) => { px(c, x, y, w, h, O); px(c, x + 1, y + 1, w - 2, h - 2, K[1]); for (let j = 0; j * 6 < h - 4; j++) for (let i = 0; i * 12 < w; i++) { const X = x + 1 + i * 12 + (j & 1) * 6; if (X < x + w - 2) px(c, X, y + 2 + j * 6, 1, Math.min(5, h - 4 - j * 6), K[2]); px(c, x + 1, y + 1 + j * 6, w - 2, 1, K[2]); } px(c, x + 1, y + 1, 3, h - 2, K[0]); px(c, x + w - 5, y + 1, 4, h - 2, K[2]); for (let i = 0; i * 10 < w - 6; i++) { px(c, x + i * 10, y - 6, 7, 8, O); px(c, x + 1 + i * 10, y - 5, 5, 6, K[0]); } };
      brick(24, 44, 160, 84); brick(74, 20, 60, 108); brick(0, 26, 36, 102); brick(172, 26, 36, 102);
      for (const x of [12, 184]) { px(c, x, 44, 10, 18, O); px(c, x + 1, 45, 8, 16, '#ffd868'); px(c, x + 4, 45, 2, 16, O); } for (const x of [44, 58, 142, 156]) { px(c, x, 64, 8, 14, O); px(c, x + 1, 65, 6, 12, '#ffc850'); }
      px(c, 88, 80, 32, 48, O); px(c, 90, 82, 28, 46, '#5c3830'); for (let i = 0; i < 5; i++) px(c, 90 + i * 6, 82, 1, 46, '#30202c'); px(c, 92, 92, 24, 2, '#d0a040'); px(c, 92, 114, 24, 2, '#d0a040');
      for (const x of [50, 140]) { px(c, x, 84, 18, 34, O); px(c, x + 1, 84, 16, 32, '#a82c48'); px(c, x + 1, 84, 16, 3, '#f0c850'); px(c, x + 6, 94, 6, 12, '#f0c850'); px(c, x + 3, 98, 12, 3, '#f0c850'); }
      const R = new Raster(40, 40); R.grp(20, 20, 90, 1); R.disc(0, 0, 15, 15, ballTone(TRIM[2])); R.disc(0, 0, 11, 11, '#a82c48'); R.outline(O); c.drawImage(R.canvas(), 84, 34); c.drawImage(weaponSprite({ f: 'espada', t: ['forja'], st: 2, relic: 1 }, 30), 89, 39);
    });
  }
};
