/* ============================================================
   MÓDULO 24 · ZONAS DE LA CRÓNICA, PARTE 1: fraguas, Cueva del Vendaval,
   Raíces Hondas, Costa del Naufragio, Puerto Hundido y Templo Anegado
   ============================================================ */
const F_ = k => () => !!G.flags[k], aun = k => () => !G.flags[k], ganados = (...l) => () => l.every(t => G.flags['t_' + t]);

/* ---------- Dibujos propios ---------- */
const DIBUJO = {
  alto: { cueva: 58, barco: 84 },
  /* boca de cueva en la roca; cerrada si falta la llave de la historia */
  cueva: (b, on) => Tiles.fino('cueva' + b + on, 52, 58, P => {
    const K = PAL[{ bosque: 'raices', volcan: 'horno', canon: 'canon', ruinas: 'glaciar' }[b] || 'gruta'].rock, G_ = PAL[b].g; for (const [x, y, r, s] of [[18, 92, 17, 1], [84, 92, 17, 2], [22, 62, 20, 3], [80, 62, 20, 4], [34, 34, 20, 5], [68, 34, 21, 6], [51, 24, 20, 7]]) P.bola(x, y, r, r * .9, K, { tex: .4, rough: .1, cel: 4, lob: 4, s });
    P.area(26, 38, 52, 72, (x, y) => { const d = Math.abs(x - 51.5) / 23, t = (y - 40) / 30, e = vn(x / 4, y / 5) * .12; if (y < 70 && d * d + (1 - t) ** 2 * (y < 70 ? 1 : 0) > 1 - e || d > 1 - e) return 0; const o = d > .82 || y < 48; return on ? o ? K[4] : y > 100 ? mix('#08060c', K[3], (y - 100) / 14) : '#08060c' : o ? K[4] : Math.abs(vn(x / 6, y / 14) - .5) < .07 ? '#b02848' : vn(x / 5, y / 12) > .5 ? '#3a2430' : '#1c1018'; });
    for (let i = 0; i < 26; i++) { const x = i * 4 + 1; P.line(x, 114, x + (i % 3) - 1, 108 - (i * 7 % 5), G_[i % 3 + 1]); }
  }),
  barco: () => Tiles.fino('barco', 132, 84, P => {
    const M = ['#a88868', '#80604a', '#5c4438', '#40302c', '#261c20']; for (let i = 0; i < 118; i++) { const x = 92 + i * .22, y = 118 - i; P.area(Math.round(x), y, 6, 1, (a) => a - Math.round(x) < 2 ? M[0] : a - Math.round(x) > 4 ? M[4] : M[2]); } for (let i = 0; i < 70; i++) P.rect(76 + i, 44 - Math.round(i * .12), 1, 4, i % 11 ? M[2] : M[4]);
    P.area(84, 48, 54, 46, (x, y) => { const v = vn(x / 7, y / 7); return v < .36 || x - 84 < (y - 48) * .1 || y > 86 - vn(x / 5, 2) * 22 ? 0 : (x + y * .3) % 13 < 1 ? '#6c6058' : v > .62 ? '#b4a894' : '#8c8070'; });
    P.area(10, 92, 244, 72, (x, y) => { const t = (x - 10) / 244, top = 104 + Math.sin(t * 3.1) * 20 - t * 22, bot = 164 - Math.pow(Math.abs(t - .5) * 2, 3) * 46; if (y < top || y > bot) return 0; const h = y - top, hueco = Math.hypot((x - 168) / 24, (y - 138) / 13) + vn(x / 5, y / 5) * .5; if (hueco < 1) return (x - 148) % 14 < 3 ? M[3] : '#0c0a10'; if (h < 5) return h < 1 ? M[0] : h < 4 ? M[1] : M[4]; const f = h / 9 | 0; if (h % 9 < 1) return M[4]; if (h % 9 < 2) return M[1]; const v = vn(x / 18, f * 3) * .7 + rn(x, y) * .3; return bot - y < 8 && vn(x / 6, y / 4) > .4 ? '#4c6c54' : v > .6 ? M[2] : v > .3 ? M[3] : mix(M[3], M[4], .5); });
  }),
  ent: {
    palanca: e => Tiles.fino('palanca' + !!G.flags[e.id], 24, 40, P => { const on = G.flags[e.id]; P.area(12, 62, 24, 16, (x, y) => y < 64 ? '#a8a0a8' : y > 76 || x < 13 || x > 34 ? '#201c28' : rn(x, y) > .8 ? '#8c8490' : '#645c6c'); for (let i = 0; i < 26; i++) P.rect(Math.round(23 + (on ? 1 : -1) * i * .5), 62 - Math.round(i * .8), 3, 1, i > 20 ? '#e05048' : i % 2 ? '#98a0b0' : '#687084'); P.bola(on ? 37 : 11, 40, 4, 4, ['#ff9080', '#e05048', '#a82c38', '#701c30', '#401020'], { cel: 3 }); }),
    raizn: e => Tiles.fino('raizn' + (e.x & 3), 24, 40, P => { const R = mulberry(e.x * 31 + 5); for (let i = 0; i < 7; i++) { let x = 9 + R() * 30, y = 79, d = (R() - .5) * 1.4; for (let n = 0; n < 34 + R() * 22; n++) { d += (R() - .5) * .5; d *= .94; x += d; y -= 1; const g = Math.max(2, 7 - n * .1); P.rect(Math.round(x - g / 2), y, Math.round(g), 1, '#1c141c'); P.rect(Math.round(x - g / 2), y, 2, 1, n % 9 === 4 ? '#d83858' : '#5c4450'); } } }),
    /* arma salvaje única: flota dormida sobre su propia luz */
    fiera: (e, T) => { const [f, t, lv] = e.arma; return Tiles.get(`fiera${e.id}${OPTS.calm ? 0 : Math.floor(T / 160) % 8}`, 24, 40, (c, cv) => { const k = OPTS.calm ? 0 : Math.round(Math.sin(Math.floor(T / 160) % 8 / 8 * 6.283) * 2); c.globalAlpha = .5; c.fillStyle = TYPES[t].r[2]; for (let i = 0; i < 5; i++) c.fillRect(12 - 8 + i, 36 - (i >> 1), 16 - i * 2, 1); c.globalAlpha = 1; c.drawImage(silhouette(weaponSprite({ f, t: [t], st: stageFor(lv), relic: 1 }, 24), TYPES[t].r[1]), 1, 8 + k, 24, 24); c.drawImage(weaponSprite({ f, t: [t], st: stageFor(lv), relic: 1 }, 24), 0, 8 + k, 24, 24); }); }
  }
};

