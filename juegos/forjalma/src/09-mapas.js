/* ============================================================
   MÓDULO 9 · MUNDO: constructor de mapas, zonas y contenido
   ============================================================ */
class MapB {
  constructor(id, name, w, h, biome, base, o = {}) {
    Object.assign(this, { id, name, w, h, biome, ents: [], props: [], music: 'campo', bg: biome }, o); this.r = mulberry(id.length * 7919 + w * 31 + h);
    this.g = Array.from({ length: h }, () => Array(w).fill(base)); this.o = Array.from({ length: h }, () => Array(w).fill(' '));
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  G(c, x, y, w = 1, h = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.in(i, j)) this.g[j][i] = c; return this; }
  O(c, x, y, w = 1, h = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.in(i, j)) this.o[j][i] = c; return this; }
  border(c, t = 2) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (x < t || y < t || x >= this.w - t || y >= this.h - t) this.o[y][x] = c; return this; }
  /* abre un corredor siguiendo puntos ortogonales; g = suelo a pintar */
  road(pts, wd = 2, g = 'p') { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], x0 = Math.min(a, c), y0 = Math.min(b, d), w = Math.abs(a - c) + wd, h = Math.abs(b - d) + wd; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (this.in(x, y)) { this.o[y][x] = ' '; if (g) this.g[y][x] = 'wl'.includes(this.g[y][x]) ? 'b' : g; } } return this; }
  blob(c, cx, cy, rx, ry, lay = 'g', j = .35) { const s = this.r() * 99; for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (this.in(x, y)) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (hash2(x, y, s | 0) - .5) * j; if (d <= 1) { this[lay][y][x] = c; if (lay === 'g') this.o[y][x] = ' '; } } return this; }
  /* siembra decoración; la sólida nunca tapa entidades ni estrecha pasos */
  scatter(c, x, y, w, h, p, on = 'gna') {
    const solid = 'TBr'.includes(c), free = (i, j) => {
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.max(Math.abs(a), Math.abs(b)) < 2 && this.in(i + a, j + b) && 'T#BrFKLq'.includes(this.o[j + b][i + a])) return false;
      return !this.ents.some(e => Math.abs(e.x - i) <= 1 && e.y - j <= 1 && e.y - j >= -3) && !this.props.some(q => i >= q.x - 1 && i <= q.x + q.w && j >= q.y - 1 && j <= q.y + q.h + 3);
    };
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.in(i, j) && this.o[j][i] === ' ' && on.includes(this.g[j][i]) && this.r() < p && (!solid || free(i, j)) && !this.ents.some(e => e.x === i && e.y === j)) this.o[j][i] = c;
    return this;
  }
  E(k, x, y, o = {}) { const e = { k, x, y, ...o }; e.id = e.id || `${this.id}_${k}_${x}_${y}`; this.ents.push(e); if (this.in(x, y) && 'THJFBr#LKqfm'.includes(this.o[y][x])) this.o[y][x] = ' '; return this; }
  prop(kind, x, y, w, h, o = {}) { this.props.push({ kind, x, y, w, h, ...o }); this.O(' ', x, y, w, h); return this; }
  exits(list, to, dx, dy, dir) { list.forEach(([x, y]) => this.E('warp', x, y, { to, tx: x + dx, ty: y + dy, dir, edge: 1 })); return this; }
}
const L = (skin, style, hair, tunic, cape) => ({ skin, style, hair, tunic, cape });
const MAPS = {};
const addMap = m => MAPS[m.id] = m;

