/* ============================================================
   MÓDULO 26 · ZONAS DE LA CRÓNICA, PARTE 2: Paso Volcánico y el Horno de
   Ignar, Cañón Roto y la Mina Sin Fondo, Ruinas y el Archivo Helado, y los
   rincones de las zonas viejas que solo abre un orbe
   ============================================================ */
/* ---------- Dibujos propios ---------- */
Object.assign(DIBUJO.ent, {
  raiz: e => Tiles.fino('raiz' + (e.x & 3), 24, 40, P => { const R = mulberry(e.x * 17 + 3); for (let i = 0; i < 8; i++) { let x = 7 + R() * 34, y = 79, d = (R() - .5) * 1.6; for (let n = 0; n < 30 + R() * 24; n++) { d += (R() - .5) * .6; d *= .93; x += d; y -= 1; const g = Math.max(2, 7 - n * .11); P.rect(Math.round(x - g / 2), y, Math.round(g), 1, '#241820'); P.rect(Math.round(x - g / 2), y, 2, 1, n % 11 === 5 ? '#d8a070' : i & 1 ? '#8c6c5c' : '#70544c'); } } }),
  pena: () => Tiles.fino('pena', 24, 40, P => { const K = ['#e8c49c', '#b88c68', '#886048', '#5c4034', '#2c1c1c']; P.bola(26, 58, 21, 19, K, { tex: .35, rough: .09, cel: 4, lob: 4, s: 2 }); P.bola(14, 68, 11, 10, K, { tex: .35, rough: .1, cel: 4, s: 5 }); P.area(8, 40, 34, 38, (x, y) => P.get(x, y) && Math.abs(vn(x / 9 + 3, y / 8) - .5) < .035 ? '#ffc868' : 0); }),
  brasero: (e, T) => { const on = !!G.flags[e.id], f = on && !OPTS.calm ? Math.floor(T / 130) % 4 : 0; return Tiles.fino('brasero' + on + f, 24, 40, P => { const K = on ? ['#c8b0a0', '#98807c', '#6c5860', '#443844', '#1c141c'] : ['#f0fcff', '#b8dcf0', '#80acd0', '#50789c', '#243c5c']; P.rect(22, 58, 5, 18, K[3]); P.rect(22, 58, 2, 18, K[1]); P.area(13, 74, 23, 5, (x, y) => y === 78 || x === 13 || x === 35 ? K[4] : y === 74 ? K[0] : K[2]); P.area(8, 46, 33, 14, (x, y) => { const w = 16 - (y - 46) * .75, d = x + .5 - 24.5; return Math.abs(d) > w ? 0 : Math.abs(d) > w - 1.3 || y === 59 ? K[4] : y < 48 ? K[0] : d < -4 ? K[1] : d < 6 ? K[2] : K[3]; }); if (on) P.area(10, 14, 29, 34, (x, y) => { const t = (48 - y) / 30, w = 11 * (1 - t) * (.7 + vn(x / 4 + f * 3, y / 6 + f * 5) * .7), d = Math.abs(x - 24.5 - Math.sin(y / 5 + f * 1.6) * t * 4); return d > w ? 0 : d < w * .35 ? '#fff4b0' : d < w * .7 ? '#ffb840' : '#e86028'; }); else for (let i = 0; i < 5; i++) P.area(11 + i * 6, 58, 4, 8 + (i * 5 % 7), (x, y) => Math.abs(x - 13 - i * 6) < 2 - (y - 58) * .16 ? K[1] : 0); }); },
  /* plataforma del montacargas: se pisa, así que va al ras del suelo */
  montacargas: () => Tiles.fino('montacargas', 24, 40, P => { P.rect(6, 46, 36, 34, TINTA); tablas(P, 8, 48, 32, 30, MADERA, 7); for (const [x, y] of [[6, 46], [37, 46], [6, 75], [37, 75]]) { P.rect(x, y, 5, 5, '#3c4050'); P.rect(x + 1, y + 1, 2, 2, '#b0b8c8'); } P.area(18, 54, 12, 16, (x, y) => Math.abs(x - 23.5) < (y < 62 ? (y - 54) * .7 : 2) ? '#ffd870' : 0); }),
  /* alguien dormido dentro del hielo */
  urna: e => Tiles.fino('urna' + e.x + '_' + e.y, 24, 40, P => { const K = ['#f4fcff', '#b8e0f4', '#7cb0d8', '#4c7cac', '#243c64'], im = charSprite({ ...e.cara, dor: 1 }, 'down', 0, false), d = new Uint32Array(im.getContext('2d').getImageData(0, 0, im.width, im.height).data.buffer); P.area(6, 14, 37, 64, (x, y) => { const t = Math.abs(x - 24) / 18 + Math.max(0, 22 - y) / 14, o = t > 1 - vn(x / 5, y / 7) * .08; if (t > 1.02) return 0; if (o || y > 75 || y < 16) return K[4]; const q = d[(y - 20) * im.width + x - 4] || 0, c = x - y * .4, l = ((c % 26) + 26) % 26; if (x > 6 && y >= 20 && y - 20 < im.height && x - 4 < im.width && q >>> 24 > 128) { const h = [q & 255, q >> 8 & 255, q >> 16 & 255]; return mix(hex(h), l < 3 ? '#ffffff' : '#7cb0d8', l < 3 ? .55 : .42); } return l < 3 ? K[0] : x < 14 ? K[1] : x > 36 ? K[3] : K[2]; }); })
});