/* ---------- Fraguas: reparar, mejorar, forjar y guardar armas en su cofre ---------- */
const fragua = (id, lugar, back, quien, talk) => room('fragua_' + id, ($E ? lugar.replace(/^of (?:the )?/, '') + ' ' : '') + 'Fragua ' + ($E ? '' : lugar), 11, 8, back).E('shelf', 0, 2).E('forge', 2, 2, { use: 'forja' }).E('anvil', 4, 4, { anvil: id }).E('npc', 4, 3, { look: quien, dir: 'down', talk }).E('baul', 7, 2, { use: 'baul' }).E('rack', 9, 2).E('rack', 10, 2).E('barrel', 0, 6).E('plant', 10, 6).G('k', 4, 5, 3, 1).G('k', 5, 5, 1, 3);
fragua('pradera', 'de la Pradera', ['pradera', 18, 16], L(3, 4, 1, 0), 'ruy'); fragua('bosque', 'del Bosque', ['bosque', 29, 37], L(4, 3, 1, 2), 'tilda'); fragua('puerto', 'del Puerto', ['puerto', 11, 13], L(2, 2, 0, 1), 'moira');
const gruta = (id, name, w, h, biome, base = 'g', o = {}) => { const m = new MapB(id, name, w, h, biome, base, { music: 'abismo', ...o }); m.O('#', 0, 0, w, h); return m; };
const abre = (m, x, y, w, h) => m.O(' ', x, y, w, h);