/* ---------- ALDEA YUNQUE ---------- */
(() => {
  const m = new MapB('aldea', 'Aldea Yunque', 34, 28, 'pradera', 'g', { music: 'aldea', safe: 1 }); m.border('T', 2);
  m.road([[16, 0], [16, 22]]).road([[7, 13], [26, 13]]).road([[7, 22], [24, 22]]).road([[7, 10], [7, 13]]).road([[24, 10], [24, 13]]);
  m.G('p', 14, 11, 6, 6).G('w', 16, 13, 2, 2); m.G('c', 15, 12, 4, 1).G('c', 15, 15, 4, 1).G('c', 15, 13, 1, 2).G('c', 18, 13, 1, 2);
  m.prop('house', 4, 5, 7, 5, { dx: 3, roof: 'rojo', icon: 'yunque' }).prop('house', 21, 5, 6, 5, { dx: 3, roof: 'azul', icon: 'sello' }).prop('house', 5, 17, 5, 5, { dx: 2, roof: 'verde' }).prop('house', 22, 17, 5, 5, { dx: 2, roof: 'morado' });
  m.E('warp', 7, 9, { to: 'herreria', tx: 6, ty: 8, dir: 'up', door: 1 }).E('warp', 24, 9, { to: 'tienda', tx: 5, ty: 6, dir: 'up', door: 1 }).E('warp', 7, 21, { to: 'casa_j', tx: 4, ty: 6, dir: 'up', door: 1 }).E('warp', 24, 21, { to: 'casa_a', tx: 4, ty: 6, dir: 'up', door: 1 });
  m.exits([[16, 0], [17, 0]], 'pradera', 6, 34, 'up');
  m.G('w', 10, 24, 4, 2); m.O('T', 28, 14, 4, 1).O('T', 28, 15, 1, 6).O('T', 28, 20, 4, 1); m.E('thorn', 28, 17).E('chest', 30, 17, { loot: { kit: 3, nucleo_natura: 1 } });
  m.O('F', 12, 6, 2, 1).O('F', 19, 6, 2, 1).O('L', 13, 12).O('L', 20, 12).O('L', 13, 16).O('L', 20, 16);
  m.E('sign', 9, 11, { text: 'HERRERÍA DE BRASA\nReparación gratis, Forja y Baúl de Armas.' }).E('sign', 22, 11, { text: 'TIENDA DEL SELLO\nTodo lo que un Portador necesita.' }).E('sign', 19, 3, { text: 'Norte: Pradera del Filo.\n¡No entres en la hierba alta sin un arma!' });
  m.E('npc', 12, 19, { look: L(1, 1, 3, 3), dir: 'down', wander: 1, talk: 'nina' }).E('npc', 21, 14, { look: L(2, 0, 4, 1), dir: 'left', wander: 1, talk: 'viejo' }).E('npc', 18, 5, { look: L(3, 4, 0, 5), dir: 'down', talk: 'guardia' }).E('npc', 19, 18, { look: L(2, 3, 4, 7), dir: 'left', talk: 'retadora' }).E('barrel', 11, 9).E('barrel', 27, 9);
  m.scatter('f', 2, 2, 30, 24, .09).scatter('B', 3, 3, 28, 22, .015); addMap(m);
})();
const room = (id, name, w, h, back, o = {}) => { const m = new MapB(id, name, w, h, 'interior', 'W', { music: 'aldea', safe: 1, indoor: 1, ...o }); m.O('#', 0, 0, w, 2); const x = w >> 1; m.G('k', x, h - 1).E('warp', x, h - 1, { to: back[0], tx: back[1], ty: back[2], dir: 'down', mat: 1 }); return addMap(m); };
room('herreria', 'Herrería de Brasa', 13, 10, ['aldea', 7, 10]).E('shelf', 1, 2).E('forge', 3, 2, { use: 'forja' }).E('anvil', 5, 4, { anvil: 'aldea' }).E('npc', 5, 3, { look: L(3, 3, 3, 4), dir: 'down', talk: 'brasa' }).E('baul', 8, 2, { use: 'baul' }).E('rack', 10, 2).E('rack', 11, 2).E('barrel', 11, 8).E('barrel', 1, 8).E('plant', 12, 5).G('k', 5, 5, 3, 1).G('k', 6, 5, 1, 5);
room('tienda', 'Tienda del Sello', 10, 8, ['aldea', 24, 10]).E('counter', 2, 3, { talk: 'tienda' }).E('counter', 3, 3, { talk: 'tienda' }).E('counter', 4, 3, { talk: 'tienda' }).E('counter', 5, 3, { talk: 'tienda' }).E('npc', 4, 2, { look: L(1, 5, 0, 3), dir: 'down', talk: 'tienda' }).E('shelf', 0, 2).E('shelf', 7, 2).E('shelf', 8, 2).E('shelf', 9, 2).E('barrel', 9, 6).E('plant', 0, 6);
room('casa_j', 'Tu casa', 8, 8, ['aldea', 7, 22]).E('bed', 1, 2).E('shelf', 3, 2).E('shelf', 4, 2).E('table', 5, 4).E('plant', 7, 2).E('npc', 6, 4, { look: L(1, 3, 4, 6), dir: 'left', talk: 'abuela' });
room('casa_a', 'Casa del cronista', 8, 8, ['aldea', 24, 22]).E('shelf', 0, 2).E('shelf', 1, 2).E('shelf', 2, 2).E('shelf', 6, 2).E('shelf', 7, 2).E('table', 3, 4).E('npc', 4, 4, { look: L(0, 1, 4, 5), dir: 'down', talk: 'cronista' }).E('plant', 7, 6);