/* ---------- PASO VOLCÁNICO: la fragua, el cráter y la gente ---------- */
fragua('volcan', 'del Paso', ['volcan', 8, 16], L(2, 1, 4, 0), 'berta'); fragua('canon', 'del Cañón', ['canon', 18, 23], L(3, 6, 1, 4), 'zoilo'); fragua('ruinas', 'de las Ruinas', ['ruinas', 15, 34], L(0, 5, 4, 1), 'greta');
(() => {
  const m = MAPS.volcan; m.prop('house', 6, 11, 5, 5, { dx: 2, roof: 'rojo', icon: 'yunque' }).E('warp', 8, 15, { to: 'fragua_volcan', tx: 5, ty: 6, dir: 'up', door: 1 }).O(' ', 6, 16, 8, 3).E('npc', 13, 17, { look: L(4, 5, 0, 4), dir: 'left', talk: 'mercader' });
  m.prop('cueva', 33, 3, 3, 3, { flag: 'abre_horno' }).E('warp', 34, 5, { to: 'horno', tx: 16, ty: 40, dir: 'up', door: 1, need: 'abre_horno', closed: 'Una puerta de hierro, cerrada por fuera con tres cadenas. Está caliente. Alguien escribió con carbón: «No abran aunque lo pida yo».' }).O(' ', 33, 6, 3, 1);
  m.road([[24, 29], [24, 35]]).exits([[24, 35], [25, 35]], 'canon', 0, -34, 'down'); for (const x of [24, 25]) m.E('raiz', x, 32, { id: 'raiz_vol' }); m.O(' ', 22, 30, 1, 1).E('sign', 22, 30, { text: 'Al sur: Cañón Roto.\nLas raíces crecieron la noche que se cerró el cráter. No se dejan cortar.' });
  m.E('npc', 32, 7, { look: L(1, 2, 3, 4), dir: 'right', talk: 'lumbre', when: aun('orbe_fuego') }).E('npc', 11, 20, { look: L(1, 2, 3, 4), dir: 'up', talk: 'lumbre2', when: F_('orbe_fuego') }).E('npc', 15, 7, { look: L(1, 3, 1, 5), dir: 'down', talk: 'inara4' }).O(' ', 15, 8).E('npc', 27, 17, { look: L(0, 1, 2, 6), dir: 'down', talk: 'cartero' });
  m.E('trainer', 30, 14, { t: 'vo1', dir: 'down', sight: 3 }).E('trainer', 15, 26, { t: 'vo2', dir: 'left', sight: 2 }).E('trainer', 36, 15, { t: 'vo3', dir: 'left', sight: 3, when: aun('perdon_vo3') }).E('trainer', 36, 32, { t: 'hollin', dir: 'left', sight: 0 }).O(' ', 35, 32, 2, 1).E('chest', 24, 5, { c: 'r', loot: { piedra_solar: 1, drusa: 1 } });
  m.E('fiera', 24, 14, { id: 'fi_solfa', arma: ['mandoble', 'fuego', 33, { nick: 'Solfatara', relic: 1 }], when: () => Misiones.st('caza4') === 1 && !G.flags.fi_solfa }).O(' ', 23, 14, 3, 1);
  for (const [i, x, y, t] of [[1, 9, 30, '«Si encuentras a alguien dormido, no lo sacudas. Abrígalo. Los que no pasan frío sueñan mejor. Eira, médica de las Ruinas».'], [2, 37, 19, '«Ya van cuarenta. La gente me los sube en brazos. Les reviso el pulso cada hora. No he dormido, pero ellos sí, así que está bien. Eira».'], [3, 39, 4, '«Un señor muy cansado vino a ayudarme. Tiene manos de herrero y no se queja del frío. Me preguntó qué quería salvar. Qué pregunta tan bonita. Eira».']]) m.E('brillo', x, y, { id: 'carta' + i, when: () => Misiones.st('cartas') === 1 && !G.flags['carta' + i], text: ['Una carta con las orillas quemadas. Dice:', t] }).O(' ', x, y);
})();