/* ---------- CUEVA DEL VENDAVAL ---------- */
(() => {
  MAPS.pradera.prop('cueva', 13, 2, 3, 3, { flag: 'abre_vendaval' }).E('warp', 14, 4, { to: 'vendaval', tx: 14, ty: 38, dir: 'up', door: 1, need: 'abre_vendaval', closed: 'El viento sale de la cueva como un aullido y te empuja hacia atrás. Así no se puede entrar.' }).O(' ', 13, 5, 3, 1);
  const m = gruta('vendaval', 'Cueva del Vendaval', 30, 40, 'gruta'); m.road([[14, 39], [14, 32], [6, 32], [6, 22], [22, 22], [22, 14], [14, 14], [14, 6]]); m.O('#', 15, 39);
  abre(m, 3, 28, 9, 8); abre(m, 18, 18, 9, 9); abre(m, 8, 4, 14, 8); abre(m, 8, 25, 2, 3); abre(m, 17, 11, 2, 3); abre(m, 20, 29, 8, 8); m.road([[14, 34], [20, 34]]);
  m.O('H', 3, 29, 3, 6).O('H', 24, 18, 3, 8).O('H', 18, 24, 4, 3).O('J', 21, 29, 6, 3).O('H', 8, 22, 5, 2);
  m.E('warp', 14, 39, { to: 'pradera', tx: 14, ty: 5, dir: 'down', edge: 1 }).E('sign', 17, 36, { text: 'Alguien rayó la piedra: «No es el viento lo que silba. Son ellas».' }).O(' ', 16, 36, 2, 2);
  m.E('trainer', 9, 26, { t: 'vd1', dir: 'left', sight: 3 }).E('trainer', 4, 31, { t: 'vd2', dir: 'right', sight: 3 }).E('trainer', 25, 22, { t: 'vd3', dir: 'left', sight: 4 }).E('trainer', 17, 12, { t: 'vd4', dir: 'down', sight: 3 }).E('trainer', 24, 33, { t: 'garra', dir: 'left', sight: 0 });
  const g = { cond: ganados('vd1', 'vd2', 'vd3', 'vd4'), closed: 'Cuatro cadenas cierran la reja. Cada guardián de la cueva carga una llave.' }; m.E('gate', 14, 12, { id: 'reja_vd1', ...g }).E('gate', 15, 12, { id: 'reja_vd2', ...g });
  m.E('trainer', 14, 6, { t: 'vera', dir: 'down', sight: 0 }).O('K', 10, 5).O('K', 19, 5).O('K', 10, 10).O('K', 19, 10);
  m.E('vein', 11, 29, { metal: 'hierro' }).E('vein', 26, 20, { metal: 'hierro' }).E('vein', 26, 35, { metal: 'acero' }).E('chest', 11, 35, { loot: { kit: 3, pano: 1 } }).E('chest', 19, 19, { loot: { sello_t: 3 } }).E('chest', 27, 30, { c: 'r', loot: { piedra_tormenta: 1 } }).E('chest', 20, 4, { loot: { chispa: 1, nucleo_viento: 2 } });
  m.E('brillo', 10, 34, { id: 'pluma_vera', text: 'Una pluma gris de las que Vera lleva en las flechas. Está partida en dos.' }); m.scatter('r', 3, 3, 24, 34, .03); addMap(m);
})();

