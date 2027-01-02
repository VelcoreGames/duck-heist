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

/* ---------- Herrería de los menús: todo se forja una vez en pixel fino y se guarda ---------- */
const _pz = new Map();
function placa(k, w, h, fn) { let c = _pz.get(k); if (c) return c; const P = new Pin(w * 2, h * 2); fn(P, w * 2, h * 2); c = P.canvas(); if (_pz.size > 400) _pz.delete(_pz.keys().next().value); _pz.set(k, c); return c; }
const alfa = (c, a) => ((u32(c) & 0xffffff) | Math.round(a * 255) << 24) >>> 0;
const BRONCE = ['#f4cf86', '#c8944c', '#8c5c2e', '#54341e', '#2a1a12'], HIERRO = ['#8c94a0', '#5c626e', '#3c404a', '#262830', '#14141a'];
/* Ventanas: placa oscura con marco de bronce biselado y esquineras con remache */
const WIN = {
  papel: { bg: '#211c22', bg2: '#131016', m: BRONCE, in: '#4a3a2c' },
  noche: { bg: '#1a1f2a', bg2: '#0e1118', m: ['#d8d0b8', '#94907c', '#5e5c54', '#383a3e', '#16181c'], in: '#343c4a' },
  forja: { bg: '#2a181a', bg2: '#170d10', m: ['#f8b878', '#cc7440', '#8a4428', '#50241a', '#260f10'], in: '#54302a' }
};
WIN.solida = { ...WIN.papel, op: 1 }; WIN.aviso = { ...WIN.noche, op: 1 };   // las que se abren encima de otra pantalla
function win(x, y, w, h, st = 'papel') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w < 6 || h < 6) return;
  View.cx.drawImage(placa(`win${st}${w}x${h}`, w, h, (P, W, H) => {
    const k = WIN[st], M = k.m, tin = '#08060a';
    P.area(0, 0, W, H, (i, j) => { const d = Math.min(i, j, W - 1 - i, H - 1 - j), e = Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j); if (e < 2) return 0; if (d < 1 || e < 3) return tin; const luz = j === d || i === d && j < H - 1 - i; if (d === 1) return luz ? M[j === d ? 0 : 1] : M[3]; if (d === 2) return rn(i, j) > .86 ? M[3] : luz ? M[2] : M[2]; if (d === 3) return luz ? M[3] : M[1]; if (d === 4) return tin; if (d === 5) return k.in;
      const v = (j - 6) / Math.max(1, H - 12), n = rn(i >> 1, j) * .5 + rn(i, j) * .5, q = v + (((i & 1) + (j & 1) * 2) / 4 - .4) * .22 + (n - .5) * .12; return alfa(mix(k.bg, k.bg2, clamp(Math.round(q * 6) / 6, 0, 1)), k.op || .94); });
    if (W > 60 && H > 44) for (const a of [0, 1]) for (const b of [0, 1]) for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) {
      if (i + j < 2 || i > 8 && j > 8 || i + j > 19) continue; const X = a ? W - 1 - i : i, Y = b ? H - 1 - j : j, bo = i + j < 3 || i === 0 || j === 0 || i + j > 18 || i === 8 && j > 8 || j === 8 && i > 8 || i === 14 || j === 14, r = Math.hypot(i - 5, j - 5), z = (a ? i - 5 : 5 - i) + (b ? j - 5 : 5 - j);
      P.set(X, Y, bo ? tin : r < 2.6 ? z > 0 ? M[0] : z < -1 ? M[3] : M[1] : r < 3.6 ? M[4] : i === 1 || j === 1 ? b ? M[3] : M[0] : rn(i + 31 * a, j + 17 * b) > .8 ? M[2] : M[1]);
    }
  }), x, y);
}
/* botón: lingote de hierro teñido, con canto de bronce; el elegido arde */
function button(x, y, w, h, label, sel, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const c = o.c || '#5c6c88', off = o.off, cx = View.cx, rem = label && !o.left && h > 10 && w - textW(label) > 26;
  if (sel) brasa(x, y, w, h);
  cx.drawImage(placa(`bot${w}x${h}${c}${sel ? 1 : 0}${off ? 1 : 0}${rem ? 1 : 0}`, w, h, (P, W, H) => {
    const base = off ? '#2a282e' : mix(c, sel ? '#5a2c10' : '#15121a', sel ? .34 : .56), M = off ? HIERRO.slice(1).concat('#0c0c10') : sel ? ['#fff0c0', '#f4c060', '#c07828', '#70401c', '#2a1408'] : BRONCE;
    P.area(0, 0, W, H, (i, j) => { const e = Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j), d = Math.min(i, j, W - 1 - i, H - 1 - j); if (e < 2) return 0; if (d < 1 || e < 4) return '#07060a'; const luz = j === d || i === d && j < H - 1 - i; if (d === 1) return luz ? M[j === d ? 0 : 1] : M[2]; if (d === 2) return luz ? M[3] : M[2]; if (d === 3) return '#0a080c';
      const v = (j - 4) / Math.max(1, H - 9), q = v + (((i & 1) + (j & 1) * 2) / 4 - .4) * .2 + (rn(i >> 1, j) - .5) * .14; if (j === 4) return mix(base, '#fff0d0', .34); if (j === H - 5) return mix(base, '#000000', .5); return q < .3 ? mix(base, '#fff0d0', .12) : q < .55 ? base : q < .8 ? mix(base, '#000000', .18) : mix(base, '#000000', .34); });
    if (rem) for (const X of [7, W - 9]) { const Y = (H >> 1) - 1; P.rect(X - 1, Y - 1, 4, 4, '#08060a'); P.rect(X, Y, 2, 2, M[1]); P.set(X, Y, M[0]); }
  }), x, y);
  if (label) { const t = fit(label, w - 8), k = off ? '#8c8478' : sel ? '#fff8e0' : '#e4d8c0'; if (o.left) text(t, x + 6 + (o.pad || 0), y + (h - 11) / 2 - (o.up || 0), k, '#07060a'); else textC(t, x + w / 2, y + (h - 11) / 2 - (o.up || 0), k, '#07060a'); }
}
/* resplandor de lo elegido, que respira */
function brasa(x, y, w, h) { const cx = View.cx, a = calmo() ? .8 : .6 + Math.sin(Clock.t / 210) * .3; for (let i = 3; i > 0; i--) { cx.globalAlpha = a * [0, .8, .34, .14][i]; cx.fillStyle = ['', '#ffc860', '#f08830', '#c04818'][i]; const e = i / 2; cx.fillRect(x - e + .5, y - e, w + e * 2 - 1, h + e * 2); cx.fillRect(x - e, y - e + .5, w + e * 2, h + e * 2 - 1); } cx.globalAlpha = 1; }
/* pestaña: la abierta queda encendida y unida a su panel; las demás, de hierro frío */
function pestana(x, y, w, h, label, on, ic = null, foco = false) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); if (foco) brasa(x, y, w, h);
  View.cx.drawImage(placa(`pes${w}x${h}${on ? 1 : 0}`, w, h, (P, W, H) => { const M = on ? ['#ffe0a0', '#e0a048', '#9c6028', '#5c3418', '#241208'] : HIERRO; P.area(0, 0, W, H, (i, j) => { const l = Math.min(i, W - 1 - i), e = l + j; if (!on && j < 2) return 0; const J = on ? j : j - 2, E = l + J; if (E < 5) return E < 4 ? 0 : '#07060a'; if (l < 1 || J < 1) return '#07060a'; if (J === 1 || E === 5) return M[0]; if (l === 1) return i < W / 2 ? M[1] : M[2]; if (J === 2) return M[2]; if (!on && j > H - 3) return '#07060a';
    const q = J / H + (((i & 1) + (j & 1) * 2) / 4 - .4) * .24 + (rn(i >> 1, j) - .5) * .14; return on ? q < .3 ? '#a8602c' : q < .6 ? '#844420' : q < .85 ? '#5c2e1a' : '#3c2016' : q < .35 ? '#383a44' : q < .7 ? '#2b2c35' : '#1e1e26'; }); }), x, y);
  const t = fit(label, w - (ic ? 22 : 5)), tw = textW(t) + (ic ? 18 : 0), tx = Math.round(x + (w - tw) / 2), ty = y + (h - 11) / 2 + (on ? 0 : 1); if (ic) icono(ic, tx - 1, Math.round(y + (h - 16) / 2 + (on ? 0 : 1)), 16); text(t, tx + (ic ? 18 : 0), ty, on ? '#fff4d8' : '#b8b4b0', '#07060a');
}
/* fila elegida: metal al rojo que se enfría hacia la derecha */
function fila(x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); View.cx.drawImage(placa(`fila${w}x${h}`, w, h, (P, W, H) => P.area(0, 0, W, H, (i, j) => { const e = Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j); if (e < 2) return 0; if (i < 3) return i === 0 ? '#a04818' : i === 1 ? '#ffc860' : '#e07c28'; if (j === 0) return alfa('#e8a048', .9 * (1 - i / W) + .1); if (j === H - 1) return alfa('#160a08', .8); const q = i / W + (((i & 1) + (j & 1) * 2) / 4 - .4) * .16 + (j / H - .4) * .1; return q < .12 ? '#7c3c1a' : q < .3 ? '#683420' : q < .55 ? '#522b20' : q < .8 ? '#41251f' : '#351f1e'; })), x, y);
}
/* línea de separación grabada */
const raya = (x, y, w) => { box(x, y, w, 1, '#0a080c'); View.cx.fillStyle = '#6c5032'; View.cx.fillRect(Math.round(x), Math.round(y) + .5, Math.round(w), .5); };
/* hueco para enseñar algo: nicho hundido con el color que se pida */
function nicho(x, y, w, h, c = '#3a2c34', c2 = '#120e14') { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); View.cx.drawImage(placa(`nicho${w}x${h}${c}${c2}`, w, h, (P, W, H) => P.area(0, 0, W, H, (i, j) => { const d = Math.min(i, j, W - 1 - i, H - 1 - j), luz = j === d || i === d && j < H - 1 - i; if (d === 0) return luz ? '#08060a' : '#7c5c38'; if (d === 1) return luz ? '#08060a' : '#2a1e18'; const r = Math.hypot((i - W / 2) / W, (j - H * .46) / H) * 1.7 + (((i & 1) + (j & 1) * 2) / 4 - .4) * .18 + (rn(i >> 1, j >> 1) - .5) * .1; return mix(c, c2, clamp(Math.round(r * 7) / 7, 0, 1)); })), x, y); }
/* Íconos esculpidos (arte/iconos.glsl): grandes de 24 y chicos de 16 */
const ICONOS = ['arsenal', 'mochila', 'codice', 'mapa', 'misiones', 'portador', 'guardar', 'opciones', 'salir', 'sonido', 'juego', 'pantalla', 'controles', 'partida', 'hazanas', 'mercado'], _ico = new Image(); _ico.src = 'data:image/webp;base64,' + ICO_IMG;
function icono(n, x, y, s = 24) { if (n === 'clanes') return View.cx.drawImage(ICO_CLAN(s), Math.round(x * 2) / 2, Math.round(y * 2) / 2); const i = ICONOS.indexOf(n), p = s * 2; if (i >= 0 && _ico.complete && _ico.width) View.cx.drawImage(_ico, i * 48, s === 24 ? 0 : 48, p, p, Math.round(x * 2) / 2, Math.round(y * 2) / 2, s, s); }
function typeTag(t, x, y, w = 36) { const c = mix(TYPES[t].c, '#1a141c', .38); box(x + 1, y, w - 2, 11, mix(c, '#000000', .35)); box(x, y + 1, w, 9, mix(c, '#000000', .35)); box(x + 1, y + 1, w - 2, 8, c); box(x + 1, y + 1, w - 2, 1, mix(c, '#ffffff', .4)); textC(TYPES[t].n, x + w / 2, y - 1, '#ffffff', mix(c, '#000000', .5)); }
function staTag(s, x, y) { const k = STATUS[s]; box(x, y, 21, 9, mix(k.c, '#000000', .3)); box(x + 1, y, 19, 8, k.c); textC(k.s, x + 11, y - 2, '#ffffff', mix(k.c, '#000000', .45)); }
const hpColor = r => r > .5 ? ['#7fa85a', '#4c7040'] : r > .2 ? ['#cf9a3c', '#8c6024'] : ['#c04434', '#7c2420'];
function hpBar(x, y, w, r, lab = true) {
  x = Math.round(x); y = Math.round(y); if (lab) { box(x, y - 2, 13, 9, '#4a3e34'); text('PS', x + 1, y - 3, '#ffd870'); x += 13; w -= 13; }
  box(x, y - 1, w, 6, '#4a3e34'); box(x + 1, y, w - 2, 4, '#120f16'); const n = r > 0 ? Math.max(1, Math.round((w - 2) * r)) : 0, c = hpColor(r); box(x + 1, y, n, 4, c[0]); box(x + 1, y + 3, n, 1, c[1]);
}
function xpBar(x, y, w, r) { box(x, y - 1, w, 4, '#07060a'); box(x + 1, y, w - 2, 2, '#26222a'); const n = Math.round((w - 2) * r); box(x + 1, y, n, 2, '#3c78b0'); box(x + 1, y, n, 1, '#8cc4ec'); }
function cursor(x, y) { text('►', x + (Math.sin(Clock.t / 130) > 0 ? 1 : 0), y, '#ffb040', SH_D); }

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
      else { if (sel) { fila(ix, iy, cw, rh); cursor(ix + 4, iy + (rh - 11) / 2); } text(fit(this.items[i].n, cw - 16), ix + 13, iy + (rh - 11) / 2, this.items[i].off ? '#a8a498' : INK); }
    }
    if (this.scroll > 0) { textC('▲', x + w / 2, y - 7 + (Clock.t % 800 < 400 ? 1 : 0), '#ffb040', '#07060a'); zone(...View.touch ? [x, y - 14, w, 16] : [x + w / 2 - 14, y - 10, 28, 12], () => this.key('up')); }
    if (this.scroll + vis < rows) { textC('▼', x + w / 2, y + vis * rh - 4 + (Clock.t % 800 < 400 ? 1 : 0), '#ffb040', '#07060a'); zone(...View.touch ? [x, y + vis * rh - 3, w, 17] : [x + w / 2 - 14, y + vis * rh - 4, 28, 12], () => { for (let i = 0; i < 1; i++) this.cur = Math.min(this.items.length - 1, (this.scroll + vis) * c); this.onMove?.(this.cur); }); }
  }
}