/* ---------- EL HORNO DE IGNAR ---------- */
(() => {
  const m = gruta('horno', 'Horno de Ignar', 34, 42, 'horno', 'g', { music: 'volcan' }); m.road([[16, 41], [16, 30]]).O('#', 17, 41); abre(m, 10, 30, 14, 8); abre(m, 3, 22, 6, 14); m.road([[8, 33], [10, 33]]).road([[16, 30], [16, 25]]); abre(m, 11, 16, 14, 10); m.road([[24, 20], [27, 20]]); abre(m, 27, 13, 6, 14); m.road([[8, 18], [11, 18]]); abre(m, 3, 10, 6, 11); m.road([[16, 16], [16, 10]]); abre(m, 8, 3, 18, 8);
  const rio = (x, y) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], R = [rio(16, 27), rio(9, 18), rio(16, 12)]; for (const r of R) for (const [x, y] of r) m.G('l', x, y); m.G('l', 11, 31, 2, 3).G('l', 21, 31, 2, 2).G('l', 12, 22, 3, 2).G('l', 21, 17, 2, 2).G('l', 8, 4, 2, 6).G('l', 24, 4, 2, 6).G('l', 31, 22, 2, 4);
  const val = (x, y, i, msg) => m.E('palanca', x, y, { id: 'valvula' + i, enfria: R[i - 1], msg }); val(5, 23, 1, 'La válvula chilla. El primer río de lava se enfría y se vuelve piedra, al norte de la entrada.'); val(30, 14, 2, 'El segundo río se apaga, al oeste de la sala grande. Del otro lado alguien golpea hierro, despacio.'); val(4, 11, 3, 'El último río se vuelve piedra, al norte. Los golpes se detienen.');
  m.O('H', 3, 26, 3, 6).O('H', 20, 34, 3, 3).O('H', 30, 16, 3, 5).O('J', 3, 13, 3, 4).O('H', 11, 17, 3, 3).O('K', 13, 4).O('K', 20, 4).O('K', 13, 9).O('K', 20, 9).O('L', 15, 30).O('L', 18, 30).O('L', 15, 25).O('L', 18, 25);
  m.E('warp', 16, 41, { to: 'volcan', tx: 34, ty: 6, dir: 'down', edge: 1 });
  m.E('trainer', 13, 34, { t: 'ho1', dir: 'right', sight: 3 }).E('trainer', 7, 26, { t: 'ho2', dir: 'left', sight: 2 }).E('trainer', 20, 23, { t: 'ho3', dir: 'left', sight: 3 }).E('trainer', 28, 16, { t: 'ho4', dir: 'down', sight: 3 }).E('trainer', 16, 5, { t: 'ignar', dir: 'down', sight: 0 });
  m.E('vein', 8, 35, { metal: 'mithril' }).E('vein', 31, 26, { metal: 'mithril' }).O(' ', 30, 26).E('vein', 3, 20, { metal: 'acero' }).E('chest', 23, 37, { loot: { kit2: 4, aceite: 2 } }).E('chest', 32, 13, { loot: { nucleo_fuego: 2, mithril: 3 } }).E('chest', 8, 10, { c: 'r', loot: { piedra_solar: 1, drusa: 1 } }).E('chest', 23, 3, { loot: { kit3: 2, chispa: 1 } });
  m.E('sign', 18, 38, { text: 'Carbón sobre hierro, con letra grande: «Día 9. Puse el primer río. Día 15, el segundo. Día 22, el último. Ya no me acuerdo de la canción».' }).O(' ', 18, 37); m.scatter('r', 3, 3, 28, 36, .02); addMap(m);
})();