/* ---------- RAÍCES HONDAS ---------- */
(() => {
  const B = MAPS.bosque; B.prop('cueva', 8, 12, 3, 3, { flag: 'abre_raices' }).E('warp', 9, 14, { to: 'raices', tx: 17, ty: 38, dir: 'up', door: 1, need: 'abre_raices', closed: 'Las raíces tapan la entrada. Del otro lado algo respira, muy despacio.' }).O(' ', 8, 15, 3, 1);
  B.road([[24, 38], [24, 41]]).exits([[24, 41], [25, 41]], 'costa', -19, -40, 'down'); for (const x of [24, 25]) B.E('raizn', x, 40, { when: aun('orbe_natura') });
  const m = gruta('raices', 'Raíces Hondas', 36, 40, 'raices'); m.road([[17, 39], [17, 33], [28, 33], [28, 24], [8, 24], [8, 14], [17, 14], [17, 6]]); m.O('#', 18, 39);
  abre(m, 24, 26, 9, 9); abre(m, 3, 16, 11, 11); abre(m, 10, 3, 16, 8); abre(m, 19, 26, 2, 3); abre(m, 12, 11, 2, 3); abre(m, 2, 30, 10, 7); m.road([[11, 33], [17, 33]]);
  m.O('H', 29, 26, 4, 5).O('H', 3, 17, 4, 7).O('H', 10, 19, 4, 5).O('J', 3, 31, 7, 2).O('H', 20, 24, 5, 2).G('w', 24, 31, 3, 2); m.O(' ', 24, 31, 3, 2);
  m.E('warp', 17, 39, { to: 'bosque', tx: 9, ty: 15, dir: 'down', edge: 1 });
  m.E('trainer', 31, 32, { t: 'rh1', dir: 'left', sight: 3 }).E('trainer', 19, 27, { t: 'rh2', dir: 'up', sight: 0 }).E('trainer', 12, 18, { t: 'bruno', dir: 'left', sight: 4 }).E('trainer', 12, 12, { t: 'rh3', dir: 'down', sight: 3 }).E('trainer', 5, 34, { t: 'segador', dir: 'right', sight: 0 });
  const g = { cond: ganados('rh1', 'rh2', 'rh3', 'bruno'), closed: 'Un nudo de raíces con cuatro ojos cerrados. Se abrirá cuando caigan los cuatro que lo cuidan.' }; m.E('gate', 17, 11, { id: 'reja_rh1', ...g }).E('gate', 18, 11, { id: 'reja_rh2', ...g });
  m.E('trainer', 17, 5, { t: 'silvana', dir: 'down', sight: 0 }).O('m', 12, 5).O('m', 23, 6).O('m', 13, 8);
  m.E('vein', 32, 26, { metal: 'acero' }).E('vein', 3, 25, { metal: 'acero' }).E('vein', 2, 36, { metal: 'acero' }).E('chest', 32, 34, { loot: { kit2: 2, nucleo_natura: 2 } }).E('chest', 13, 16, { loot: { aceite: 2, sello_t: 2 } }).E('chest', 2, 33, { c: 'r', loot: { piedra_umbria: 1, drusa: 1 } }).E('chest', 24, 4, { loot: { chispa: 1, kit2: 2 } });
  m.E('sign', 15, 36, { text: 'Tallado en una raíz: «Lo que la fragua dio, la fragua lo cobra».' }).O(' ', 15, 36, 2, 2); m.scatter('m', 2, 3, 32, 34, .06).scatter('r', 2, 3, 32, 34, .02); addMap(m);
})();

/* ---------- COSTA DEL NAUFRAGIO ---------- */
(() => {
  const m = new MapB('costa', 'Costa del Naufragio', 56, 30, 'puerto', 'g', { music: 'puerto' }); m.border('T', 2); for (let x = 0; x < 56; x++) { const y = 23 + Math.round(Math.sin(x / 5) * 1.4); m.G('w', x, y, 1, 30 - y).O(' ', x, y, 1, 30 - y); } m.G('w', 26, 0, 4, 25).O(' ', 26, 0, 4, 25);
  m.road([[5, 0], [5, 10], [18, 10], [18, 16], [34, 16], [34, 9], [50, 9], [50, 14], [55, 14]]); m.G('w', 26, 17, 4, 1);
  m.O('H', 8, 3, 8, 6).O('H', 9, 13, 7, 6).O('H', 20, 3, 5, 9).O('H', 38, 12, 9, 7).O('H', 37, 3, 7, 5).O('J', 31, 19, 6, 3).O('J', 47, 3, 6, 4).O('H', 3, 14, 4, 6);
  m.prop('barco', 41, 20, 8, 3).exits([[5, 0], [6, 0]], 'bosque', 19, 40, 'up').exits([[55, 14], [55, 15]], 'puerto', -54, 2, 'right');
  m.E('npc', 8, 11, { look: L(3, 2, 3, 0, 7), dir: 'up', talk: 'ignar', when: aun('t_doscaras') }).E('npc', 23, 18, { look: L(3, 2, 3, 0, 7), dir: 'up', talk: 'ignar2', when: F_('t_doscaras') }).E('npc', 3, 9, { look: L(1, 3, 1, 5), dir: 'right', talk: 'inara3' });
  m.E('trainer', 13, 12, { t: 'co1', dir: 'up', sight: 3 }).E('trainer', 21, 15, { t: 'co2', dir: 'down', sight: 3 }).E('trainer', 30, 16, { t: 'doscaras', dir: 'left', sight: 3, vase: 1, when: aun('t_doscaras') }).E('trainer', 37, 11, { t: 'co3', dir: 'up', sight: 3 }).E('trainer', 48, 12, { t: 'co4', dir: 'right', sight: 3 });
  m.E('vein', 24, 20, { metal: 'acero' }).E('vein', 52, 18, { metal: 'acero' }).E('vein', 36, 4, { metal: 'mithril' }).E('chest', 3, 21, { loot: { kit2: 3 } }).E('chest', 24, 3, { loot: { nucleo_agua: 2, acero: 3 } }).E('chest', 53, 4, { c: 'r', loot: { piedra_abisal: 1, sello_t: 4 } }).E('chest', 39, 21, { loot: { drusa: 1, chispa: 1 } });
  for (const [i, x, y] of [[1, 16, 21], [2, 32, 21], [3, 51, 7]]) m.E('brillo', x, y, { id: 'caja' + i, when: () => Misiones.st('caravana') === 1 && !G.flags['caja' + i], text: 'Un cajón con el sello de la caravana. Pesa, pero cierra bien.' });
  m.E('sign', 8, 2, { text: 'COSTA DEL NAUFRAGIO\nEste: Puerto Hundido, pasando el puente.' }).E('npc', 46, 10, { look: L(1, 5, 4, 4), dir: 'up', talk: 'caravana' }); m.scatter('T', 3, 3, 50, 17, .035).scatter('f', 3, 3, 50, 18, .05).scatter('r', 3, 3, 50, 18, .02); addMap(m);
})();