/* ---------- PRADERA DEL FILO ---------- */
(() => {
  const m = new MapB('pradera', 'Pradera del Filo', 46, 36, 'pradera', 'g', { music: 'campo' }); m.border('T', 2);
  m.O('#', 40, 2, 2, 32).O('T', 2, 2, 42, 1);
  for (let y = 2; y < 25; y++) { const c = 33 + Math.round(Math.sin(y / 4)); m.G('w', c, y, 3, 1).O(' ', c, y, 3, 1); } m.blob('w', 33, 28, 5.4, 4.4, 'g', .2); m.G('g', 32, 27, 3, 3);
  m.road([[22, 35], [22, 17]]).road([[0, 17], [43, 17]]).road([[22, 17], [22, 9]]).road([[43, 17], [45, 17]]); m.O('#', 40, 18, 2, 1).G('g', 42, 18, 4, 1).O('T', 44, 18, 2, 1).O('T', 44, 19, 2, 1);
  m.exits([[22, 35], [23, 35]], 'aldea', -6, -34, 'down').exits([[0, 17], [0, 18]], 'bosque', 39, 3, 'left').exits([[45, 17]], 'volcan', -44, 1, 'right');
  m.prop('temple', 20, 4, 5, 5, { flag: 'mono_pradera' }).E('warp', 22, 8, { to: 'sant_pradera', tx: 5, ty: 10, dir: 'up', door: 1, need: 'mono_pradera', closed: 'La puerta está sellada. Un monolito vibra cerca...' }).E('monolith', 26, 9, { id: 'mono_pradera' });
  m.G('p', 21, 9, 5, 2); m.O('H', 5, 5, 11, 8).O('H', 26, 11, 6, 5).O('H', 4, 22, 11, 9).O('H', 26, 20, 4, 4).O('J', 7, 26, 6, 4).O(' ', 9, 8, 3, 2);
  m.O('T', 3, 13, 9, 2).O('T', 16, 23, 1, 9).O('T', 26, 26, 1, 6);
  m.E('rock', 40, 7, { id: 'roca_prad1' }).E('rock', 41, 7, { id: 'roca_prad2' }).O(' ', 38, 6, 2, 3).O(' ', 42, 4, 2, 13).O('H', 42, 9, 2, 5).E('guard', 40, 17, { look: L(2, 4, 0, 1), dir: 'left', need: 1, talk: 'guardia_volcan', hx: 39, hy: 19 }).O(' ', 39, 19).O(' ', 41, 17);
  m.G('g', 27, 23, 1, 11).G('w', 28, 27, 4, 3).O(' ', 27, 23, 1, 11).E('freeze', 28, 28, { id: 'hielo_prad', tiles: [[28, 28], [29, 28], [30, 28], [31, 28]] }).E('chest', 33, 28, { loot: { piedra_abisal: 1, drusa: 1 }, c: 'r' });
  m.E('anvil', 19, 20, { anvil: 'pradera' }).E('npc', 17, 20, { look: L(4, 5, 0, 4), dir: 'right', talk: 'mercader' }).O(' ', 16, 19, 5, 3);
  m.E('vein', 14, 11, { metal: 'hierro' }).E('vein', 30, 6, { metal: 'hierro' }).E('vein', 12, 32, { metal: 'hierro' }).E('vein', 43, 5, { metal: 'acero' });
  m.E('chest', 4, 4, { loot: { sello_b: 5 } }).E('chest', 37, 31, { loot: { nucleo_rayo: 1, hierro: 3 } }).E('chest', 43, 13, { loot: { sello_t: 3 } });
  m.E('trainer', 25, 24, { t: 'p1', dir: 'left', sight: 4 }).E('trainer', 13, 16, { t: 'p2', dir: 'down', sight: 3 }).E('trainer', 30, 19, { t: 'p3', dir: 'up', sight: 3 });
  m.E('sign', 24, 19, { text: 'PRADERA DEL FILO\nOeste: Bosque Esmeralda. Este: Paso Volcánico.\nNorte: Santuario de la Pradera.' }).E('sign', 18, 7, { text: 'Solo el Rayo, la Luz o la Sombra despiertan a los monolitos antiguos.' });
  m.E('gate', 8, 2, { id: 'puerta_bastion', closed: 'La puerta está cerrada desde el otro lado.' }).O(' ', 8, 3).O(' ', 8, 0, 1, 2).O('T', 9, 2).E('warp', 8, 0, { to: 'bastion', tx: 16, ty: 38, dir: 'up', edge: 1 }).O(' ', 8, 3, 1, 3);
  m.scatter('f', 2, 3, 38, 31, .07).scatter('B', 3, 3, 36, 30, .02).scatter('T', 3, 3, 36, 30, .02); addMap(m);
})();
const shrine = (id, name, w, h, back, o = {}) => { const m = new MapB(id, name, w, h, 'santuario', 'i', { music: 'ruinas', indoor: 1, bg: 'santuario', ...o }); m.O('#', 0, 0, w, 2).O('#', 0, 0, 1, h).O('#', w - 1, 0, 1, h); const x = w >> 1; m.G('k', x, 3, 1, h - 3).O('#', 0, h - 1, x, 1).O('#', x + 1, h - 1, w - x - 1, 1).E('warp', x, h - 1, { to: back[0], tx: back[1], ty: back[2], dir: 'down', mat: 1 }); return addMap(m); };
shrine('sant_pradera', 'Santuario de la Pradera', 11, 12, ['pradera', 22, 9]).O('K', 2, 4).O('K', 8, 4).O('K', 2, 7).O('K', 8, 7).E('chest', 5, 3, { c: 'r', weapon: ['espada', 'luz', 14, { nick: 'Tizona', relic: 1 }] }).E('chest', 2, 9, { loot: { drusa: 1 } }).E('sign', 7, 9, { text: 'Cuando el acero recuerda la luz, Zaah despierta.' });