/* ---------- CAÑÓN ROTO ---------- */
(() => {
  const m = new MapB('canon', 'Cañón Roto', 50, 44, 'canon', 'g', { music: 'canon' }); m.O('#', 0, 0, 50, 44);
  m.road([[24, 0], [24, 20]]); abre(m, 19, 5, 12, 8); abre(m, 14, 18, 22, 12); m.road([[14, 26], [4, 26]]); abre(m, 3, 14, 9, 22); m.road([[35, 24], [41, 24]]); abre(m, 39, 8, 9, 28); m.road([[24, 29], [24, 35]]); abre(m, 19, 33, 19, 6); m.road([[17, 26], [33, 26]]).road([[24, 20], [24, 29]]).road([[18, 23], [18, 26]]).road([[30, 23], [30, 26]]);
  m.exits([[24, 0], [25, 0]], 'volcan', 0, 34, 'up');
  m.prop('house', 16, 18, 5, 5, { dx: 2, roof: 'rojo', icon: 'yunque' }).E('warp', 18, 22, { to: 'fragua_canon', tx: 5, ty: 6, dir: 'up', door: 1 }).prop('house', 28, 18, 5, 5, { dx: 2, roof: 'morado' }).E('warp', 30, 22, { to: 'casa_tarek', tx: 4, ty: 6, dir: 'up', door: 1 });
  m.prop('cueva', 27, 31, 3, 3, { flag: 'abre_mina' }).E('warp', 28, 33, { to: 'mina', tx: 17, ty: 38, dir: 'up', door: 1, need: 'abre_mina', closed: 'La mina está tapiada con piedras acomodadas una por una, desde afuera. Con mucho cuidado.' }).O(' ', 27, 34, 3, 1);
  m.O('H', 3, 14, 4, 9).O('H', 8, 29, 4, 6).O('H', 44, 10, 4, 8).O('H', 39, 27, 4, 8).O('J', 3, 30, 3, 5).O('J', 44, 19, 3, 4).O('H', 20, 5, 4, 3).O('H', 32, 36, 5, 3).O('L', 22, 24).O('L', 27, 24).O('L', 34, 23).O('L', 15, 28).O('L', 23, 33).O('L', 26, 33);
  m.E('npc', 28, 8, { look: { ...KAEL, skin: 5, dor: 1 }, caido: 1, dir: 'down', talk: 'kael_caido', when: aun('kael_herido') });
  m.E('escena', 24, 9, { id: 'kael_visto', zona: [23, 7, 4, 3], si: aun('kael_herido'), run: async W => { await say('Alguien está tirado entre las piedras, a la derecha del camino. Trae una bufanda que conoces.'); } });
  m.E('npc', 25, 22, { look: L(3, 1, 4, 6), dir: 'down', talk: 'tarek', when: aun('abre_mina') }).O(' ', 25, 23).E('npc', 32, 27, { look: L(2, 3, 0, 2), dir: 'up', talk: 'nona', wander: 1 }).E('npc', 15, 24, { look: L(4, 5, 0, 4), dir: 'right', talk: 'mercader' }).E('npc', 21, 28, { look: L(1, 0, 2, 7), dir: 'up', talk: 'pipo' }).E('npc', 34, 28, { look: L(1, 3, 1, 5), dir: 'left', talk: 'inara5' });
  for (const [i, x, y, q] of [[1, 4, 23, L(2, 0, 1, 4)], [2, 47, 8, L(3, 1, 0, 1)], [3, 46, 34, L(0, 4, 2, 5)]]) m.E('npc', x, y, { id: 'minero' + i, look: { ...q, dor: 1 }, caido: 1, dir: 'down', talk: 'minero' + i, when: aun('min' + i) }).O(' ', x - 1, y, 2, 1).E('npc', [20, 29, 27][i - 1], [25, 28, 29][i - 1], { id: 'minero' + i + 'b', look: q, dir: 'down', talk: 'minero' + i, when: F_('min' + i) });
  m.O(' ', 39, 33, 9, 1).O('#', 39, 32, 8, 1).O('#', 39, 31, 8, 1).O(' ', 47, 30, 1, 5).O('H', 39, 34, 5, 2); m.E('raiz', 47, 31, { id: 'raiz_canon' });
  m.E('trainer', 9, 24, { t: 'ca1', dir: 'down', sight: 3 }).E('trainer', 6, 31, { t: 'ca2', dir: 'up', sight: 4 }).E('trainer', 43, 14, { t: 'ca3', dir: 'up', sight: 3 }).E('trainer', 41, 20, { t: 'ca4', dir: 'down', sight: 4, when: aun('perdon_ca4') }).E('trainer', 29, 11, { t: 'ca5', dir: 'left', sight: 3 }).E('trainer', 34, 34, { t: 'pala', dir: 'left', sight: 0 });
  m.E('vein', 11, 16, { metal: 'mithril' }).E('vein', 39, 10, { metal: 'mithril' }).E('vein', 20, 38, { metal: 'acero' }).E('vein', 3, 35, { metal: 'mithril' }).E('chest', 11, 20, { loot: { kit2: 4, nucleo_tierra: 2 } }).E('chest', 40, 35, { loot: { mithril: 3, chispa: 1 } }).E('chest', 20, 12, { loot: { sello_m: 2 } }).E('chest', 37, 37, { c: 'r', loot: { piedra_umbria: 1, drusa: 2 } }).E('chest', 47, 24, { loot: { aceite: 2, kit3: 1 } });
  abre(m, 30, 2, 6, 3); m.road([[29, 5], [30, 3]], 1, null); abre(m, 30, 4, 1, 2); m.E('pena', 30, 5, { id: 'pena_canon' }).E('chest', 34, 2, { c: 'r', loot: { piedra_tormenta: 1, drusa: 2, kit3: 1 } });
  m.E('sign', 22, 11, { text: 'CAÑÓN ROTO\nSur: Campamento Piedra Honda. Toda persona es bienvenida, dice Tarek. Traiga hambre.' }).E('sign', 22, 35, { text: 'MINA SIN FONDO\nCerrada por orden de Tarek, el Cantero.\nAbajo, grabados a mano, catorce nombres.' });
  m.E('fiera', 46, 12, { id: 'fi_coloso', arma: ['mazo', 'tierra', 41, { nick: 'Coloso', relic: 1 }], when: () => Misiones.st('caza5') === 1 && !G.flags.fi_coloso });
  m.scatter('T', 3, 5, 44, 34, .035).scatter('r', 3, 5, 44, 34, .02).scatter('B', 3, 5, 44, 34, .008); addMap(m);
  room('casa_tarek', 'Casa de Tarek', 8, 8, ['canon', 30, 23]).E('bed', 1, 2).E('shelf', 3, 2).E('table', 5, 4, { }).E('rack', 7, 2).E('barrel', 0, 6).E('npc', 3, 4, { look: { ...KAEL, skin: 1 }, dir: 'down', talk: 'kael_cama', when: () => G.flags.tarek1 && !G.flags.orbe_tierra }).E('sign', 6, 2, { text: 'Catorce cascos colgados en la pared, limpios. Debajo de cada uno, una taza servida. Siguen tibias.' });
})();