/* ---------- PUERTO HUNDIDO ---------- */
(() => {
  const m = new MapB('puerto', 'Puerto Hundido', 46, 36, 'puerto', 'g', { music: 'puerto', safe: 1 }); m.border('T', 2); m.G('w', 0, 22, 46, 14).O(' ', 0, 22, 46, 14); m.road([[0, 16], [37, 16]]).road([[20, 16], [20, 31], [30, 31]]).road([[11, 13], [11, 16]]).road([[22, 13], [22, 16]]).road([[35, 13], [35, 16]]);
  m.G('g', 27, 25, 7, 8).road([[22, 31], [32, 31]]).prop('house', 8, 8, 7, 5, { dx: 3, roof: 'rojo', icon: 'yunque' }).prop('house', 19, 8, 6, 5, { dx: 3, roof: 'azul', icon: 'sello' }).prop('house', 33, 8, 5, 5, { dx: 2, roof: 'morado' }).prop('temple', 28, 25, 5, 5, { flag: 'abre_templo' });
  m.E('warp', 11, 12, { to: 'fragua_puerto', tx: 5, ty: 6, dir: 'up', door: 1 }).E('warp', 22, 12, { to: 'tienda_puerto', tx: 5, ty: 6, dir: 'up', door: 1 }).E('warp', 35, 12, { to: 'casa_nerea', tx: 4, ty: 6, dir: 'up', door: 1 }).E('warp', 30, 29, { to: 'templo', tx: 16, ty: 42, dir: 'up', door: 1, need: 'abre_templo', closed: 'Tres cerraduras de bronce con forma de marea. Las llaves las cargan los hombres de la Capitana.' });
  m.exits([[0, 16], [0, 17]], 'costa', 54, -2, 'left').G('b', 39, 19, 2, 8).G('b', 6, 19, 2, 7).O(' ', 39, 18, 2, 9).O(' ', 6, 18, 2, 8).O('L', 18, 14).O('L', 27, 14).O('L', 33, 15).O('F', 27, 20, 9, 1).O('F', 10, 20, 8, 1).O('L', 26, 30); m.G('g', 26, 30);
  m.E('npc', 24, 15, { look: L(1, 0, 3, 1), dir: 'down', talk: 'tavi' }).E('npc', 29, 19, { look: L(0, 5, 4, 5), dir: 'up', wander: 1, talk: 'anselmo' }).E('npc', 14, 18, { look: L(3, 1, 1, 4), dir: 'down', wander: 1, talk: 'vecina' });
  m.E('trainer', 6, 25, { t: 'pu1', dir: 'up', sight: 0 }).E('trainer', 39, 26, { t: 'pu2', dir: 'up', sight: 0 }).E('trainer', 42, 17, { t: 'pu3', dir: 'left', sight: 0 }).E('trainer', 21, 28, { t: 'k3', dir: 'up', when: aun('t_k3'), zona: [20, 22, 2, 3] });
  m.E('chest', 43, 6, { loot: { mithril: 2, kit2: 2 } }).E('chest', 3, 20, { loot: { nucleo_hielo: 1, nucleo_agua: 1 } }).E('sign', 3, 15, { text: 'PUERTO HUNDIDO\nEl mar se llevó medio pueblo. La otra mitad sigue aquí, gracias a la Capitana Nerea.' }); m.scatter('T', 2, 2, 42, 5, .2).scatter('f', 2, 6, 42, 14, .05).scatter('B', 2, 6, 42, 14, .02); addMap(m);
  room('tienda_puerto', 'Almacén del Puerto', 10, 8, ['puerto', 22, 13]).E('counter', 2, 3, { talk: 'tienda' }).E('counter', 3, 3, { talk: 'tienda' }).E('counter', 4, 3, { talk: 'tienda' }).E('counter', 5, 3, { talk: 'tienda' }).E('npc', 4, 2, { look: L(4, 3, 1, 5), dir: 'down', talk: 'tienda' }).E('shelf', 0, 2).E('shelf', 7, 2).E('shelf', 8, 2).E('barrel', 9, 6).E('barrel', 9, 5);
  room('casa_nerea', 'Casa de la Capitana', 8, 8, ['puerto', 35, 13]).E('bed', 1, 2).E('shelf', 3, 2).E('table', 5, 4).E('barrel', 0, 6).E('npc', 2, 4, { look: L(1, 1, 4, 6), dir: 'down', talk: 'abuela_mar' }).E('sign', 6, 2, { text: 'Un retrato: la Capitana Nerea carga a Tavi en hombros. Los dos se ríen. Atrás, el puerto todavía está seco.' });
})();