/* ---------- BOSQUE ESMERALDA ---------- */
(() => {
  const m = new MapB('bosque', 'Bosque Esmeralda', 41, 42, 'bosque', 'g', { music: 'bosque' }); m.O('T', 0, 0, 41, 42);
  const cl = (x, y, w, h) => m.O(' ', x, y, w, h);
  m.road([[40, 20], [30, 20], [30, 30], [16, 30], [16, 21], [8, 21]]).road([[30, 20], [30, 9], [20, 9], [20, 0]]);
  cl(33, 14, 6, 14); m.O('H', 34, 14, 5, 5).O('H', 33, 23, 6, 5); cl(23, 12, 6, 7); m.O('H', 23, 12, 6, 7); cl(19, 24, 10, 5); m.O('H', 19, 24, 10, 5).O('J', 21, 25, 6, 3); cl(22, 29, 2, 1); cl(29, 12, 1, 2); cl(18, 33, 14, 6); m.O('J', 19, 34, 9, 4);
  cl(4, 14, 13, 12); m.G('p', 7, 15, 6, 8).O('B', 6, 15).O('B', 13, 15).O('L', 6, 18).O('L', 13, 18); m.E('trainer', 9, 16, { t: 'm1', dir: 'down', sight: 0, boss: 1 });
  m.O('T', 20, 5, 2, 1).O(' ', 20, 5).E('guard', 20, 5, { look: L(0, 4, 1, 3), dir: 'down', need: 2, talk: 'guardia_ruinas', hx: 19, hy: 7 }); m.O(' ', 19, 7);
  m.road([[30, 9], [30, 2], [22, 2]], 2, null).G('w', 25, 1, 3, 5).O(' ', 25, 1, 3, 5).O('T', 25, 5, 3, 1).O('T', 24, 1, 5, 1).E('freeze', 27, 3, { id: 'hielo_bos', tiles: [[25, 3], [26, 3], [27, 3]] }); cl(32, 3, 5, 6); m.O('H', 32, 3, 5, 6);
  cl(4, 29, 8, 8); m.road([[12, 31], [16, 31]], 1, null).E('thorn', 12, 31, { id: 'zarza_bos' }).E('chest', 5, 33, { c: 'r', weapon: ['guadana', 'sombra', 13, { nick: 'Lamento', relic: 1 }] }).E('vein', 9, 30, { metal: 'acero' }).O('m', 7, 35).O('m', 9, 34);
  m.G('w', 34, 32, 4, 4).O(' ', 33, 31, 6, 6).O('B', 33, 31); m.road([[31, 33], [33, 33]], 1, null);
  m.E('anvil', 28, 32, { anvil: 'bosque' }).E('npc', 26, 32, { look: L(4, 5, 0, 4), dir: 'right', talk: 'mercader' }).O(' ', 25, 32, 7, 2);
  m.E('vein', 38, 15, { metal: 'hierro' }).E('vein', 20, 38, { metal: 'acero' }).E('vein', 36, 4, { metal: 'acero' }).E('chest', 30, 38, { loot: { piedra_umbria: 1 } }).E('chest', 24, 18, { loot: { kit2: 2, pano: 2 } }).E('chest', 34, 8, { loot: { nucleo_hielo: 1, nucleo_agua: 1 } });
  m.E('trainer', 32, 24, { t: 'b1', dir: 'left', sight: 3 }).E('trainer', 25, 29, { t: 'b2', dir: 'down', sight: 3 }).E('trainer', 18, 26, { t: 'b3', dir: 'left', sight: 3 }).E('trainer', 29, 15, { t: 'b4', dir: 'right', sight: 3 });
  m.E('sign', 38, 19, { text: 'BOSQUE ESMERALDA\nOeste: Claro de Silvana, Maestra de Forja.\nNorte: Ruinas Heladas.' }).E('sign', 17, 20, { text: 'Claro de la Segadora.\nDuelo táctico 1 contra 1.' });
  m.exits([[40, 20], [40, 21]], 'pradera', -39, -3, 'right').exits([[20, 0], [21, 0]], 'ruinas', 0, 36, 'up');
  m.scatter('f', 2, 2, 37, 38, .05).scatter('m', 2, 2, 37, 38, .05); addMap(m);
})();

/* ---------- PASO VOLCÁNICO ---------- */
(() => {
  const m = new MapB('volcan', 'Paso Volcánico', 42, 36, 'volcan', 'a', { music: 'volcan' }); m.O('#', 0, 0, 42, 36); const cl = (x, y, w, h) => m.O(' ', x, y, w, h);
  m.road([[0, 17], [10, 17], [10, 28], [24, 28], [24, 16], [34, 16], [34, 9]]); cl(6, 12, 9, 10); cl(8, 24, 8, 8); cl(20, 22, 9, 9); cl(28, 13, 10, 8); cl(30, 3, 10, 8);
  m.O('H', 6, 19, 4, 3).O('H', 12, 12, 3, 4).O('H', 8, 24, 2, 8).O('H', 13, 24, 3, 3).O('H', 20, 22, 4, 5).O('J', 26, 24, 3, 6).O('H', 31, 18, 6, 3);
  cl(14, 5, 12, 11); m.blob('l', 20, 10, 5.4, 4.6, 'g', .15); m.G('a', 19, 9, 3, 3).road([[10, 12], [10, 6], [14, 6]], 2, null); m.E('freeze', 20, 6, { id: 'lava_isla', lava: 1, tiles: [[20, 5], [20, 6], [20, 7], [20, 8]] }).E('chest', 20, 10, { c: 'r', weapon: ['mazo', 'rayo', 20, { nick: 'Mjölnir', relic: 1 }] });
  m.G('l', 2, 26, 4, 7).O(' ', 2, 25, 6, 8).G('l', 32, 24, 7, 8).O(' ', 30, 23, 10, 10).road([[28, 26], [31, 26]], 1, null);
  m.road([[14, 17], [24, 17]], 1, null).E('rock', 17, 17, { id: 'roca_vol' }).E('rock', 21, 17, { id: 'roca_vol2' });
  m.G('p', 32, 5, 6, 5).O('L', 31, 5).O('L', 38, 5).E('trainer', 34, 5, { t: 'm2', dir: 'down', sight: 0, boss: 1 });
  m.E('anvil', 8, 14, { anvil: 'volcan' }).E('npc', 6, 14, { look: L(4, 5, 0, 4), dir: 'right', talk: 'mercader' });
  m.E('vein', 14, 20, { metal: 'acero' }).E('vein', 8, 31, { metal: 'acero' }).E('vein', 28, 22, { metal: 'acero' }).E('vein', 37, 13, { metal: 'mithril' }).E('vein', 25, 6, { metal: 'mithril' });
  m.E('chest', 15, 29, { loot: { piedra_solar: 1 } }).E('chest', 31, 32, { loot: { nucleo_fuego: 1, acero: 3 } }).E('chest', 39, 9, { loot: { chispa: 2, kit2: 3 } }).E('chest', 15, 14, { loot: { aceite: 2, nucleo_tierra: 1 } });
  m.E('trainer', 12, 25, { t: 'v1', dir: 'left', sight: 3 }).E('trainer', 21, 30, { t: 'v2', dir: 'up', sight: 3 }).E('trainer', 26, 20, { t: 'v3', dir: 'left', sight: 3 }).E('trainer', 30, 15, { t: 'v4', dir: 'down', sight: 3 });
  m.E('sign', 4, 16, { text: 'PASO VOLCÁNICO\n¡Cuidado con la lava! Solo el Hielo o el Agua de un arma evolucionada la enfrían.' }).E('sign', 36, 11, { text: 'Cráter de Ignar, Maestro de Forja.\nCombate doble.' });
  m.exits([[0, 18]], 'pradera', 44, -1, 'left').O('#', 0, 17, 1, 1); m.scatter('T', 3, 3, 36, 30, .05, 'a').scatter('r', 3, 3, 36, 30, .04, 'a'); addMap(m);
})();