/* ---------- MINA SIN FONDO ---------- */
(() => {
  const m = gruta('mina', 'Mina Sin Fondo', 36, 40, 'mina'); m.road([[17, 39], [17, 30]]).O('#', 18, 39); abre(m, 12, 30, 12, 7); abre(m, 3, 18, 9, 11); abre(m, 24, 18, 9, 11); abre(m, 3, 4, 8, 11); m.road([[17, 30], [17, 11]]); abre(m, 12, 3, 12, 9); abre(m, 26, 4, 7, 10);
  const sube = (x, y, a, b) => m.E('warp', x, y, { to: 'mina', tx: a, ty: b, dir: 'down', mat: 1, ver: 'montacargas' }).G('p', x, y); sube(12, 31, 5, 27); sube(4, 27, 13, 31); sube(23, 31, 30, 27); sube(31, 27, 22, 31); sube(10, 19, 9, 13); sube(10, 13, 9, 19); sube(25, 19, 27, 12); sube(26, 12, 26, 19);
  m.O('H', 3, 18, 4, 4).O('H', 8, 23, 4, 5).O('H', 28, 18, 5, 4).O('H', 24, 24, 4, 4).O('J', 3, 5, 3, 5).O('J', 30, 9, 3, 4).O('H', 13, 34, 3, 3).O('L', 16, 30).O('L', 19, 30).O('L', 16, 20).O('L', 19, 20).O('L', 14, 3).O('L', 21, 3);
  m.E('warp', 17, 39, { to: 'canon', tx: 28, ty: 34, dir: 'down', edge: 1 });
  m.E('trainer', 7, 22, { t: 'mi1', dir: 'down', sight: 3 }).E('trainer', 8, 8, { t: 'mi2', dir: 'down', sight: 3 }).E('trainer', 28, 23, { t: 'mi3', dir: 'up', sight: 2 }).O(' ', 28, 20, 1, 3).E('trainer', 28, 7, { t: 'mi4', dir: 'down', sight: 3, when: aun('perdon_mi4') });
  const g = { cond: ganados('mi1', 'mi2', 'mi3', 'mi4'), closed: 'Una reja de vigas. Del otro lado alguien acomoda piedras, una sobre otra, sin prisa. Cuatro candados la cierran: los cuida gente de arriba, por los montacargas.' }; m.E('gate', 17, 15, { id: 'reja_mi1', ...g }).E('gate', 18, 15, { id: 'reja_mi2', ...g });
  m.E('trainer', 17, 5, { t: 'tarek', dir: 'down', sight: 0 }).O('K', 13, 6).O('K', 22, 6).O('K', 13, 10).O('K', 22, 10);
  m.E('vein', 11, 28, { metal: 'mithril' }).E('vein', 32, 23, { metal: 'mithril' }).E('vein', 5, 4, { metal: 'mithril' }).E('chest', 3, 24, { loot: { kit2: 4, sello_m: 1 } }).E('chest', 32, 28, { loot: { nucleo_tierra: 2, chispa: 1 } }).E('chest', 3, 13, { c: 'r', loot: { piedra_solar: 1, drusa: 1 } }).E('chest', 32, 4, { loot: { mithril: 4, kit3: 1 } }).E('chest', 23, 3, { loot: { kit3: 1, drusa: 1 } });
  m.E('sign', 20, 36, { text: 'Una libreta, letra de Tarek: «Anoche moví la piedra grande y no me acuerdo. Julián estaba debajo del toldo. Lo llevé lejos, donde yo no llegue caminando dormido».' }).O(' ', 19, 35, 2, 1); m.scatter('r', 3, 3, 30, 34, .03); addMap(m);
})();