/* ---------- TEMPLO ANEGADO ---------- */
(() => {
  const m = gruta('templo', 'Templo Anegado', 34, 44, 'anegado', 'i'); m.road([[16, 43], [16, 34]], 2, null).road([[16, 36], [5, 36], [5, 24], [9, 24]], 2, null).road([[16, 36], [28, 36], [28, 24]], 2, null).road([[16, 34], [16, 16]], 2, null).road([[10, 17], [4, 17], [4, 11]], 2, null); m.O('#', 17, 43);
  abre(m, 12, 31, 10, 9); abre(m, 3, 21, 9, 7); abre(m, 23, 21, 9, 7); abre(m, 9, 14, 16, 8); abre(m, 8, 3, 18, 9); abre(m, 2, 9, 6, 6); m.road([[16, 14], [16, 11]], 2, null); m.G('k', 16, 4, 2, 39);
  m.G('w', 12, 32, 2, 3).G('w', 20, 32, 2, 3).G('w', 9, 4, 3, 7).G('w', 22, 4, 3, 7).G('w', 10, 15, 2, 1).G('w', 22, 15, 2, 6).O('K', 12, 37).O('K', 21, 37).O('K', 13, 20).O('K', 20, 20).O('K', 14, 5).O('K', 19, 5).O('K', 14, 9).O('K', 19, 9);
  m.O('H', 3, 21, 4, 3).O('H', 7, 26, 5, 2).O('H', 29, 21, 3, 5).O('H', 23, 26, 4, 2).O('H', 10, 18, 3, 3).O('J', 2, 12, 2, 3).O('H', 5, 30, 2, 5).O('H', 28, 30, 2, 5);
  m.E('warp', 16, 43, { to: 'puerto', tx: 30, ty: 30, dir: 'down', edge: 1 });
  m.E('palanca', 9, 22, { id: 'pal_templo1', msg: 'Algo enorme se mueve bajo el piso. El agua baja en el ala este.' }).E('gate', 23, 36, { id: 'comp1', twin: 'pal_templo1', closed: 'Una compuerta. Del otro lado hay agua hasta el techo.' }).E('gate', 23, 37, { id: 'comp1b', twin: 'pal_templo1', closed: 'Una compuerta. Del otro lado hay agua hasta el techo.' });
  m.E('palanca', 24, 22, { id: 'pal_templo2', msg: 'La reja del pasillo central sube, goteando.' }).E('gate', 16, 28, { id: 'comp2', twin: 'pal_templo2', closed: 'La reja central. Alguna palanca debe subirla.' }).E('gate', 17, 28, { id: 'comp2b', twin: 'pal_templo2', closed: 'La reja central. Alguna palanca debe subirla.' });
  m.E('palanca', 5, 10, { id: 'pal_templo3', msg: 'Un golpe seco. Al norte, la sala de la marea queda abierta.' }).E('gate', 16, 12, { id: 'comp3', twin: 'pal_templo3', closed: 'Detrás de esta reja se oye el mar. Y alguien que tararea.' }).E('gate', 17, 12, { id: 'comp3b', twin: 'pal_templo3', closed: 'Detrás de esta reja se oye el mar. Y alguien que tararea.' });
  m.E('trainer', 7, 29, { t: 'ta1', dir: 'left', sight: 2 }).O(' ', 7, 29).E('trainer', 10, 25, { t: 'ta2', dir: 'left', sight: 4 }).E('trainer', 30, 29, { t: 'ta3', dir: 'left', sight: 2 }).O(' ', 30, 29).E('trainer', 30, 27, { t: 'ancla', dir: 'up', sight: 0 }).E('trainer', 18, 17, { t: 'teo', dir: 'left', sight: 2 }).E('trainer', 7, 15, { t: 'ta4', dir: 'down', sight: 2 }).E('trainer', 16, 5, { t: 'nerea', dir: 'down', sight: 0 });
  m.E('vein', 3, 28, { metal: 'acero' }).O(' ', 3, 27, 1, 2).E('vein', 31, 27, { metal: 'mithril' }).E('chest', 11, 27, { loot: { kit2: 3, aceite: 1 } }).E('chest', 31, 21, { c: 'r', loot: { piedra_abisal: 1, sello_m: 1 } }).E('chest', 2, 9, { loot: { mithril: 2, chispa: 1 } }).E('chest', 24, 14, { loot: { drusa: 1 } }).E('chest', 25, 3, { loot: { kit3: 1 } });
  m.E('sign', 14, 41, { text: '«Cuando el mar entró, ella se quedó cerrando puertas.»' }).O(' ', 14, 40, 2, 2); addMap(m);
})();