/* ---------- RUINAS HELADAS ---------- */
(() => {
  const m = new MapB('ruinas', 'Ruinas Heladas', 42, 38, 'ruinas', 'n', { music: 'ruinas' }); m.border('T', 2); m.O('T', 2, 2, 38, 2);
  m.road([[20, 37], [20, 26], [8, 26], [8, 12], [24, 12], [24, 18], [34, 18], [34, 8], [41, 8]]);
  m.O('#', 12, 16, 9, 2).O('#', 12, 18, 2, 6).O('#', 28, 4, 2, 11).O('#', 2, 19, 5, 2).O('#', 26, 21, 14, 1);
  m.O('H', 11, 28, 7, 6).O('H', 24, 27, 1, 1).O('H', 3, 12, 5, 6).O('H', 11, 5, 9, 6).O('H', 27, 15, 6, 3).O('H', 36, 11, 4, 7).O('J', 15, 19, 6, 5).O('J', 31, 4, 3, 7);
  /* pista de hielo */
  m.G('x', 26, 23, 12, 11).O('#', 25, 22, 14, 1).O('#', 25, 22, 1, 13).O('#', 38, 22, 1, 13).O('#', 25, 34, 14, 1).O(' ', 25, 30).G('n', 25, 30, 1, 1).O('r', 37, 30).O('r', 30, 24).O('r', 33, 27).O('r', 28, 33).O('r', 36, 25).O('r', 27, 26); m.G('n', 24, 30, 1, 1);
  m.E('chest', 35, 23, { c: 'r', weapon: ['katana', 'hielo', 24, { nick: 'Shirayuki', relic: 1 }] }).G('n', 35, 23, 1, 1).O('#', 26, 21, 14, 1).E('sign', 23, 29, { text: 'El hielo no perdona: quien avanza no se detiene hasta chocar.' });
  m.prop('temple', 6, 5, 5, 5, { flag: 'mono_ruinas' }).road([[8, 10], [8, 12]]).E('warp', 8, 9, { to: 'sant_ruinas', tx: 7, ty: 13, dir: 'up', door: 1, need: 'mono_ruinas', closed: 'La puerta está helada y sellada. El monolito duerme.' }).E('monolith', 11, 11, { id: 'mono_ruinas' });
  m.G('w', 14, 13, 3, 3).O(' ', 14, 13, 3, 3);
  m.E('anvil', 18, 33, { anvil: 'ruinas' }).E('npc', 16, 33, { look: L(4, 5, 0, 4), dir: 'right', talk: 'mercader' }).O(' ', 15, 32, 5, 4);
  m.O('K', 23, 14).O('K', 27, 11).O('K', 23, 20).O('K', 33, 14).O('q', 10, 24).O('q', 6, 24).O('K', 12, 14).O('K', 19, 14);
  m.E('vein', 3, 22, { metal: 'mithril' }).E('vein', 20, 6, { metal: 'mithril' }).E('vein', 38, 16, { metal: 'mithril' }).E('vein', 12, 33, { metal: 'acero' });
  m.E('chest', 14, 23, { loot: { piedra_tormenta: 1 } }).E('chest', 3, 5, { loot: { kit3: 1, chispa: 1 } }).E('chest', 32, 5, { loot: { nucleo_luz: 1, nucleo_sombra: 1 } }).E('chest', 38, 19, { loot: { drusa: 2 } });
  m.E('trainer', 22, 28, { t: 'r1', dir: 'left', sight: 3 }).E('trainer', 11, 20, { t: 'r2', dir: 'left', sight: 3 }).E('trainer', 18, 11, { t: 'r3', dir: 'down', sight: 3 }).E('trainer', 36, 10, { t: 'r4', dir: 'left', sight: 3 });
  m.E('sign', 22, 32, { text: 'RUINAS HELADAS\nNorte: Santuario de Escarcha.\nEste: Bastión de los Maestros.' });
  m.exits([[20, 37], [21, 37]], 'bosque', 0, -36, 'down').exits([[41, 8], [41, 9]], 'bastion', -40, 22, 'right');
  m.scatter('T', 3, 4, 36, 30, .05, 'n').scatter('f', 3, 4, 36, 30, .02, 'n').scatter('r', 3, 4, 36, 30, .012, 'n'); addMap(m);
})();
shrine('sant_ruinas', 'Santuario de Escarcha', 15, 15, ['ruinas', 8, 10]).O('#', 1, 5, 6, 1).O('#', 8, 5, 6, 1).E('gate', 7, 5, { id: 'puerta_runas', closed: 'La reja no cede. Cuatro runas aguardan un orden...' })
  .E('rune', 3, 8, { t: 'viento', n: 2, set: 'runas' }).E('rune', 11, 8, { t: 'fuego', n: 0, set: 'runas' }).E('rune', 3, 11, { t: 'tierra', n: 3, set: 'runas' }).E('rune', 11, 11, { t: 'hielo', n: 1, set: 'runas' })
  .E('sign', 9, 12, { text: '«Primero la llama que vence a la escarcha; luego la escarcha que vence al viento; después el viento que vence a la roca; al final, la roca.»' })
  .O('K', 1, 7).O('K', 13, 7).E('chest', 7, 3, { c: 'r', weapon: ['lanza', 'agua', 25, { nick: 'Trishula', relic: 1, br: 'astral' }] }).E('chest', 3, 3, { loot: { piedra_astral: 1 } }).E('chest', 11, 3, { loot: { sello_m: 2, drusa: 1 } });