/* ---------- RUINAS HELADAS: fragua, hogueras y la puerta del Archivo ---------- */
(() => {
  const m = MAPS.ruinas; m.O(' ', 13, 29, 7, 7).prop('house', 13, 29, 5, 5, { dx: 2, roof: 'azul', icon: 'yunque' }).E('warp', 15, 33, { to: 'fragua_ruinas', tx: 5, ty: 6, dir: 'up', door: 1 }).E('npc', 19, 33, { look: L(4, 5, 0, 4), dir: 'left', talk: 'mercader' }).O(' ', 13, 34, 8, 2);
  m.prop('temple', 35, 3, 5, 5, { flag: 'abre_archivo' }).E('warp', 37, 7, { to: 'archivo', tx: 18, ty: 42, dir: 'up', door: 1, need: 'abre_archivo', closed: 'La puerta del Archivo es un solo bloque de hielo. Tres canales bajan hasta aquí desde los braseros de las Ruinas.' });
  const br = (x, y, i) => m.E('brasero', x, y, { id: 'hoguera' + i, msg() { const n = cuantos('hoguera1', 'hoguera2', 'hoguera3'); if (n === 3) G.flags.abre_archivo = 1; return n === 3 ? 'El tercer brasero ruge. Al noreste, la puerta del Archivo suelta un río de agua tibia y queda abierta.' : `El brasero prende con un suspiro. El hielo del canal empieza a correr. Van ${n} de tres.`; } }); br(4, 14, 1); br(17, 7, 2); br(39, 13, 3); m.O(' ', 4, 15).O(' ', 17, 8).O(' ', 38, 13);
  m.E('trainer', 6, 16, { t: 'ru1', dir: 'up', sight: 3 }).E('trainer', 14, 8, { t: 'ru2', dir: 'right', sight: 2 }).E('trainer', 37, 15, { t: 'ru3', dir: 'up', sight: 2, when: aun('perdon_ru3') }).E('npc', 33, 10, { look: L(0, 1, 5, 6), dir: 'right', talk: 'ulises' }).O(' ', 32, 10, 3, 1).E('npc', 9, 29, { look: L(1, 3, 1, 5), dir: 'up', talk: 'inara6' }).O(' ', 8, 28, 3, 1);
  m.E('fiera', 5, 32, { id: 'fi_aguja', arma: ['lanza', 'hielo', 49, { nick: 'Aguja Blanca', relic: 1 }], when: () => Misiones.st('caza6') === 1 && !G.flags.fi_aguja }).O(' ', 4, 32, 3, 1).O(' ', 5, 28, 1, 5);
  m.E('trainer', 32, 7, { t: 'invierno', dir: 'down', sight: 0 }).O(' ', 32, 8);
  for (const [i, x, y] of [[1, 10, 14], [2, 22, 22], [3, 30, 20], [4, 9, 31]]) m.E('brillo', x, y, { id: 'manta' + i, when: () => Misiones.st('mantas') === 1 && !G.flags['manta' + i], text: pick(['Una mujer dormida bajo la nieve. La envuelves en una manta. Deja de temblar.', 'Un muchacho dormido contra una columna. Le tapas hasta la barbilla.', 'Dos hermanos dormidos, espalda con espalda. Una manta alcanza para los dos.']) }).O(' ', x, y);
})();