Object.assign(WILD, {
  vendaval: { lv: [5, 9], f: { dagas: 18, arco: 16, lanza: 16, guadana: 12, espada: 12, katana: 12, guanteletes: 10 }, t: { viento: 46, tierra: 18, rayo: 14, forja: 12, sombra: 10 } },
  raices: { lv: [13, 16], f: { baston: 16, guadana: 16, hacha: 14, escudo: 13, lanza: 13, guanteletes: 12, mazo: 10 }, t: { natura: 44, sombra: 20, tierra: 16, agua: 12, luz: 8 } },
  costa: { lv: [17, 21], f: { lanza: 15, hacha: 14, arco: 14, espada: 13, katana: 12, mandoble: 12, mazo: 10, dagas: 10 }, t: { agua: 32, viento: 18, rayo: 16, fuego: 10, luz: 12, hielo: 12 } },
  templo: { lv: [21, 25], f: { lanza: 15, escudo: 14, baston: 14, mandoble: 13, guadana: 12, mazo: 12, espada: 10, guanteletes: 10 }, t: { agua: 46, hielo: 16, sombra: 16, luz: 12, natura: 10 } }
});
const EN = { sant_pradera: 'pradera', vendaval: 'pradera', fragua_pradera: 'pradera', raices: 'bosque', fragua_bosque: 'bosque', costa: 'puerto', templo: 'puerto', fragua_puerto: 'puerto', tienda_puerto: 'puerto', casa_nerea: 'puerto', sant_ruinas: 'ruinas' };
const CERRADA = { volcan: 'parte1', canon: 'orbe_fuego', ruinas: 'orbe_tierra', bastion: 'orbe_rayo', cumbre: 'parte2' };   // zona cerrada: avance de la historia que la abre
REG.puerto = [.17, .83, 'Puerto Hundido']; REG_LINK.push(['bosque', 'puerto']);
/* armas salvajes únicas */
MAPS.pradera.E('fiera', 42, 4, { id: 'fi_rayo', arma: ['dagas', 'rayo', 9, { nick: 'Relámpago', relic: 1 }], when: () => Misiones.st('caza1') === 1 && !G.flags.fi_rayo });
MAPS.bosque.E('fiera', 7, 33, { id: 'fi_luna', arma: ['arco', 'sombra', 16, { nick: 'Luna Hueca', relic: 1 }], when: () => Misiones.st('caza2') === 1 && !G.flags.fi_luna });
MAPS.costa.E('fiera', 51, 20, { id: 'fi_marea', arma: ['hacha', 'agua', 23, { nick: 'Marejada', relic: 1 }], when: () => Misiones.st('caza3') === 1 && !G.flags.fi_marea });