/* ---------- BASTIÓN DE LOS MAESTROS ---------- */
(() => {
  const m = new MapB('bastion', 'Bastión de los Maestros', 34, 40, 'bastion', 'g', { music: 'bastion' }); m.border('T', 2);
  m.road([[0, 30], [16, 30], [16, 39]], 2, 'c').road([[16, 30], [16, 10]], 2, 'c'); m.G('c', 11, 26, 12, 6).O(' ', 11, 26, 12, 6);
  m.O('#', 2, 23, 30, 2).O(' ', 16, 23, 2, 2).E('gate', 16, 24, { id: 'puerta_maestros', need: 2, closed: 'La puerta exige dos Emblemas de Forja.' }).E('gate', 17, 24, { id: 'puerta_maestros2', twin: 'puerta_maestros', need: 2, closed: 'La puerta exige dos Emblemas de Forja.' });
  m.O('#', 7, 7, 1, 16).O('#', 26, 7, 1, 16).G('c', 8, 10, 18, 13).O(' ', 8, 8, 18, 15).G('k', 15, 10, 3, 13).prop('keep', 10, 1, 13, 7);
  m.O('#', 7, 1, 3, 7).O('#', 23, 1, 4, 7).O('#', 7, 7, 3, 1).O('#', 24, 7, 3, 1);
  for (const y of [12, 16, 20]) m.O('K', 13, y).O('K', 19, y); m.O('q', 10, 12).O('q', 23, 12).O('q', 10, 18).O('q', 23, 18).O('L', 12, 10).O('L', 20, 10);
  m.O(' ', 13, 8, 7, 2).G('k', 13, 8, 7, 2).O('K', 13, 8).O('K', 19, 8); m.E('throne', 16, 8).E('trainer', 16, 10, { t: 'm3', dir: 'down', sight: 0, boss: 1 });
  m.E('trainer', 13, 22, { t: 's1', dir: 'right', sight: 6 }).E('trainer', 19, 18, { t: 's2', dir: 'left', sight: 6 }).E('trainer', 13, 14, { t: 's3', dir: 'right', sight: 6 });
  m.O('H', 3, 26, 7, 4).O('H', 3, 32, 11, 6).O('J', 6, 33, 6, 4).O('H', 20, 33, 11, 5).O('H', 24, 26, 7, 6);
  m.E('anvil', 20, 28, { anvil: 'bastion' }).E('npc', 21, 26, { look: L(4, 5, 0, 4), dir: 'down', talk: 'mercader' }).O('q', 12, 27).O('q', 12, 32).O('L', 15, 26).O('L', 18, 26);
  m.E('vein', 4, 31, { metal: 'mithril' }).E('vein', 30, 34, { metal: 'mithril' }).E('chest', 30, 26, { loot: { drusa: 2 } }).E('chest', 3, 33, { loot: { sello_m: 3 } }).E('chest', 9, 9, { loot: { kit3: 3, chispa: 2 } }).E('chest', 24, 9, { loot: { piedra_solar: 1, piedra_tormenta: 1 } });
  m.E('monolith', 19, 35, { id: 'puerta_bastion', msg: 'Se oye un cerrojo a lo lejos: la puerta sur hacia la Pradera quedó abierta.' }).E('gate', 16, 37, { id: 'pb1', twin: 'puerta_bastion', closed: 'El cerrojo responde al monolito del jardín.' }).E('gate', 17, 37, { id: 'pb2', twin: 'puerta_bastion', closed: 'El cerrojo responde al monolito del jardín.' });
  m.E('sign', 13, 29, { text: 'BASTIÓN DE LOS MAESTROS\nTras la puerta norte aguarda el Gran Maestro Aurelio.\nCombate triple.' });
  m.exits([[0, 30], [0, 31]], 'ruinas', 40, -22, 'left').E('warp', 16, 39, { to: 'pradera', tx: 8, ty: 3, dir: 'down', edge: 1 }).E('warp', 17, 39, { to: 'pradera', tx: 8, ty: 3, dir: 'down', edge: 1 });
  m.scatter('T', 2, 25, 30, 13, .05, 'g').scatter('f', 2, 25, 30, 13, .07, 'g').scatter('B', 2, 25, 30, 13, .03, 'g').scatter('f', 2, 3, 5, 20, .2, 'g').scatter('T', 27, 3, 5, 20, .4, 'g').scatter('T', 2, 3, 5, 20, .4, 'g'); addMap(m);
})();