/* ---------- ARCHIVO HELADO ---------- */
/* rocas de la pista: se cruza en seis deslizadas y desde cualquier parada se puede volver a la entrada */
const PISTA = [[12, 25], [13, 24], [24, 20], [21, 22], [18, 25], [14, 26], [14, 27], [15, 27], [19, 24], [25, 25], [22, 27], [18, 26], [16, 24], [15, 20]];
(() => {
  const m = gruta('archivo', 'Archivo Helado', 38, 44, 'glaciar', 'g', { music: 'ruinas' }); m.road([[18, 43], [18, 32]]).O('#', 19, 43); abre(m, 12, 32, 14, 8); abre(m, 3, 17, 7, 14); abre(m, 28, 17, 7, 14); m.road([[18, 32], [18, 29]]).road([[18, 18], [18, 12]]); abre(m, 10, 3, 18, 10);
  abre(m, 12, 19, 14, 11); m.G('x', 12, 19, 14, 11); for (const [x, y] of PISTA) m.O('r', x, y).G('g', x, y); m.G('g', 18, 29, 2, 1).G('g', 18, 19, 2, 1);
  m.G('p', 10, 24, 2, 1).O(' ', 10, 24, 2, 1).G('p', 26, 24, 2, 1).O(' ', 26, 24, 2, 1).road([[9, 30], [9, 34], [12, 34]], 1, 'p').road([[28, 30], [28, 34], [25, 34]], 1, 'p'); m.E('pena', 9, 32, { id: 'pena_arch1' }).E('pena', 28, 32, { id: 'pena_arch2' });
  m.O('H', 3, 18, 3, 6).O('H', 7, 27, 3, 3).O('H', 32, 18, 3, 6).O('H', 28, 27, 2, 3).O('J', 3, 27, 2, 4).O('H', 13, 37, 4, 3).O('K', 13, 33).O('K', 24, 33).O('K', 12, 5).O('K', 25, 5).O('K', 12, 10).O('K', 25, 10).O('L', 17, 32).O('L', 20, 32).O('L', 16, 12).O('L', 21, 12);
  m.E('warp', 18, 43, { to: 'ruinas', tx: 37, ty: 8, dir: 'down', edge: 1 });
  m.E('trainer', 22, 35, { t: 'ar1', dir: 'left', sight: 3 }).E('trainer', 7, 21, { t: 'ar2', dir: 'down', sight: 3 }).E('trainer', 30, 21, { t: 'ar3', dir: 'down', sight: 3 });
  const g = { cond: ganados('ar1', 'ar2', 'ar3'), closed: 'Una reja de hielo con tres pulsos adentro, como tres corazones lentos. Uno por cada quien que cuida el Archivo.' }; m.E('gate', 18, 15, { id: 'reja_ar1', ...g }).E('gate', 19, 15, { id: 'reja_ar2', ...g });
  abre(m, 20, 17, 1, 1); m.E('palanca', 20, 17, { id: 'sendero_arch', enfria: [[18, 20], [18, 21], [18, 22], [18, 23], [18, 24], [17, 24], [17, 25], [17, 26], [17, 27], [18, 27], [18, 28]], msg: 'Un rastrillo de hierro cruza la pista y deja un sendero de escarcha. Por ahí ya no se resbala.' });
  m.E('trainer', 18, 4, { t: 'eira', dir: 'down', sight: 0 });
  const U = (x, y, c, t) => m.E('urna', x, y, { cara: c, text: t }); U(10, 4, L(2, 1, 3, 1), 'Etiqueta: «Panadera. 41 años. Dice el nombre de un gato. Le contesté por él».'); U(14, 3, L(1, 0, 1, 4), 'Etiqueta: «Niño. Llegó con una piedra en la mano. No se la quité».'); U(22, 3, L(3, 4, 0, 5), 'Etiqueta: «Guardia. Su hermano cuida el camino del norte. Le escribí tres veces».'); U(27, 4, L(0, 3, 2, 0), 'Etiqueta: «Paciente 1. Me la trajo el señor de las manos de herrero. Se llama como mi madre. Es mi madre».'); U(10, 8, L(4, 2, 4, 2), 'Etiqueta: «Músico. Mueve los dedos a las tres de la mañana».'); U(27, 8, L(2, 5, 1, 3), 'La etiqueta está en blanco. Hay un espacio libre a un lado, del tamaño de alguien como tú.');
  m.E('vein', 3, 25, { metal: 'mithril' }).O(' ', 3, 24).E('vein', 34, 25, { metal: 'mithril' }).O(' ', 34, 24).E('chest', 25, 39, { loot: { kit3: 2, aceite: 2 } }).E('chest', 9, 17, { loot: { nucleo_hielo: 3, sello_m: 1 } }).E('chest', 28, 17, { c: 'r', loot: { piedra_abisal: 1, drusa: 2 } }).E('chest', 34, 30, { loot: { mithril: 4, chispa: 1 } });
  m.E('sign', 15, 41, { text: 'Tinta congelada: «Doscientos doce. Ninguno ha despertado. En el hielo, por lo menos, no se hacen viejos esperando».' }).O(' ', 15, 40, 4, 2); addMap(m);
})();

