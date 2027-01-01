/* ============================================================
   MÓDULO 6 · TIPOGRAFÍA BITMAP Y PIEZAS DE INTERFAZ
   ============================================================ */
/* Fuente 5x7 por columnas (bit 0 = fila superior); ancho proporcional */
const GLYPH = (() => {
  const raw = `0000000000|00005F0000|0007000700|147F147F14|242A7F2A12|2313086462|3649562050|0000070000|001C224100|0041221C00|2A1C7F1C2A|08083E0808|0080603000|0008080800|0000606000|2010080402|3E5149453E|00427F4000|7249494946|2141494D33|1814127F10|2745454539|3C4A494931|4121110907|3649494936|464949291E|0000360000|0080763600|0814224100|1414141414|0041221408|0201590906|3E415D594E|7C1211127C|7F49494936|3E41414122|7F4141413E|7F49494941|7F09090901|3E41415173|7F0808087F|00417F4100|2040413F01|7F08142241|7F40404040|7F021C027F|7F0408107F|3E4141413E|7F09090906|3E4151215E|7F09192946|2649494932|03017F0103|3F4040403F|1F2040201F|3F4038403F|6314081463|0304780403|6159494D43|007F414100|0204081020|0041417F00|0402010204|4040404040|0003070000|2054547840|7F28444438|3844444428|384444287F|3854545418|00087E0902|18A4A49C78|7F08040478|00447D4000|2040403D00|7F10284400|00417F4000|7C04780478|7C08040478|3844444438|FC18242418|18242418FC|7C08040408|4854545424|04043F4424|3C4040207C|1C2040201C|3C4030403C|4428102844|4C9090907C|4464544C44|0008364100|0000770000|0041360800|0201020402`.split('|');
  const g = {}; const put = (ch, cols, dy = 0) => { while (cols.length > 1 && !cols[0]) cols.shift(); while (cols.length > 1 && !cols[cols.length - 1]) cols.pop(); g[ch] = { c: cols.map(v => dy >= 0 ? v << dy : v >> -dy), w: cols.length }; };
  raw.forEach((h, i) => put(String.fromCharCode(32 + i), h.match(/../g).map(x => parseInt(x, 16)), 2));  // 2 filas libres arriba para tildes
  g[' '] = { c: [0, 0], w: 2 };
  const acc = (ch, base, marks) => { const b = g[base], c = b.c.slice(); marks.forEach(([x, y]) => { x = Math.min(c.length - 1, Math.max(0, Math.round(x * (c.length - 1)))); c[x] |= 1 << y; }); g[ch] = { c, w: c.length }; };
  const lo = [[.75, 1], [.5, 2]], up = [[.75, 0], [.5, 1]];
  for (const [a, b] of [['á', 'a'], ['é', 'e'], ['ó', 'o'], ['ú', 'u']]) acc(a, b, lo);
  for (const [a, b] of [['Á', 'A'], ['É', 'E'], ['Í', 'I'], ['Ó', 'O'], ['Ú', 'U']]) acc(a, b, up);
  g['í'] = { c: [0x44 << 2, 0x7C << 2 | 4, 0x40 << 2 | 2], w: 3 };
  acc('ñ', 'n', [[0, 2], [.25, 1], [.5, 1], [.75, 2], [1, 1]]); acc('Ñ', 'N', [[0, 1], [.25, 0], [.5, 0], [.75, 1], [1, 0]]);
  acc('ü', 'u', [[.25, 2], [.75, 2]]); acc('Ü', 'U', [[.25, 0], [.75, 0]]);
  acc('ö', 'o', [[.25, 2], [.75, 2]]); g['←'] = { c: [64, 224, 496, 64, 64, 64, 64], w: 7 }; g['«'] = { c: [64, 160, 272, 64, 160, 272], w: 6 }; g['»'] = { c: [272, 160, 64, 272, 160, 64], w: 6 };
  g['¡'] = { c: [0x7D << 3], w: 1 }; g['¿'] = { c: [0x30, 0x48, 0x4D, 0x40, 0x20].map(v => v << 3), w: 5 };
  g[':'] = { c: [0x90, 0x90], w: 2 }; g[';'] = { c: [0x100, 0x90, 0x90].map((v, i) => i ? v : 0x100), w: 3 };
  g['…'] = { c: [0x100, 0, 0x100, 0, 0x100], w: 5 }; g['·'] = { c: [0x60], w: 1 }; g['—'] = { c: [32, 32, 32, 32, 32, 32], w: 6 };
  g['×'] = { c: [0x110, 0xA0, 0x40, 0xA0, 0x110], w: 5 }; g['►'] = { c: [0x1FC, 0xF8, 0x70, 0x20], w: 4 }; g['▲'] = { c: [0x80, 0xC0, 0xE0, 0xC0, 0x80], w: 5 }; g['▼'] = { c: [0x20, 0x60, 0xE0, 0x60, 0x20], w: 5 };
  g['★'] = { c: [0x90, 0x70, 0x7C, 0x70, 0x90].map(v => v << 1), w: 5 }; g['♥'] = { c: [0x38, 0x7C, 0xF8, 0x7C, 0x38], w: 5 };
  return g;
})();
const FH = 12;                                        // alto de línea
const _atlas = {};
function atlas(col) {
  if (_atlas[col]) return _atlas[col];
  const keys = Object.keys(GLYPH), c = mk(keys.length * 7, 11), x = c.getContext('2d'); x.fillStyle = col;
  keys.forEach((k, i) => { GLYPH[k].x = i * 7; GLYPH[k].c.forEach((v, cx) => { for (let y = 0; y < 11; y++) if (v >> y & 1) x.fillRect(i * 7 + cx, y, 1, 1); }); });
  return _atlas[col] = c;
}
const textW = s => { let w = 0; for (const ch of String(s)) w += (GLYPH[ch] || GLYPH['?']).w + 1; return Math.max(0, w - 1); };
const INK = '#e8dec8', PAPER = '#1d1a22', SH_D = '#07060a', SH_L = '#20242e', GOLD = '#ffd866';
/* y = borde superior de la línea (las mayúsculas empiezan en y+2) */
/* sobre las placas oscuras, los colores apagados se aclaran para que se lean */
const _cla = {}; const claro = c => _cla[c] ??= (() => { let q = c; for (let i = 0; i < 12; i++) { const [r, g, b] = rgb(q); if (r * .3 + g * .59 + b * .11 > 138) break; q = mix(q, '#ffe6c0', .12); } return q; })();
function text(s, x, y, col = INK, sh = col === INK ? SH_D : null, max = 1e9) {
  if (sh === SH_D) col = claro(col); else if (!sh) { const [r, g, b] = rgb(col), l = r * .3 + g * .59 + b * .11; if (l > 62 && l < 130) col = claro(col); }
  const cx = View.cx || text.cx; x = Math.round(x); y = Math.round(y);
  const go = (a, ox, oy) => { let px = x + ox, n = 0; for (const ch of String(s)) { if (n++ >= max) break; const g = GLYPH[ch] || GLYPH['?']; if (ch !== ' ') cx.drawImage(a, g.x, 0, g.w, 11, px, y + oy, g.w, 11); px += g.w + 1; } };
  if (sh) { const a = atlas(sh); go(a, 1, 0); go(a, 1, 1); go(a, 0, 1); }
  go(atlas(col), 0, 0);
}
const textR = (s, x, y, c, sh) => text(s, x - textW(s), y, c, sh);
const textC = (s, x, y, c, sh) => text(s, x - textW(s) / 2, y, c, sh);
function fit(s, w) { if (textW(s) <= w) return s; let o = s; while (o.length > 1 && textW(o + '…') > w) o = o.slice(0, -1); return o.trimEnd() + '…'; }
function wrap(s, w) {
  const out = []; for (const par of String(s).split('\n')) { let l = ''; for (const wd of par.split(' ')) { const t = l ? l + ' ' + wd : wd; if (textW(t) > w && l) { out.push(l); l = wd; } else l = t; } out.push(l); } return out;
}
const box = (x, y, w, h, c) => { const cx = View.cx; cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/* Ventanas con marco de acero y remaches */
const WIN = {
  papel: { bg: PAPER, bg2: '#15131a', a: '#07060a', b: '#5e4a34', c: '#a8865a', in: '#34291f' },
  noche: { bg: '#161a22', bg2: '#10131a', a: '#07060a', b: '#6e5430', c: '#c09a58', in: '#2a303c' },
  forja: { bg: '#24161a', bg2: '#1a1014', a: '#07060a', b: '#6e3a28', c: '#c07848', in: '#40262a' }
};
function win(x, y, w, h, st = 'papel') {
  const k = WIN[st]; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  box(x + 1, y, w - 2, h, k.a); box(x, y + 1, w, h - 2, k.a); box(x + 1, y + 1, w - 2, h - 2, k.b); box(x + 1, y + 1, w - 3, 1, k.c); box(x + 1, y + 1, 1, h - 3, k.c);
  box(x + 3, y + 3, w - 6, h - 6, k.in); box(x + 4, y + 4, w - 8, h - 8, k.bg); box(x + 4, y + h - 6, w - 8, 2, k.bg2);
  for (const [a, b] of [[x + 1, y + 1], [x + w - 4, y + 1], [x + 1, y + h - 4], [x + w - 4, y + h - 4]]) { box(a, b, 3, 3, k.a); box(a, b, 2, 2, k.c); }
}
/* botón: placa de hierro teñida, con canto de bronce; el elegido se enciende */
function button(x, y, w, h, label, sel, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const c = o.c || '#5c6c88', off = o.off, base = off ? '#26242a' : mix(c, '#141118', sel ? .42 : .64), n = Math.max(2, h - 4);
  box(x + 1, y, w - 2, h, '#07060a'); box(x, y + 1, w, h - 2, '#07060a'); box(x + 1, y + 1, w - 2, h - 2, sel ? '#d8a850' : off ? '#3a363c' : '#5e4a34'); box(x + 2, y + 2, w - 4, n, base);
  box(x + 2, y + 2, w - 4, Math.ceil(n * .4), mix(base, '#fff0d0', .07)); box(x + 2, y + 2 + Math.floor(n * .7), w - 4, n - Math.floor(n * .7), mix(base, '#000000', .28)); box(x + 2, y + 2, w - 4, 1, mix(base, '#fff0d0', .2));
  for (const X of [x + 1, x + w - 2]) for (const Y of [y + 1, y + h - 2]) box(X, Y, 1, 1, sel ? '#fff0c0' : '#a8865a');
  if (sel) { const p = Math.sin(Clock.t / 200) > 0 ? '#f0c870' : '#a87830'; box(x, y - 1, w, 1, p); box(x, y + h, w, 1, p); box(x - 1, y, 1, h, p); box(x + w, y, 1, h, p); }
  if (label) { const t = fit(label, w - 8), k = off ? '#8c8478' : sel ? '#fff4d8' : '#ddd0b8'; if (o.left) text(t, x + 6 + (o.pad || 0), y + (h - 11) / 2 - (o.up || 0), k, '#07060a'); else textC(t, x + w / 2, y + (h - 11) / 2 - (o.up || 0), k, '#07060a'); }
}
function typeTag(t, x, y, w = 36) { const c = mix(TYPES[t].c, '#1a141c', .38); box(x + 1, y, w - 2, 11, mix(c, '#000000', .35)); box(x, y + 1, w, 9, mix(c, '#000000', .35)); box(x + 1, y + 1, w - 2, 8, c); box(x + 1, y + 1, w - 2, 1, mix(c, '#ffffff', .4)); textC(TYPES[t].n, x + w / 2, y - 1, '#ffffff', mix(c, '#000000', .5)); }
function staTag(s, x, y) { const k = STATUS[s]; box(x, y, 21, 9, mix(k.c, '#000000', .3)); box(x + 1, y, 19, 8, k.c); textC(k.s, x + 11, y - 2, '#ffffff', mix(k.c, '#000000', .45)); }
const hpColor = r => r > .5 ? ['#7fa85a', '#4c7040'] : r > .2 ? ['#cf9a3c', '#8c6024'] : ['#c04434', '#7c2420'];
function hpBar(x, y, w, r, lab = true) {
  x = Math.round(x); y = Math.round(y); if (lab) { box(x, y - 2, 13, 9, '#4a3e34'); text('PS', x + 1, y - 3, '#ffd870'); x += 13; w -= 13; }
  box(x, y - 1, w, 6, '#4a3e34'); box(x + 1, y, w - 2, 4, '#120f16'); const n = r > 0 ? Math.max(1, Math.round((w - 2) * r)) : 0, c = hpColor(r); box(x + 1, y, n, 4, c[0]); box(x + 1, y + 3, n, 1, c[1]);
}
function xpBar(x, y, w, r) { box(x, y, w, 3, '#4a3e34'); box(x + 1, y + 1, w - 2, 1, '#120f16'); box(x + 1, y + 1, Math.round((w - 2) * r), 1, '#5c86b0'); }
function cursor(x, y) { text('►', x + (Math.sin(Clock.t / 130) > 0 ? 1 : 0), y, '#d84830', SH_D); }

/* Iconos de objetos 14x14 */
const _ic = {};
function itemIcon(id) {
  if (_ic[id]) return _ic[id]; const [k, c] = ITEMS[id].ic, R = new RasterF(16, 16), l = mix(c, '#ffffff', .55), d = mix(c, '#101020', .4); R.grp(8, 8, 90, 1);
  const b = ballTone([l, c, d]);
  if (k === 'seal') { R.disc(0, 0, 6.4, 6.4, d); R.disc(0, 0, 5.4, 5.4, b); R.poly([[4, 0], [0, 3], [-4, 0], [0, -3]], '#fff4c8'); R.disc(0, 0, 1.2, 1.2, d); }
  if (k === 'orb') { R.disc(0, 0, 6, 6, b); R.disc(2, -2, 1.6, 1.6, '#ffffff'); R.ring(0, 0, 3, 4, l, (x, y) => x < 0); }
  if (k === 'gem') R.poly([[6, 0], [2, 6], [-6, 0], [2, -6]], (u, v) => u > 2 ? l : v < -1 ? mix(c, '#ffffff', .3) : v < 2 ? c : d);
  if (k === 'zaah') { R.poly([[7, 0], [2, 5.5], [-6, 3], [-6, 0]], (u, v) => v > 3 ? '#40205c' : u > 3 ? '#c8a0ff' : '#7a4cc8'); R.poly([[7, 0], [2, -5.5], [-6, -3], [-6, 0]], (u, v) => v < -3 ? '#a06018' : u > 3 ? '#fff0b0' : '#e8a838'); R.poly([[6, -.6], [6, .6], [-5, .6], [-5, -.6]], '#ffffff'); }
  if (k === 'druse') for (const [u, v, h] of [[-5, -4, 7], [-5, 4, 8], [-5, 0, 12]]) R.poly([[u, v - 2.4], [u + h - 3, v - 2.4], [u + h, v], [u + h - 3, v + 2.4], [u, v + 2.4]], (a, q) => q < v - .6 ? l : q < v + 1 ? c : d);
  if (k === 'ingot') { R.poly([[2, -4], [2, 6], [-4, 7], [-4, -6]], c); R.poly([[5, -2], [5, 7], [2, 6], [2, -5]], l); R.poly([[-4, -6], [2, -5], [2, -7]], d); }
  if (k === 'bottle') { R.disc(-2, 0, 5, 5, b); R.strip(2, 6, 0, 2, 2, '#e8f0f4'); R.strip(5, 7, 0, 2.6, 2.6, '#a87848'); R.disc(-1, -2, 1.2, 1.2, '#ffffff'); }
  if (k === 'kit') { R.poly([[4, -7], [4, 7], [-6, 7], [-6, -7]], c); R.poly([[4, -7], [4, 7], [2, 7], [2, -7]], l); R.ring(4, 0, 2, 3.4, d, x => x > 0); R.strip(-4, 1, 0, 1, 1, '#ffffff'); R.strip(-2.2, -.4, 0, 3, 3, '#ffffff'); }
  if (k === 'cloth') { R.poly([[6, -6], [4, 6], [-6, 5], [-3, 0], [-6, -5]], (u, v) => (Math.floor(v + 8) % 4 === 0 ? d : c)); R.poly([[6, -6], [4, 6], [2, 6], [3, -6]], '#ffffff'); }
  if (k === 'spark') { R.poly([[7, 0], [1.5, 1.8], [0, 7], [-1.5, 1.8], [-7, 0], [-1.5, -1.8], [0, -7], [1.5, -1.8]], c); R.disc(0, 0, 2.2, 2.2, '#ffffff'); }
  relieve(R, .06); R.outline('#2c1a24'); return _ic[id] = R.canvas();
}

/* ---------- Lista genérica con teclado, ratón y táctil ---------- */
const rowH = () => View.touch ? 19 : 15;
/* Lo propio de la computadora: la tecla dibujada junto a lo que hace. En el celular no sale, y con control tampoco */
const conTeclas = () => !View.touch && !Input.padOn;
const teclita = (x, y, s) => { const w = textW(s) + 5; box(x, y, w, 12, '#07060a'); box(x + 1, y, w - 2, 10, '#e8dcc4'); box(x + 1, y + 10, w - 2, 1, '#a08c70'); text(s, x + 3, y, '#28201c', null); return w; };
/* botón con su tecla a la izquierda; sin teclado es el botón de siempre */
function buttonT(x, y, w, h, label, sel, o, s) { if (!conTeclas()) return button(x, y, w, h, label, sel, o); button(x, y, w, h, '', sel, o); const k = teclita(Math.round(x) + 4, Math.round(y + (h - 12) / 2), s); textC(fit(label, w - k - 9), Math.round(x + (w + k + 3) / 2), Math.round(y + (h - 11) / 2) - 1, o?.off ? '#8a8088' : '#fff4e0', '#18101c'); }
const teclaOk = () => Input.padOn ? 'A' : 'Z';
class List {
  constructor(o) { Object.assign(this, { cols: 1, cur: 0, scroll: 0, cancel: true }, o); }
  key(a) {
    const n = this.items.length, c = this.cols; let k = this.cur; if (!n) { if (a === 'b') { sfx('back'); this.onBack?.(); } return; }
    if (a === 'up') k -= c; else if (a === 'down') k += c; else if (a === 'left' && c > 1) k--; else if (a === 'right' && c > 1) k++;
    else if (a === 'a') return this.choose(k); else if (a === 'b' && this.cancel) { sfx('back'); return this.onBack?.(); } else return;
    if (k < 0) k = c > 1 ? this.cur : n - 1; if (k >= n) k = c > 1 ? (this.cur + c >= n && this.cur % c !== (n - 1) % c && Math.floor(this.cur / c) < Math.floor((n - 1) / c) ? n - 1 : this.cur) : 0;
    if (k !== this.cur) { this.cur = k; sfx('move'); this.onMove?.(k); }
  }
  choose(k) { this.cur = k; const it = this.items[k]; if (it?.off) { sfx('deny'); if (it.why) Toast.add(it.why); return; } sfx('ok'); this.onPick?.(it, k); }
  draw(x, y, w, h) {
    const rh = this.rh || rowH(), c = this.cols, vis = Math.max(1, Math.floor(h / rh)), rows = Math.ceil(this.items.length / c), cw = Math.floor(w / c); this.cur = clamp(this.cur, 0, Math.max(0, this.items.length - 1));
    const r = Math.floor(this.cur / c); if (r < this.scroll) this.scroll = r; if (r >= this.scroll + vis) this.scroll = r - vis + 1; this.scroll = clamp(this.scroll, 0, Math.max(0, rows - vis));
    for (let i = this.scroll * c; i < Math.min(this.items.length, (this.scroll + vis) * c); i++) {
      const ix = x + (i % c) * cw, iy = y + (Math.floor(i / c) - this.scroll) * rh, sel = i === this.cur && !this.blur; 
      zone(ix, iy, cw, rh, () => this.choose(i), () => { if (this.cur !== i) { this.cur = i; this.onMove?.(i); } });
      if (this.render) this.render(this.items[i], ix, iy, cw, rh, sel, i);
      else { if (sel) { box(ix, iy, cw, rh, this.hl || '#40301e'); cursor(ix + 3, iy + (rh - 11) / 2); } text(fit(this.items[i].n, cw - 14), ix + 11, iy + (rh - 11) / 2, this.items[i].off ? '#a8a498' : INK); }
    }
    if (this.scroll > 0) { textC('▲', x + w / 2, y - 7, '#d84830'); zone(...View.touch ? [x, y - 14, w, 16] : [x + w / 2 - 14, y - 10, 28, 12], () => this.key('up')); }
    if (this.scroll + vis < rows) { textC('▼', x + w / 2, y + vis * rh - 4, '#d84830'); zone(...View.touch ? [x, y + vis * rh - 3, w, 17] : [x + w / 2 - 14, y + vis * rh - 4, 28, 12], () => { for (let i = 0; i < 1; i++) this.cur = Math.min(this.items.length - 1, (this.scroll + vis) * c); this.onMove?.(this.cur); }); }
  }
}