/* ---------- Encuentros salvajes ---------- */
const WILD = {
  pradera: { lv: [2, 5], f: { espada: 20, dagas: 18, lanza: 16, hacha: 16, arco: 12, katana: 8, escudo: 6, baston: 6 }, t: { forja: 18, viento: 18, natura: 18, tierra: 16, rayo: 14, agua: 10, fuego: 6 } },
  bosque: { lv: [6, 10], f: { dagas: 16, guadana: 15, arco: 15, baston: 15, lanza: 12, guanteletes: 12, escudo: 8, katana: 7 }, t: { natura: 28, agua: 18, viento: 14, sombra: 12, tierra: 10, luz: 8, hielo: 10 } },
  volcan: { lv: [13, 17], f: { hacha: 18, mazo: 18, mandoble: 17, guanteletes: 15, katana: 12, escudo: 10, espada: 10 }, t: { fuego: 32, tierra: 24, rayo: 14, forja: 14, sombra: 10, luz: 6 } },
  ruinas: { lv: [19, 24], f: { escudo: 14, lanza: 14, baston: 14, guadana: 13, katana: 13, mandoble: 11, arco: 11, espada: 10 }, t: { hielo: 32, agua: 16, luz: 14, sombra: 14, viento: 14, rayo: 10 } },
  bastion: { lv: [25, 29], f: Object.fromEntries(FAM_IDS.map(f => [f, 10])), t: Object.fromEntries(TYPE_IDS.map(t => [t, 10])) }
};