/* ---------- LO QUE ZAAH ESCONDIÓ: rincones que solo abre un orbe ---------- */
const SECRETOS = ['sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'sec6'];
{
  const V = MAPS.vendaval, R = MAPS.raices, P = MAPS.pradera, B = MAPS.bosque, C = MAPS.costa, H = MAPS.puerto, cof = (m, x, y, id, o) => m.E('chest', x, y, { id, c: 'r', ...o });
  abre(V, 2, 14, 5, 5); abre(V, 5, 19, 1, 4); V.E('raiz', 5, 20, { id: 'raiz_vend' }); cof(V, 3, 15, 'sec1', { weapon: ['arco', 'viento', 36, { nick: 'Último Aliento', relic: 1, br: 'tormenta' }] });
  abre(R, 27, 14, 6, 5); abre(R, 29, 19, 1, 6); R.E('raiz', 29, 21, { id: 'raiz_raices' }); cof(R, 30, 15, 'sec2', { weapon: ['baston', 'natura', 37, { nick: 'Raíz Madre', relic: 1, br: 'astral' }] });
  P.O(' ', 42, 19, 2, 13).O('T', 42, 32, 2, 2); for (const x of [42, 43]) P.E('pena', x, 23, { id: 'pena_prad' }); cof(P, 42, 30, 'sec3', { weapon: ['escudo', 'forja', 42, { nick: 'Portón', relic: 1, br: 'solar' }] });
  B.G('w', 34, 32, 5, 5).G('g', 36, 34).O(' ', 33, 31, 6, 6).E('freeze', 34, 34, { id: 'hielo_lago', hondo: 1, tiles: [[34, 34], [35, 34]] }); cof(B, 36, 34, 'sec4', { weapon: ['dagas', 'sombra', 50, { nick: 'Dos Lunas', relic: 1, br: 'umbria' }] });
  C.G('g', 10, 27, 4, 2).O(' ', 10, 22, 4, 7).E('freeze', 11, 24, { id: 'hielo_isla', hondo: 1, tiles: [[11, 24], [11, 25], [11, 26]] }); cof(C, 12, 27, 'sec5', { weapon: ['hacha', 'rayo', 50, { nick: 'Quilla Rota', relic: 1, br: 'abisal' }] });
  H.G('g', 13, 25, 3, 3).E('freeze', 8, 25, { id: 'hielo_puerto', hondo: 1, tiles: [8, 9, 10, 11, 12].map(x => [x, 25]) }); cof(H, 15, 26, 'sec6', { loot: { zaahita: 1, drusa: 3 } });
  /* mostrar qué hay del otro lado: un cartel por cada lugar */
  C.E('sign', 13, 21, { text: 'Desde aquí se ve un islote con un cofre. Entre tú y él, agua honda.' });
}

Object.assign(WILD, {
  horno: { lv: [31, 34], f: { mazo: 18, hacha: 17, mandoble: 16, guanteletes: 15, escudo: 12, katana: 12, baston: 10 }, t: { fuego: 46, tierra: 18, forja: 16, rayo: 12, sombra: 8 } },
  canon: { lv: [35, 38], f: { mazo: 16, lanza: 15, hacha: 14, guanteletes: 14, arco: 12, espada: 11, mandoble: 10, dagas: 8 }, t: { tierra: 34, fuego: 16, viento: 16, rayo: 14, forja: 12, luz: 8 } },
  mina: { lv: [39, 42], f: { mazo: 18, escudo: 15, hacha: 15, guanteletes: 14, mandoble: 13, lanza: 13, guadana: 12 }, t: { tierra: 46, forja: 18, sombra: 18, fuego: 10, rayo: 8 } },
  archivo: { lv: [47, 50], f: { lanza: 15, baston: 15, escudo: 14, katana: 14, arco: 12, guadana: 12, espada: 10, dagas: 8 }, t: { hielo: 46, agua: 16, luz: 16, sombra: 12, viento: 10 } }
});
Object.assign(EN, { horno: 'volcan', fragua_volcan: 'volcan', mina: 'canon', fragua_canon: 'canon', casa_tarek: 'canon', archivo: 'ruinas', fragua_ruinas: 'ruinas' });
REG.canon = [.84, .83, 'Cañón Roto']; REG_LINK.push(['volcan', 'canon']);