/* ---------- Rivales ---------- */
const TR = {
  p1: { n: 'Aprendiz Teo', look: L(1, 0, 0, 2), n_: 2, k: .8, party: [['espada', 'forja', 4], ['escudo', 'forja', 3]], gold: 160, a: '¡Mi primera espada está viva! ¡Mírala pelear!', b: 'Aún nos falta filo...', c: 'Practico cada día. ¡Mi espada ya me reconoce!' },
  p2: { n: 'Cazadora Vera', look: L(2, 3, 3, 1), n_: 2, party: [['arco', 'viento', 5], ['dagas', 'natura', 5]], gold: 220, a: 'El viento lleva mis flechas. ¿Podrás esquivarlas?', b: '¡Buen ojo, Portador!', c: 'Cubrirse no frena las flechas del arco. Tenlo en cuenta.' },
  p3: { n: 'Leñador Bruno', look: L(3, 2, 1, 0), n_: 1, party: [['hacha', 'tierra', 7], ['mazo', 'forja', 5]], gold: 240, a: '¡Mi hacha parte rocas y espadas por igual!', b: '¡Me astillaste!', c: 'Con un hacha, mazo o mandoble puedes romper las rocas agrietadas.' },
  b1: { n: 'Herbolaria Lía', look: L(0, 1, 6, 2), n_: 2, party: [['baston', 'natura', 9], ['escudo', 'agua', 9]], gold: 340, a: 'El bosque protege a quien sabe escuchar.', b: 'El bosque te aprueba.', c: 'La Toxina crece cada turno. ¡No la dejes correr!' },
  b2: { n: 'Gemelos Rho', look: L(2, 0, 1, 3), n_: 2, party: [['dagas', 'sombra', 9], ['dagas', 'luz', 9]], gold: 420, a: '¡Nosotros peleamos de dos en dos!', b: '¡Nos ganaste a la vez!', c: 'Dos armas de la misma familia dan más golpes críticos. Dos del mismo elemento resuenan.' },
  b3: { n: 'Monje Osmar', look: L(3, 5, 0, 4), n_: 2, party: [['guanteletes', 'tierra', 10], ['guanteletes', 'viento', 10]], gold: 400, a: 'Mis puños son acero. ¿Y tu voluntad?', b: 'Voluntad de acero, sin duda.', c: 'Los guanteletes rompen cualquier guardia, aunque te cubras.' },
  b4: { n: 'Exploradora Nim', look: L(4, 3, 1, 1), n_: 2, party: [['lanza', 'rayo', 11], ['arco', 'natura', 10]], gold: 420, a: '¡Alto! Nadie cruza sin medir su alcance.', b: 'Me superaste en distancia.', c: 'Dicen que al norte el agua se puede congelar para rodear al guardia.' },
  m1: { n: 'Maestra Silvana', look: L(0, 1, 6, 2, 3), n_: 1, k: .86, ai: 2, heals: 1, boss: 1, emblem: 0, gold: 1500, party: [['lanza', 'natura', 12], ['dagas', 'viento', 12], ['guadana', 'natura', 14, { br: 'umbria' }]], a: 'Soy Silvana, la Segadora. Un duelo táctico: tres armas, una a la vez. Muéstrame cómo eliges las tuyas.', b: 'Elegiste bien cada relevo. El Emblema de la Hoja es tuyo.', c: 'El guardia de la Pradera te dejará pasar al volcán. Ignar no tendrá mi paciencia.', prize: { piedra_tormenta: 1, sello_t: 5 } },
  v1: { n: 'Minero Goro', look: L(3, 4, 0, 4), n_: 2, party: [['mazo', 'tierra', 15], ['hacha', 'fuego', 15]], gold: 620, a: '¡Esta veta es mía!', b: 'Bueno... podemos compartirla.', c: 'Las vetas se recuperan con el tiempo. Vuelve a picarlas.' },
  v2: { n: 'Forjadora Ada', look: L(1, 3, 2, 0), n_: 2, party: [['espada', 'fuego', 16], ['escudo', 'forja', 16]], gold: 640, a: 'Prueba el calor de mi forja.', b: '¡Qué temple!', c: 'Con mithril se forjan armas de nivel 21. ¡Una locura!' },
  v3: { n: 'Hermanos Ceniza', look: L(2, 2, 3, 7), n_: 2, party: [['mandoble', 'fuego', 16], ['baston', 'tierra', 16], ['guanteletes', 'rayo', 17]], gold: 820, a: '¡Dos armas, dos fuegos, como mandan las brasas!', b: 'Nos apagaste...', c: 'Los ataques de barrido pegan más a quien lleva dos armas.' },
  v4: { n: 'Duelista Kael', look: L(1, 1, 4, 7), n_: 2, party: [['katana', 'sombra', 17], ['katana', 'luz', 17]], gold: 760, a: 'Un corte. Eso es todo lo que necesito.', b: 'Fueron... más de un corte.', c: 'Los filos rápidos superan a los impactos pesados. Ignar lo sabe.' },
  m2: { n: 'Maestro Ignar', look: L(3, 2, 3, 0, 7), n_: 2, ai: 2, heals: 1, boss: 1, emblem: 1, gold: 3000, party: [['escudo', 'tierra', 19], ['hacha', 'fuego', 20], ['baston', 'fuego', 20], ['mazo', 'rayo', 21, { br: 'solar' }]], a: '¡JA! Soy Ignar. Aquí se pelea a dos manos: una aguanta, la otra arrasa. ¿Tus armas saben confiar?', b: '¡Qué fundición tan perfecta! Llévate el Emblema de la Brasa.', c: 'El Bastión está más allá de las Ruinas Heladas. Aurelio te hará sudar hielo.', prize: { piedra_solar: 1, sello_t: 5 } },
  r1: { n: 'Peregrina Ilsa', look: L(0, 5, 4, 6), n_: 2, party: [['baston', 'hielo', 22], ['espada', 'luz', 22]], gold: 980, a: 'El frío conserva los recuerdos del acero.', b: 'Un recuerdo cálido, al fin.', c: 'La Escarcha te vuelve lento. A veces ni siquiera te deja actuar.' },
  r2: { n: 'Centinela Ox', look: L(4, 4, 0, 1), n_: 2, party: [['escudo', 'hielo', 23], ['lanza', 'agua', 23]], gold: 1020, a: 'Mi escudo no ha caído en veinte inviernos.', b: 'Este será el veintiuno.', c: 'Contra un escudo, usa mazos, hachas o guanteletes.' },
  r3: { n: 'Hermanas Bruma', look: L(1, 1, 5, 3), n_: 2, party: [['guadana', 'sombra', 23], ['arco', 'viento', 23], ['katana', 'hielo', 24]], gold: 1300, a: 'Entre la niebla somos dos.', b: 'La niebla se disipa...', c: 'El Santuario de Escarcha guarda una reliquia doble.' },
  r4: { n: 'Trío del Alba', look: L(2, 4, 2, 4), n_: 2, k: .72, party: [['espada', 'fuego', 24], ['escudo', 'luz', 24], ['arco', 'rayo', 24]], gold: 1600, a: '¡Tres armas y dos manos! ¡En guardia!', b: '¡Estás listo para el Bastión!', c: 'Alterna las manos: cada cambio pega más fuerte.' },
  s1: { n: 'Guardiana Mara', look: L(3, 3, 1, 3), n_: 2, k: .76, ai: 2, party: [['lanza', 'rayo', 27, { br: 'astral' }], ['guanteletes', 'fuego', 27], ['escudo', 'natura', 28]], gold: 1900, a: 'Primera guardia del Bastión. ¡En posición!', b: 'La primera guardia cede.', c: 'Adelante. Mis compañeros te esperan.' },
  s2: { n: 'Guardián Rolf', look: L(1, 4, 0, 5), n_: 1, ai: 2, party: [['mandoble', 'tierra', 28, { br: 'umbria' }], ['mazo', 'hielo', 28], ['katana', 'viento', 29]], gold: 2000, a: 'Segunda guardia. Un duelo limpio.', b: 'Limpio y justo.', c: 'El Gran Maestro usa armas de doble tipo. Busca debilidades dobles.' },
  s3: { n: 'Guardia Real', look: L(2, 4, 0, 0), n_: 2, ai: 2, party: [['hacha', 'agua', 29], ['baston', 'luz', 29, { br: 'solar' }], ['dagas', 'sombra', 29]], gold: 2300, a: 'Tercera guardia: ¡tres hojas, una voluntad!', b: 'El trono es tuyo si lo mereces.', c: 'Descansa antes de hablar con Aurelio.' },
  m3: { n: 'Gran Maestro Aurelio', look: L(1, 4, 4, 6, 0), n_: 2, k: .68, ai: 2, heals: 1, boss: 1, emblem: 2, gold: 10000, party: [['escudo', 'luz', 29, { br: 'abisal', iv: 12 }], ['katana', 'rayo', 30, { br: 'umbria', iv: 12 }], ['baston', 'natura', 30, { br: 'astral', iv: 12 }], ['mandoble', 'fuego', 31, { br: 'tormenta', iv: 12 }], ['espada', 'sombra', 32, { br: 'solar', nick: 'Excalibur', relic: 1, iv: 12 }]], a: 'Mil años lleva el acero susurrando mi nombre. Portador, muéstrame qué empuñas y por qué lo elegiste. Que el Valle decida.', b: 'El acero... canta otro nombre. El tuyo. Toma el Emblema del Ánima, Gran Portador.', c: 'Un trono sin rival se oxida. Cuando quieras la revancha, aquí estaré.', prize: { drusa: 3, sello_m: 3 } }
};
const EMBLEMS = [['Emblema de la Hoja', '#58b858'], ['Emblema de la Brasa', '#e86838'], ['Emblema del Ánima', '#f0c848']];
