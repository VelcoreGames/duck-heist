/* ============================================================
   MÓDULO 33 · LEYENDAS: doce armas de cuentos, mitos y libros viejos.
   Son de tipo Mito más un elemento, tienen su propio dibujo y su
   propia técnica, y no se funden con nada.
   Todas salen de historias de dominio público; los dibujos son propios.
   ============================================================ */
const LEY_K = { ps: 1.18, atq: 1.2, def: 1.18, mag: 1.2, res: 1.18, vel: 1.14, cr: 6 };
/* f familia · t2 elemento · de de dónde viene · up lo suyo · mv su técnica · grito su golpe final a solas */
const LEY = {
  excalibur: { f: 'espada', t2: 'luz', n: 'Excálibur', de: 'Leyenda del rey Arturo', up: { def: 1.06, res: 1.06 }, grito: 'Por Camelot', cuento: 'La guardó una dama bajo el agua, hasta que alguien la pidió sin presumir.', mv: ['Juramento de la Mesa', 'fis', 104, 95, 8, { drain: .25, crit: 10 }] },
  kusanagi: { f: 'katana', t2: 'agua', n: 'Kusanagi', de: 'Crónicas antiguas de Japón', up: { vel: 1.08 }, grito: 'Ocho Cabezas, Un Tajo', cuento: 'Estaba dentro de la cola de una serpiente de ocho cabezas. Nadie preguntó cómo entró.', mv: ['Cola de la Serpiente', 'fis', 54, 95, 8, { hits: [2, 2], crit: 15 }] },
  dracula: { f: 'dagas', t2: 'sombra', n: 'Colmillos de Drácula', de: 'Drácula, de Bram Stoker', up: { vel: 1.05, atq: 1.04 }, grito: 'Los Muertos Viajan Deprisa', cuento: 'Entran solo si los invitas. Salen cuando ya no queda nada.', mv: ['Beso del Conde', 'fis', 84, 95, 8, { drain: .6 }] },
  cronos: { f: 'guadana', t2: 'hielo', n: 'Hoz de Cronos', de: 'Mitología griega', up: { mag: 1.08 }, grito: 'Se Acabó Tu Tiempo', cuento: 'Trae un reloj en el cuello. Si lo miras mucho, te devuelve la mirada.', mv: ['Instante Robado', 'fis', 96, 92, 8, { flinch: 30, crit: 10 }] },
  hojalata: { f: 'hacha', t2: 'forja', n: 'Hacha de Hojalata', de: 'El mago de Oz, de L. F. Baum', up: { ps: 1.08 }, grito: 'Con Todo el Corazón', cuento: 'Su leñador buscaba un corazón. Siempre lo trajo en el mango.', mv: ['Talar el Bosque', 'fis', 112, 90, 8, { brk: 1, dn: { def: 1 }, dnc: 100 }] },
  mjolnir: { f: 'mazo', t2: 'rayo', n: 'Mjölnir', de: 'Mitología nórdica', up: { atq: 1.08, vel: 1.25 }, grito: 'Martillo de Thor', cuento: 'Lo forjaron dos enanos en una noche de truenos. Le quedó corto el mango y nadie se ha atrevido a quejarse.', mv: ['Ira de Asgard', 'fis', 118, 92, 8, { brk: 1, st: ['paralisis', 40] }] },
  vorpal: { f: 'mandoble', t2: 'natura', n: 'Espada Vorpal', de: 'Alicia a través del espejo, de L. Carroll', up: { vel: 1.18 }, grito: 'Que le Corten la Cabeza', cuento: 'Sirve para una sola cosa, y el poema no explica bien cuál.', mv: ['¡Zis, Zas, Zumba!', 'fis', 42, 95, 8, { hits: [3, 3], crit: 15 }] },
  nemea: { f: 'guanteletes', t2: 'fuego', n: 'Garras de Nemea', de: 'Los doce trabajos de Hércules', up: { def: 1.12 }, grito: 'El Trabajo Trece', cuento: 'Del león que ningún filo podía cortar. Lo vencieron a mano, y de ahí salió la idea.', mv: ['Doce Trabajos', 'fis', 30, 95, 8, { hits: [3, 5], brk: 1 }] },
  quijote: { f: 'lanza', t2: 'tierra', n: 'Lanza de Don Quijote', de: 'Don Quijote, de Miguel de Cervantes', up: { ps: 1.06, atq: 1.06 }, grito: 'Non Fuyades, Cobardes', cuento: 'Está parchada tres veces. Jura que eran gigantes.', mv: ['Carga contra Molinos', 'fis', 132, 82, 6, { noLine: 1, recoil: .1 }] },
  medusa: { f: 'escudo', t2: 'sombra', n: 'Rostro de Medusa', de: 'El escudo de Atenea y Perseo', up: { res: 1.06 }, grito: 'Mírame a los Ojos', cuento: 'No la mires de frente. Ella también se siente sola, pero no la mires.', mv: ['Mirada de Piedra', 'fis', 94, 95, 8, { useDef: 1, flinch: 30 }] },
  robin: { f: 'arco', t2: 'viento', n: 'Arco de Robin Hood', de: 'Baladas de Sherwood', up: { vel: 1.06 }, grito: 'La Flecha Parte la Flecha', cuento: 'Nunca falla y nunca se queda con nada. Lo que roba, lo reparte.', mv: ['Diana de Sherwood', 'fis', 100, 0, 8, { noLine: 1, pierce: 1, crit: 20, far: 1 }] },
  reymono: { f: 'baston', t2: 'fuego', n: 'Bastón del Rey Mono', de: 'Viaje al Oeste', up: { mag: 1.04, atq: 1.3 }, grito: 'Revuelta en el Cielo', cuento: 'Cabe detrás de una oreja y también sostiene el mar. Depende de su humor.', mv: ['Setenta y Dos Formas', 'mag', 116, 95, 8, { crit: 15 }] }
};
const LEY_IDS = Object.keys(LEY);
for (const k of LEY_IDS) { const [n, c, p, a, pp, fx] = LEY[k].mv; MOVES['ley_' + k] = { id: 'ley_' + k, lv: 1, n, c, p, a, pp, fx, t: 'mito', t2: LEY[k].t2, src: 'ley' }; }
const leyesMias = () => LEY_IDS.filter(k => (G.leyes?.[k] || 0) > 1).length, tengoLey = k => todasLasArmas().some(w => w.ley === k);

/* ---------- Materiales: bl hoja, b2 segunda hoja, hd puño, tr guarnición, gem ojo ---------- */
const ORO3 = ['#fff0a8', '#e0a838', '#7c4a1c'];
const LEY_M = {
  excalibur: { bl: ['#ffffff', '#dfe9f6', '#a9bfd8', '#6c84a8', '#3c4c70'], b2: ['#fff6c8', '#ffd668', '#d89a30', '#94601c', '#543010'], hd: ['#5a86d8', '#2f4f9c', '#182c60'], tr: ORO3, o: '#101c3c', rune: '#ffd668', gem: ['#ffffff', '#c8f0ff', '#58b0f0', '#2860b8', '#102c68'] },
  kusanagi: { bl: ['#f4fff8', '#b4ecd8', '#62b8a8', '#2c7480', '#163c54'], b2: ['#d8ffe0', '#7cd48c', '#3c9060', '#1c5848', '#0c3030'], hd: ['#e8dcc0', '#a89470', '#5c4c38'], tr: ['#c8e8a0', '#6c9c54', '#2c5034'], o: '#0c2430', rune: '#e8fff4', gem: ['#fff8c0', '#ffe060', '#e08828', '#a04818', '#501c10'] },
  dracula: { bl: ['#ffe4e0', '#f08878', '#b8283c', '#701430', '#38081c'], b2: ['#f8f0e8', '#d8c8c0', '#a08c90', '#5c4c5c', '#2c2030'], hd: ['#54405c', '#302238', '#140c1c'], tr: ['#a8a0b0', '#564c64', '#241c30'], o: '#12060e', rune: '#ff6060', gem: ['#fff0c0', '#ffb040', '#f03828', '#98101c', '#400410'] },
  cronos: { bl: ['#ffffff', '#cdeefc', '#86bfe0', '#4c7cb0', '#2c4474'], b2: ['#f4e8ff', '#bca8ec', '#7c68c0', '#483c84', '#241c4c'], hd: ['#8878b0', '#4c4078', '#241c40'], tr: ORO3, o: '#141838', rune: '#ffe48c', gem: ['#ffffff', '#d0f0ff', '#78b8f0', '#3868b8', '#182c60'] },
  hojalata: { bl: ['#ffffff', '#d8dce0', '#a0a8b0', '#687078', '#3c4048'], b2: ['#f0e0d0', '#c8a890', '#98705c', '#5c4038', '#302020'], hd: ['#c88858', '#8c5430', '#4c2818'], tr: ['#e8ecf0', '#8c949c', '#484c54'], o: '#1c1c28', rune: '#e04848', gem: ['#ffe0e0', '#ff8888', '#e03848', '#981c34', '#480c1c'] },
  mjolnir: { bl: ['#f4faff', '#b8c8dc', '#7488a4', '#465470', '#242c44'], b2: ['#e8fcff', '#8cdcff', '#3c9cf0', '#2058b0', '#102c64'], hd: ['#a86c44', '#68402c', '#341c18'], tr: ORO3, o: '#0c1428', rune: '#a8ecff', gem: ['#ffffff', '#d4f8ff', '#68c8ff', '#2874d0', '#103470'] },
  vorpal: { bl: ['#faffe0', '#c4ec78', '#74b848', '#387c44', '#1c4438'], b2: ['#f8e8ff', '#d49cf0', '#9458c0', '#582c84', '#2c1448'], hd: ['#f0f0f0', '#d83848', '#701c30'], tr: ['#ffe48c', '#d08c30', '#704018'], o: '#142020', rune: '#f8e0ff', gem: ['#ffffe0', '#fff060', '#e8a020', '#a05010', '#502008'] },
  nemea: { bl: ['#fff4b8', '#f8c450', '#d08828', '#8c5020', '#4c2818'], b2: ['#ffd8a0', '#e87838', '#b0402c', '#702428', '#3c1420'], hd: ['#a85c34', '#703420', '#381814'], tr: ['#fffaf0', '#d8c8b0', '#806c5c'], o: '#281010', rune: '#fff0a0', gem: ['#ffffc0', '#ffe040', '#f07818', '#a03410', '#501408'] },
  quijote: { bl: ['#f4ecd8', '#c8b490', '#98805c', '#645040', '#382c28'], b2: ['#f0d8b0', '#c05840', '#8c3434', '#542028', '#2c1018'], hd: ['#c8985c', '#8c6038', '#4c3020'], tr: ['#d8d0c0', '#908474', '#4c443c'], o: '#20161a', rune: '#e8c060', gem: ['#fff8e0', '#e8c878', '#a88040', '#685028', '#342818'] },
  medusa: { bl: ['#d8f8b8', '#88c468', '#4c8c50', '#285844', '#142c2c'], b2: ['#f0e0f8', '#a888c0', '#685088', '#3c2c58', '#1c1430'], hd: ['#a88c60', '#6c5438', '#38281c'], tr: ['#f0d890', '#b08838', '#5c401c'], o: '#101c1c', rune: '#e8ff90', gem: ['#ffffe0', '#f0ff60', '#a8d020', '#587810', '#243808'] },
  robin: { bl: ['#f0e0b0', '#c09858', '#8c6434', '#583c24', '#2c1c18'], b2: ['#d8f898', '#84c850', '#488c3c', '#285830', '#143020'], hd: ['#7cb058', '#3c6c38', '#1c3820'], tr: ORO3, o: '#16200f', rune: '#f8ffd0', gem: ['#ffffe8', '#c8f890', '#68b848', '#307030', '#143418'] },
  reymono: { bl: ['#ffd8c0', '#f06048', '#c02838', '#801830', '#440c20'], b2: ['#fff4b0', '#ffc840', '#d08820', '#885018', '#482810'], hd: ['#e04840', '#a01c30', '#541020'], tr: ORO3, o: '#280812', rune: '#ffe070', gem: ['#ffffe0', '#ffe850', '#ff9020', '#c04010', '#601808'] }
};

/* ---------- Dibujos: mismas anclas que su familia, para que la mano caiga en su lugar ---------- */
const filo3 = (P, c = .7) => (u, d, l, r) => { const e = d < 0 ? -d / l : d / r; return Math.abs(d) < c ? P[0] : e > .68 ? d < 0 ? P[1] : P[4] : d < 0 ? P[2] : P[3]; };
const LEY_FORMA = {
  /* acero claro, canal de oro con runas y guarda de alas */
  excalibur(R, m, s, sh) {
    R.strip(-30, -10, 0, 2.3, 2.3, u => Math.floor((u + 40) / 3) & 1 ? m.tr[1] : m.hd[1]);
    const w = u => u > 33 ? 5.6 * (44 - u) / 11 : u < 2 ? 6.6 - (u + 8) * .1 : 5.6; R.strip(-8, 44, 0, w, w, filo3(m.bl, .1));
    R.strip(-5, 30, 0, 1.9, 1.9, (u, d) => Math.abs(d) < .8 && Math.floor((u + 6) / 3) % 2 ? m.b2[0] : d < 0 ? m.b2[1] : m.b2[2]); R.poly([[30, -1.9], [36, 0], [30, 1.9]], m.b2[1]);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) R.poly([[-9 + i * .5, q * (4 + i * 3.4)], [-4 + i * 3.6, q * (9 + i * 3.8)], [3 + i * 5, q * (12 + i * 4)], [-3 + i * 3, q * (13 + i * 3.4)], [-12 + i, q * (8 + i * 3.6)]], i & 1 ? m.tr[1] : q < 0 ? m.tr[0] : mix(m.tr[0], m.tr[1], .5));
    R.strip(-11.5, -7, 0, 9, 9, (u, d) => u > -8.5 ? m.tr[0] : m.tr[2]); R.disc(-32, 0, 4.2, 4.2, ballTone(m.tr)); R.disc(-32, 0, 2.2, 2.2, ballTone([m.gem[1], m.gem[2], m.gem[3]])); eye(R, -8, 0, 4.6, m, sh);
    return [[26, -6], [14, 6], [20, -7], [38, 4], [2, 8], [-32, 0]];
  },
  /* hoja de bronce jade en forma de junco y una serpiente que se enrosca hasta el filo */
  kusanagi(R, m, s, sh) {
    R.strip(-34, -9, 0, 2.2, 2.2, u => Math.floor((u + 40) / 2.2) & 1 ? m.hd[0] : m.hd[1]);
    const w = u => u < 6 ? 3 + (u + 7) * .12 : u < 26 ? 4.5 + Math.sin((u - 6) / 20 * 3.14) * 1.9 : 4.5 * (44 - u) / 18; R.strip(-7, 44, 0, w, w, filo3(m.bl, .6)); for (let u = -2; u < 30; u += 4) R.disc(u, 0, .8, .8, m.b2[3]);
    R.each((u, v) => { if (u < -33 || u > 20) return; const a = (u + 33) / 53, c = Math.sin(u / 4.6) * (4.2 + a * 3.4), d = Math.abs(v - c), g = 2.3 - a * .5 + (u > 13 ? (u - 13) * .28 : 0), z = Math.cos(u / 4.6); if (d > g || z < -.15 && Math.abs(v) < 3 && u > -7) return; return d > g * .6 ? m.b2[3] : (Math.floor(u * 1.2) & 1) ? m.b2[1] : m.b2[2]; });
    { const v = Math.sin(21 / 4.6) * 7.4; R.disc(21, v, 4.4, 3.4, ballTone([m.b2[1], m.b2[2], m.b2[3]])); R.poly([[24, v - 2], [30, v - 3.4], [25, v]], m.b2[1]); R.poly([[24, v + .4], [29, v + 2.6], [23, v + 2.8]], m.b2[2]); R.disc(21.6, v - .8, 1.1, 1.1, m.gem[1]); }
    R.disc(-8, 0, 2.4, 7, ballTone(m.tr)); R.disc(-35, 0, 3.4, 3.4, ballTone(m.tr)); eye(R, -8, 0, 3.8, m, sh);
    return [[30, -5], [8, 7], [14, -7], [36, 3], [0, -6], [-35, 0]];
  },
  /* dos colmillos curvos con sangre, guarda de murciélago */
  dracula(R, m, s, sh) {
    const base = { ...R.g }, k = R.k, H = R.w, out = [];
    for (const [dx, a, q] of R.mano ? [[0, 0, 0]] : [[-.13, 68, 0], [.13, 22, 1]]) {
      if (!R.mano) R.grp(H / 2 + dx * H, H / 2 - dx * H * .3 + H * .06, a, k); const z = q ? 1 : -1, c = u => z * u * u / 92;
      R.strip(-24, -8, 0, 2, 2, u => Math.floor(u / 2) & 1 ? m.hd[0] : m.hd[2]); const w = u => 5 * Math.pow(Math.max(0, (31 - u) / 37), .72); R.strip(-6, 31, c, w, w, (u, d, l, r) => { const e = d * z / (d * z > 0 ? r : l), P = u > 15 + Math.sin(d * 2) * 2 ? m.bl : m.b2; return Math.abs(e) < .16 ? P[0] : e > .5 ? P[3] : e < -.5 ? P[1] : P[2]; });
      R.disc(15, c(15) + z * 3.6, 1.3, 1.3, m.bl[2]); R.strip(10, 14, c(12) + z * 4, .7, .7, m.bl[2]);
      for (const g of [-1, 1]) R.poly([[-4, g * 2], [4, g * 9], [7, g * 15], [0, g * 13], [-2, g * 16], [-6, g * 11.4], [-9, g * 13], [-9, g * 2]], (u, v) => Math.abs(Math.abs(v) - 8 - u * .3) < .7 ? m.tr[0] : g < 0 ? m.tr[1] : m.tr[2]);
      R.disc(-25, 0, 2.8, 2.8, ballTone([m.gem[1], m.gem[2], m.gem[3]])); eye(R, -6, 0, 3.4, m, sh); out.push(R.at(12, 0), R.at(26, z * 7), R.at(2, -6));
    }
    R.g = base; return out.map(p => ({ px: p }));
  },
  /* hoja de luna y un reloj sin paciencia en el cuello */
  cronos(R, m, s, sh) {
    R.strip(-43, 24, u => Math.sin((u + 42) / 22) * 1.2, 2, 2, u => Math.floor((u + 50) / 7) % 3 ? Math.floor(u) % 4 ? m.hd[1] : m.hd[2] : m.tr[1]);
    const r = 32, cu = -1, cv = -2; R.each((u, v) => { const x = u - cu, y = v - cv, d1 = Math.hypot(x, y), d2 = Math.hypot(x + r * .36, y + r * .1); if (d1 > r || d2 < r * .93 || y > 7 || y < -r) return; const e = (r - d1) / (r * .42), an = Math.atan2(y, x), P = y < -r * .6 ? m.b2 : m.bl; if (Math.floor(an * 14) % 3 === 0 && e > .2 && e < .34) return m.rune; return e < .13 ? P[0] : e < .4 ? P[1] : e < .7 ? P[2] : P[3]; });
    R.disc(23, 1, 11, 11, ballTone(m.tr)); R.disc(23, 1, 8.8, 8.8, (x, y) => Math.hypot(x, y) > .82 ? '#fff8e0' : '#e8dcc8'); for (let i = 0; i < 12; i++) { const a = i * .5236; R.disc(23 + Math.cos(a) * 7.4, 1 + Math.sin(a) * 7.4, i % 3 ? .6 : 1, i % 3 ? .6 : 1, m.bl[4]); }
    eye(R, 23, 1, 4.4, m, sh); for (let i = 0; i < 12; i++) { R.disc(23 + i * .5, 1 - i * .5, .6, .6, m.bl[4]); if (i < 8) R.disc(23 - i * .2, 1 + i * .8, .7, .7, m.bl[4]); }
    for (const q of [-1, 1]) R.poly([[10, q * 2], [14, q * 9], [6, q * 7], [2, q * 2]], m.tr[1]); R.disc(-43, 0, 3.4, 3.4, ballTone([m.gem[1], m.gem[2], m.gem[3]]));
    return [[4, -28], [25, -20], [34, -4], [-4, -30], [6, 5], [-12, -3]];
  },
  /* lámina remachada, parches y un corazón rojo */
  hojalata(R, m, s, sh) {
    R.strip(-40, 32, 0, 2.3, 2.3, u => Math.floor((u + 44) / 12) % 3 === 0 && u < 6 ? Math.floor(u) % 2 ? m.tr[0] : m.tr[1] : Math.floor(u) % 7 === 0 ? m.hd[2] : m.hd[1]);
    R.each((u, v) => { const y = -v, x = u - 18; if (y < 1 || y > 26) return; const h = 6.5 + y * y / 34, ed = 25 - x * x / 30; if (Math.abs(x) > h + 1 || y > ed) return; const e = ed - y; if (e < 1.4) return m.bl[0]; if (e < 4.4) return m.bl[1]; if (Math.abs(x + 2 - y * .25) < .6) return m.bl[4]; return x > 3 ? m.bl[1] : x > -6 ? m.bl[2] : m.bl[3]; });
    for (const [u, v] of [[11, -8], [25, -8], [8, -15], [28, -15]]) R.disc(u, v, 1.2, 1.2, (x, y) => x - y > 0 ? '#ffffff' : m.bl[4]);
    /* embudo del sombrero, del otro lado */
    R.poly([[11, 3], [25, 3], [21, 12], [19.4, 20], [16.6, 20], [15, 12]], (u, v) => u > 19 ? m.bl[1] : u > 16 ? m.bl[2] : m.bl[3]); R.strip(8, 28, 4, 1.4, 1.4, u => u > 18 ? m.tr[0] : m.tr[1]);
    R.strip(11, 25, 0, 4, 4, roundTone(m.tr)); const co = (u, v, r, c) => { R.disc(u + r * .42, v - r * .48, r * .6, r * .6, c); R.disc(u + r * .42, v + r * .48, r * .6, r * .6, c); R.poly([[u + r * .5, v - r * 1.04], [u - r, v], [u + r * .5, v + r * 1.04]], c); }; co(18, 0, 8.4, m.tr[2]); co(18, 0, 7, m.gem[2]); co(19, -1, 4.6, m.gem[1]); eye(R, 18, 0, 3.6, m, sh);
    R.poly([[32, -3], [39, 0], [32, 3]], m.tr[0]); R.disc(-40, 0, 3.2, 3.2, ballTone(m.tr));
    return [[18, -24], [8, -18], [29, -18], [20, 16], [34, 0], [-12, 3]];
  },
  /* cabeza maciza con nudos nórdicos, mango corto y correa; los rayos le salen solos */
  mjolnir(R, m, s, sh) {
    R.strip(-31, 10, 0, 2.9, 2.9, u => { const z = Math.floor((u + 40) / 2.6); return z & 1 ? m.hd[0] : z % 4 ? m.hd[1] : m.hd[2]; }); R.ring(-38, 3, 3.6, 5.2, (x, y) => y < 0 ? m.hd[0] : m.hd[2]); R.disc(-32, 0, 4, 4, ballTone(m.tr));
    R.poly([[8, -15], [12, -19.4], [29, -19.4], [34, -15], [34, 15], [29, 19.4], [12, 19.4], [8, 15]], (u, v) => { const P = m.bl, a = Math.abs(v), x = (u - 8) / 26; if (a > 14.6) return u > 30 || a > 18.2 ? P[0] : x > .5 ? P[1] : x > .22 ? P[2] : P[4]; if (a > 12.6) return x > .6 ? m.tr[0] : x > .25 ? m.tr[1] : m.tr[2]; return x > .88 ? P[0] : x > .74 ? P[1] : x > .22 ? P[2] : x > .1 ? P[3] : P[4]; });
    /* nudo grabado: dos cintas que se cruzan */
    R.each((u, v) => { if (Math.abs(v) > 11.4) return; const a = 21 + Math.sin(v * .55) * 5.8, b = 21 - Math.sin(v * .55) * 5.8, da = Math.abs(u - a), db = Math.abs(u - b); if (Math.min(da, db) > 1.5) return; return Math.min(da, db) < .7 ? m.rune : m.bl[4]; });
    R.strip(6, 10, 0, 5, 5, (u, d) => d < 0 ? m.tr[0] : m.tr[1]); eye(R, 21, 0, 5.6, m, sh);
    for (const [u, v, q] of [[32, -12, -1], [33, 10, 1], [13, -18, -1], [24, 18, 1]]) { let x = u, y = v; for (let i = 0; i < 5; i++) { const X = x + (i & 1 ? 3.4 : -.6) * (u > 30 ? 1 : .5), Y = y + q * (i & 1 ? .6 : 2.6); for (let t = 0; t <= 1; t += .25) R.disc(lerp(x, X, t), lerp(y, Y, t), .75, .75, i < 3 ? '#ffffff' : m.b2[1]); x = X; y = Y; } }
    return [[34, -10], [11, 19], [32, 14], [11, -18], [36, 2], [-12, 4]];
  },
  /* hoja retorcida con hiedra, rombos de baraja y mango de caramelo */
  vorpal(R, m, s, sh) {
    R.strip(-40, -12, 0, 2.5, 2.5, (u, d) => Math.floor((u + d * .9 + 60) / 3.4) & 1 ? m.hd[0] : m.hd[1]); const c = u => Math.sin((u + 9) / 8.6) * 2.4 * clamp((u + 9) / 14, 0, 1);
    const w = u => u > 30 ? 8.6 * Math.pow((46 - u) / 16, .8) : 8 + (Math.floor(u / 5) & 1 ? 1.6 : 0); R.strip(-9, 46, c, w, w, filo3(m.bl, .2)); for (let u = -2; u < 32; u += 8) { const v = c(u); R.poly([[u - 3.2, v], [u, v - 2.6], [u + 3.2, v], [u, v + 2.6]], (Math.round(u / 8) & 1) ? m.b2[1] : m.hd[1]); }
    for (const q of [-1, 1]) { R.ring(-8, q * 13, 3.2, 5.8, (x, y) => q * y < 0 ? m.tr[0] : m.tr[1], (x, y) => x > -3 || q * y < 0); R.disc(-7, q * 19.6, 2.6, 2.6, ballTone([m.b2[1], m.b2[2], m.b2[3]])); R.poly([[4, q * 9], [13, q * 17], [11, q * 9]], q < 0 ? m.bl[1] : m.bl[3]); R.poly([[20, q * 9], [28, q * 15], [26, q * 8]], q < 0 ? m.b2[1] : m.b2[3]); }
    R.strip(-13, -8, 0, 9, 9, (u, d) => u > -10 ? m.tr[0] : m.tr[2]); R.disc(-41, 0, 4, 4, ballTone([m.b2[0], m.b2[2], m.b2[3]])); eye(R, -10, 0, 5.4, m, sh);
    return [[24, -11], [12, 12], [4, -10], [34, 8], [41, 0], [-2, 12]];
  },
  /* cada puño es una cabeza de león: melena, hocico y garras */
  nemea(R, m, s, sh) {
    const H = R.w, k = R.k, out = [], sc = 1.02; for (const q of R.mano ? [0] : [0, 1]) {
      if (!R.mano) R.grp(H * (q ? .69 : .31), H * (q ? .43 : .6), q ? 58 : 72, k * sc); R.strip(-23, -5, 0, u => 6.4 + (-u - 4) * .26, u => 6.4 + (-u - 4) * .26, (u, d, l) => Math.abs(u + 21) < 1 || Math.abs(u + 14) < 1 ? m.tr[1] : d < -l * .3 ? m.hd[0] : d < l * .4 ? m.hd[1] : m.hd[2]);
      for (let i = 0; i < 13; i++) { const a = 1.0 + i * .357; R.poly([[2 + Math.cos(a - .24) * 9, Math.sin(a - .24) * 9], [2 + Math.cos(a) * (16 + (i & 1) * 3), Math.sin(a) * (16 + (i & 1) * 3)], [2 + Math.cos(a + .24) * 9, Math.sin(a + .24) * 9]], i & 1 ? m.b2[1] : m.b2[2]); }
      R.disc(3, 0, 11, 11, (x, y) => { const z = x * .6 - y * .8; return z > .6 ? m.bl[0] : z > .2 ? m.bl[1] : z > -.4 ? m.bl[2] : m.bl[3]; }); for (const g of [-1, 1]) { R.disc(-5, g * 9, 3, 3, ballTone([m.bl[1], m.bl[2], m.bl[3]])); R.disc(7, g * 5, 1.5, 1.1, '#2c1010'); R.disc(7.3, g * 5, .8, .6, m.gem[1]); }
      R.disc(13, 0, 5.4, 6.4, (x, y) => x > .1 && Math.abs(y) < .2 ? '#2c1010' : x * .6 - y * .8 > 0 ? m.bl[0] : m.bl[1]); R.disc(16.4, 0, 1.6, 2.4, '#40141c'); for (const v of [-8.4, -3, 3, 8.4]) R.poly([[14, v - 1.8], [25 - Math.abs(v) * .3, v * 1.06], [14, v + 1.8]], (u, d) => d < v ? m.tr[0] : m.tr[1]);
      eye(R, 0, 0, 3.8, m, sh); out.push(R.at(10, -10), R.at(-16, 9), R.at(16, 8));
    }
    R.k = k; return out.map(p => ({ px: p }));
  },
  /* lanza de justa parchada, con aspas de molino y un pañuelo */
  quijote(R, m, s, sh) {
    R.strip(-44, 8, 0, 2, 2, u => Math.floor(u) % 6 ? m.hd[1] : m.hd[2]); const w = u => 5.8 * Math.pow((44 - u) / 38, .8) + .5; R.strip(6, 44, 0, w, w, (u, d, l, r) => { const z = Math.floor((u + d * .9) / 5.4) & 1, e = d < 0 ? -d / l : d / r, P = z ? m.b2 : m.bl; return d < 0 ? e > .6 ? P[1] : P[1] : e > .55 ? P[3] : P[2]; });
    for (const u of [-28, -6, 20]) { R.strip(u, u + 4, 0, u > 0 ? 5 : 2.8, u > 0 ? 5 : 2.8, a => Math.floor(a) & 1 ? '#e8e0c8' : '#a89878'); }
    for (let i = 0; i < 4; i++) { const a = .5 + i * 1.5708, c = Math.cos(a), n = Math.sin(a), p = (x, y) => [5 + x * c - y * n, x * n + y * c]; R.poly([p(4, -1), p(18, -1), p(18, 4.6), p(6, 4.6)], (u, v) => { const x = (u - 5) * c + v * n, y = -(u - 5) * n + v * c; return y < 0 || Math.floor(x) % 4 === 0 || Math.abs(y - 2.4) < .5 ? m.hd[1] : i & 1 ? '#f4ead0' : '#d8c8a4'; }); }
    R.disc(5, 0, 7.6, 7.6, ballTone(m.tr)); R.disc(5, 0, 5.6, 5.6, ballTone([m.tr[1], m.tr[2], m.tr[2]])); eye(R, 5, 0, 3.9, m, sh); R.poly([[-8, 1], [-15, 9], [-24, 7], [-19, 13], [-9, 12], [-4, 3]], (u, v) => v > 9 ? m.b2[2] : m.b2[1]); R.disc(-44, 0, 2.8, 2.8, ballTone(m.tr));
    return [[34, -4], [26, 5], [41, 1], [8, 14], [16, -12], [-16, 9]];
  },
  /* escudo redondo: la cara de la gorgona y sus serpientes */
  medusa(R, m, s, sh) {
    const H = R.w; if (!R.mano) R.grp(H / 2, H / 2, 90, R.k); for (let i = 0; i < 13; i++) { const a = -.35 + i * .565, z = i & 1 ? 1 : -1; for (let n = 0; n < 22; n++) { const r = 20 + n * .74, b = a + Math.sin(n * .42) * .15 * z, g = 2.8 - n * .05; R.disc(Math.cos(b) * r, Math.sin(b) * r, g, g, n % 4 === 0 ? m.bl[3] : n & 1 ? m.bl[1] : m.bl[2]); } const r = 36.6, b = a + Math.sin(21 * .42) * .15 * z; R.disc(Math.cos(b) * r, Math.sin(b) * r, 3, 3, ballTone([m.bl[1], m.bl[2], m.bl[3]])); R.disc(Math.cos(b) * (r + .8), Math.sin(b) * (r + .8), .9, .9, '#ffe060'); }
    R.disc(0, 0, 24, 24, (x, y) => x * .6 - y * .8 > 0 ? m.tr[0] : m.tr[1]); R.disc(0, 0, 21, 21, m.tr[2]); for (let i = 0; i < 16; i++) R.disc(22.4 * Math.cos(i * .393), 22.4 * Math.sin(i * .393), 1, 1, i & 1 ? m.b2[1] : m.tr[0]);
    R.disc(0, 0, 19.6, 19.6, (x, y) => { const z = x * .5 - y * .6; return z > .45 ? m.bl[1] : z > -.25 ? m.bl[2] : m.bl[3]; });
    R.poly([[14, -9], [15, 0], [14, 9], [2, 12.6], [-9, 9], [-15, 0], [-9, -9], [2, -12.6]], (u, v) => v < -3 ? '#d8e8c0' : v < 6 ? '#b0cc9c' : '#7ca078'); for (const q of [-1, 1]) { R.poly([[8, q * 3], [10, q * 9], [6.4, q * 10.6], [5.4, q * 3]], m.bl[4]); R.disc(4, q * 6, 2.7, 3.6, '#14140c'); R.disc(4, q * 6, 1.8, 2.8, sh ? m.bl[3] : m.gem[1]); if (!sh) R.disc(4, q * 6, 1.8, .7, '#14140c'); R.poly([[-4, q * 3], [-9.6, q * 4.2], [-4, q * 5]], '#ffffff'); }
    R.strip(-5.6, -3.6, 0, 6.4, 6.4, '#401824'); R.strip(-1, 5, 0, 1.1, 1.1, '#8cac84'); eye(R, 13.4, 0, 3.6, m, sh);
    return [[16, -16], [-16, 15], [18, 15], [-17, -14], [27, 0], [-26, 2]];
  },
  /* arco largo con hojas vivas y una pluma; la flecha ya viene puesta */
  robin(R, m, s, sh) {
    const r = 33, lim = 30, P = m.bl; R.each((u, v) => { const x = Math.abs(v), cu = Math.sqrt(Math.max(0, r * r - v * v * .92)) - r * .55 + (x > 23 ? (x - 23) * .55 : 0), d = u - cu, w = 3.4 - x / 16; if (x > lim || Math.abs(d) > w) return; if (Math.abs(x - 11) < 1.6 || Math.abs(x - 21) < 1.2) return d > 0 ? m.tr[0] : m.tr[1]; return d > w * .35 ? P[0] : d > -w * .3 ? P[2] : P[4]; });
    const e = Math.sqrt(r * r - lim * lim * .92) - r * .55 + 3.6; R.each((u, v) => { const x = Math.abs(v); if (x > lim) return; const c = e - (lim - x) * .46; return Math.abs(u - c) < .62 / R.k ? '#fffbe8' : null; });
    for (const q of [-1, 1]) { R.disc(e, q * lim, 2.8, 2.8, ballTone(m.tr)); for (const [a, b, z] of [[15, 7, 1], [13, 15, -1], [8, 24, 1]]) { const x = a + (z > 0 ? 4 : -5), y = q * b; R.poly([[a, y], [x, y - 3.4], [x + z * 5, y + q * 1.6], [x, y + 3]], (u, v) => Math.abs(v - y) < .6 ? m.b2[0] : v < y ? m.b2[1] : m.b2[2]); } }
    const bk = e - lim * .46; R.strip(bk, 36, 0, 1.2, 1.2, u => Math.floor(u) & 3 ? '#e0c088' : '#8c6434'); R.poly([[34, -5], [46, 0], [34, 5], [37, 0]], (u, v) => v < 0 ? m.tr[0] : m.tr[1]); for (const q of [-1, 1]) R.poly([[bk + 7, q], [bk + 1, q * 5], [bk - 6, q * 5], [bk - 1, q]], q < 0 ? '#e84848' : '#a02838');
    R.strip(13, 18, 0, 5, 5, roundTone(m.hd)); eye(R, 15.4, 0, 4.4, m, sh);
    return [[14, -17], [14, 17], [4, -26], [4, 26], [40, 0], [18, 8]];
  },
  /* vara de laca roja con puntas de oro y una nube que lo acompaña */
  reymono(R, m, s, sh) {
    R.strip(-43, 40, 0, 2.9, 2.9, (u, d) => { const z = Math.sin(u * .38 + d * .5); return z > .86 ? m.b2[1] : d < -1 ? m.bl[1] : d < 1 ? m.bl[2] : m.bl[3]; }); for (const [a, b] of [[-45, -34], [27, 40]]) { R.strip(a, b, 0, 4, 4, (u, d) => Math.abs(u - a - 2) < .8 || Math.abs(u - b + 2) < .8 ? m.tr[2] : d < -1.4 ? m.tr[0] : d < 1.2 ? m.b2[1] : m.tr[1]); for (const u of [a, b]) R.strip(u - 1.2, u + 1.2, 0, 5.4, 5.4, (x, d) => d < 0 ? m.tr[0] : m.tr[1]); }
    const nube = (u, v, r) => R.ring(u, v, r - 2.1, r, (x, y, e) => e > .55 ? '#ffffff' : '#f8c8a8', (x, y) => !(x < 0 && y * (v > 0 ? 1 : -1) < 0)); R.disc(12, 7, 4.6, 4.6, '#fff0e0'); R.disc(5, 9, 5.4, 5.4, '#ffe4d0'); R.disc(-2, 7.4, 4, 4, '#f8d0b8'); nube(5, 9, 4.2); nube(12, 7, 3.2); R.disc(18, -6.6, 3.6, 3.6, '#fff0e0'); R.disc(24, -7.4, 4.4, 4.4, '#ffe4d0'); nube(24, -7.4, 3.4);
    R.ring(33, 0, 6.6, 8.8, (x, y) => x - y > 0 ? m.tr[0] : m.tr[1]); R.disc(33, 0, 6.8, 6.8, m.bl[3]); eye(R, 33, 0, 4.8, m, sh); for (const q of [-1, 1]) R.poly([[36, q * 7], [43, q * 11], [40, q * 5]], m.b2[1]);
    return [[28, -9], [14, 12], [40, 7], [20, -11], [-4, 11], [-20, -4]];
  }
};
const dibujaArma = w => w.ley ? LEY_FORMA[w.ley] : SHAPE[w.f];

/* Cuatro almas: la mitad de la punta toma el tercer y el cuarto elemento. a = ángulo del arma */
function cuatroAlmas(R, m, a) {
  if (!m.b3) return; const { w, h, d } = R, M = new Map(), pon = (A, B, l) => A && A.forEach((c, i) => { const p = rgb(c); M.set(p[0] << 16 | p[1] << 8 | p[2], [rgb(B[i]), l]); }); pon(m.bl, m.b3, 0); pon(m.b2, m.b4, 1);
  const P = []; let s = 0; const c = Math.cos(a), n = Math.sin(a); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; const q = M.get(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (!q) continue; const u = x * c - y * n + ((x + y & 2) ? 1.5 : 0); s += u; P.push([i, q[0], u]); }
  s /= P.length || 1; for (const [i, q, u] of P) if (u > s) { d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
}

/* ---------- Su magia: se abre un libro y de las hojas sale la leyenda ---------- */
MAGIA.mito = ({ n, g, alto, R, L, q, blanco, pon }, t) => {
  const K = brota(t, .2, .72), A = n * (g ? .62 : .46) * K, papel = u32('#fff4d8'), tinta = u32('#7c5838');
  for (let x = -A; x <= A; x++) { const e = Math.abs(x) / (A || 1), y0 = Math.sin(e * 2.6) * n * .1 + 2, gr = n * .09 * (1 - e * .4); for (let y = -3; y < gr; y++) pon(x, y0 + y, y < -1 ? L : e > .97 || e < .02 ? R[3] : y > gr - 2 ? papel : Math.round(x / 3 + y) % 5 === 0 ? tinta : R[0]); }
  /* letras que suben en espiral */
  const N = g ? 34 : 22; for (let i = 0; i < N; i++) { const v = (i / N + t * .9) % 1, a = i * 2.4 + t * 5, z = n * (.14 + v * .42) * (1 - v * .35), x = Math.cos(a) * z, y = n * .12 + v * n * (g ? 1.5 : 1.15) * K, k = Math.sin(a) > 0 ? 1 : 0, c = v > .7 ? R[2] : k ? blanco : R[1], f = i % 4; if (t > .8 && rn(i, q) < (t - .8) * 5) continue; for (let b = -4; b <= 4; b++) { pon(x, y + b, c); pon(x + 1, y + b, R[2]); } for (let b = 0; b < 5; b++) { if (f === 0) { pon(x + b, y + 4 - b, c); pon(x + b, y + b - 1, c); } else if (f === 1) { pon(x + b, y + 4, c); pon(x + b, y, c); } else if (f === 2) pon(x - b, y + b - 1, c); else { pon(x + b, y + 3 - b, c); pon(x - b, y + 3 - b, c); } } }
  /* y al final una espada de luz, del tamaño del cuento */
  const E = clamp((t - .22) / .3, 0, 1), V = clamp((t - .7) / .3, 0, 1), H = n * (g ? 1.35 : 1) * (1 - (1 - E) ** 3), y0 = n * .2; if (E > 0) for (let y = 0; y < H; y++) { const f = y / H, W = f < .1 ? n * .03 : f < .17 ? n * .15 : (f > .84 ? (1 - f) / .16 : 1) * n * .07; for (let x = -W - 1; x <= W + 1; x++) { if (V && rn(x + 60 | 0, y >> 1) < V * 1.3) continue; const e = x / W; pon(x, y0 + y, Math.abs(x) > W ? R[3] : f < .17 ? e < 0 ? R[1] : R[2] : Math.abs(e) < .28 ? blanco : e < 0 ? R[0] : R[1]); } }
  const r = n * (.2 + t * .5); if (t > .2 && t < .9) for (let i = 0; i < 16; i++) { const a = i * .3927; for (let k = 0; k < n * .22; k++) { const z = r + k; pon(Math.cos(a) * z, y0 + n * .5 + Math.sin(a) * z, k < 8 ? blanco : (k & 1) ? R[1] : R[2]); } }
};
DEL_CIELO.push('mito');
SFX.mito = (A, t) => { for (let i = 0; i < 7; i++) A.tone([392, 494, 587, 784, 988, 1175, 1568][i], t + i * .05, .22, { w: 1, v: .1 }); A.tone(98, t, .6, { tri: 1, v: .34, slide: 49 }); A.hiss(t + .25, .4, { v: .14, f: 4200 }); };

/* ---------- Dónde duermen: cada una tiene su pedestal y un eco que la cuida ---------- */
const ECO = (s, h, c) => ({ ...L(PIELES, s, h, c, c), err: 'mito' });
const LEY_SITIO = {
  excalibur: ['pradera', 3, 11, 10, 'Una espada clavada hasta la mitad en una piedra. Alrededor, la hierba está aplastada por muchas rodillas.', 'Eco de la Dama del Lago', 1, ['No la jales. Todos la jalan.', 'Un muchacho la pidió para servir la mesa de otros. Por eso se la di. ¿Tú para qué la quieres? No me digas. Enséñame.'], 'Pídela cuando la necesites. Y devuélvela cuando ya no.'],
  robin: ['bosque', 31, 4, 18, 'Un arco colgado de una rama. En el tronco hay una flecha partida a lo largo por otra flecha.', 'Eco de Sherwood', 5, ['Alto ahí. Este bosque cobra peaje a los ricos y se lo regala a los demás.', 'Tú no pareces rico. Pero traes buenas armas. Vamos a ver si te las mereces.'], 'Quédatelo. Pero si te sobra oro, ya sabes qué hacer.'],
  kusanagi: ['costa', 20, 20, 25, 'La marea dejó una serpiente de piedra con ocho cuellos y ninguna cabeza. De la cola asoma un filo verde.', 'Eco de la Serpiente', 3, ['Ocho cabezas tuve. Ocho barriles me tomé. Nunca aceptes vino de un héroe.', 'La espada me dolía desde siempre. Sácamela, si puedes.'], 'Ahh. Qué descanso.'],
  nemea: ['volcan', 7, 26, 34, 'Dos puños de oro con cara de león. Están tibios. Uno ronca.', 'Eco del León', 0, ['Me echaron doce flechas y se doblaron. Me dieron con un garrote y se partió.', 'El último me abrazó. Hasta que dejé de respirar. Hazlo mejor que él o vete.'], 'Buen abrazo.'],
  quijote: ['canon', 43, 9, 42, 'Una lanza apoyada en una peña, parchada con soga y con listones. Apunta hacia unas aspas que nadie más ve.', 'Eco del Hidalgo', 4, ['¡Deteneos, gigante de mil brazos! ¿Cómo que no eres un gigante?', 'Da igual. En un lugar de Zaah, de cuyo nombre no me acuerdo, vamos a pelear por el honor de mi señora.'], 'Dicen que estoy loco. Loco el que ve un molino y nada más ve un molino.'],
  cronos: ['ruinas', 34, 19, 50, 'Una hoz clavada en el hielo. El reloj de su cuello marca una hora que todavía no llega.', 'Eco del Titán', 5, ['Me comí a mis hijos para que no crecieran. Crecieron igual.', 'Nadie le gana al tiempo. Pero pasa, pasa. Tengo todo el que quieras.'], 'Te lo presto un rato. Siempre es un rato.'],
  dracula: ['cumbre', 33, 13, 56, 'Dos colmillos sobre un pañuelo de seda. La tela tiene dos manchitas rojas, todavía húmedas.', 'Eco del Conde', 1, ['Sea usted bienvenido. Entre por su propia voluntad y deje algo de la felicidad que trae.', 'Escuche a las armas de la noche. ¡Qué música hacen!'], 'Cierre la cortina al salir, por favor.'],
  medusa: ['bastion', 3, 26, 64, 'Un escudo de cara a la pared. A su alrededor hay tres estatuas muy bien hechas. Las tres corren.', 'Eco de la Gorgona', 1, ['Date la vuelta. Nadie me habla de frente desde hace siglos.', 'Si me ves y no te vuelves piedra, hablamos.'], 'Me miraste. Gracias.'],
  reymono: ['capilla', 24, 36, 70, 'Una aguja de coser flota sobre el pedestal. De pronto es una columna. Luego es aguja otra vez.', 'Eco del Gran Sabio', 2, ['¡Ja! Puse el cielo de cabeza por un durazno. Imagínate por mi bastón.', 'Pesa trece mil quinientas libras. ¿Lo cargas o te aplasto?'], '¡Otra, otra! Bueno, no. Ya me aburrí. Es tuyo.'],
  hojalata: ['umbria', 33, 24, 76, 'Un hacha de lámina recargada en una tumba chiquita. Alguien la aceitó ayer.', 'Eco del Leñador', 4, ['Perdón si rechino. Cuando lloro me oxido.', 'Me dijeron que sin corazón no se puede querer a nadie. Y mira: me duele. Entonces sí traía.'], 'Cuídala. Yo la quise mucho.'],
  vorpal: ['ciudad', 36, 6, 84, 'Una espada verde metida en el cañón de una chimenea, al revés. Debajo dice: «Sácame», y más abajo: «o no».', 'Eco del Galimatazo', 2, ['¡Brillaba la cena! ¿Era la cena? Ojos de llama, sí, ya sé, ya sé.', 'Me cortaron la cabeza con eso. Me quedó un dolor de cuello que no te imaginas.'], '¡Fráguase el día! Qué alegría. Llévatela antes de que me arrepienta.']
};
/* cuánto pega cada eco: un arma legendaria a solas le pega muy fuerte a quien llega con armas comunes */
const LEY_F = { dracula: .68, robin: .64, medusa: .55, reymono: .54, vorpal: .5, hojalata: .44 };
for (const k in LEY_SITIO) { const [, , , lv, , n, st, a, b] = LEY_SITIO[k], Y = LEY[k]; TR['ley_' + k] = { boss: 1, ley: k, n, look: ECO(st, 4, 4), n_: 1, k: .9, ai: 2, heals: 1, musica: 'leyenda', f: LEY_F[k] || .6, get party() { return [[Y.f, 'mito', nivelLey(k), { ley: k, iv: 24 }]]; }, gold: 400 + lv * 60, a, b, c: 'El pedestal está vacío. Huele a papel viejo.', async luego(W) { await daLeyenda(W, k, nivelLey(k)); } }; }
/* se miden contra quien las busca: nunca muy por debajo de tu mejor arma */
const nivelLey = k => Math.min(maxLv(), Math.max(nivelDe(LEY_SITIO[k][3]), mejorNivel() - 3));
async function daLeyenda(W, k, lv, cuento) {
  const Y = LEY[k], w = mkWeapon(Y.f, 'mito', lv, { ley: k, iv: 24 }); music('evolucion'); W.show = { w, t: Clock.t }; seeDex(w, 2); sfx('evo'); sfx('mito'); await say([...(cuento || []), `¡${Y.n} te eligió!`, `Arma legendaria de ${TYPES.mito.n} y ${TYPES[Y.t2].n}, nivel ${w.lv}. ${Y.de}.`, 'Las leyendas no se fusionan ni cambian de rama, pero pegan como pocas y se pueden llevar junto a otra arma.']); W.show = null; const to = giveWeapon(w); W.ents = W.ents.filter(e => e.ley !== k); saveGame(true); if (to === 'box') await say('Tu cinturón está lleno. Te espera en el Cofre de Armas.'); worldMusic();
}
USOS.leyenda = async (W, e) => {
  if (e.ley === 'mjolnir') { await say('Hay un hoyo en la piedra, del tamaño de un martillo. Adentro truena bajito. La armadura levanta la cabeza.'); if (await choose('Mjölnir todavía no tiene dueño. ¿Lo llamas?', ['Llamarlo', 'Todavía no']) !== 0) return; return segundaForma(W, e); }
  const S = LEY_SITIO[e.ley]; await say(S[4]); const lv = nivelLey(e.ley), mio = Math.max(...G.arsenal.map(w => w.lv)); if (await choose(`${LEY[e.ley].n} pelea a Nv ${lv}${mio < lv - 3 ? `, y tu arma más fuerte es de Nv ${mio}` : ''}. ¿La tocas?`, ['Tocarla', 'Todavía no']) !== 0) return; e.t = 'ley_' + e.ley; delete G.flags['t_' + e.t]; return W.duel(e);
};
DIBUJO.ent.leyenda = (e, T) => Tiles.get(`ley${e.ley}${OPTS.calm ? 0 : Math.floor(T / 150) % 10}`, 32, 44, c => {
  const q = OPTS.calm ? 0 : Math.floor(T / 150) % 10, k = Math.round(Math.sin(q / 10 * 6.283) * 2), R = TYPES.mito.r; c.save(); c.globalAlpha = .34; c.fillStyle = R[1]; for (let i = 0; i < 9; i++) c.fillRect(16 - 3 - i * .9, i * 4, 6 + i * 1.8, 4); c.restore();
  for (const [x, y, w, h, t] of [[6, 36, 20, 6, 3], [8, 34, 16, 3, 2], [8, 34, 16, 1, 1], [4, 41, 24, 3, 4]]) { c.fillStyle = mix(R[t], '#5c5468', .55); c.fillRect(x, y, w, h); } c.fillStyle = R[2]; c.fillRect(15, 37, 2, 3);
  const s = weaponSprite({ f: LEY[e.ley].f, t: ['mito', LEY[e.ley].t2], st: 2, ley: e.ley }, 32); c.drawImage(silhouette(s, R[1]), 0, 3 + k, 32, 32); c.drawImage(s, 0, 2 + k, 32, 32); c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const p = (q + i * 3.3) % 10; c.fillRect(6 + i * 9 + Math.round(Math.sin(p) * 2), 34 - p * 3.2, 1, 2); }
});
LUCES.leyenda = [52, '#ffe8a8'];
SONGS.leyenda = { bpm: 138, ch: 'Dm Dm A# C Dm Gm A A F C Gm Dm A# C A A', bass: 'pulso', arp: 'campana', drums: 'tribal', duty: 1, mel: 'd5.6 e5.2 f5.4 a5.4 d6.8 c6.4 a5.4 a#5.6 a5.2 g5.8 a5.12 r.4 d5.6 f5.2 a5.4 d6.4 g5.8 a#5.8 c#6.12 a5.4 e5.8 a5.8 a5.6 g5.2 f5.4 a5.4 c6.8 g5.8 a#5.6 a5.2 g5.4 d5.4 f5.8 a5.8 d6.8 f6.8 e6.4 c6.4 g5.8 c#6.8 e6.8 a5.12 r.4' };

/* ---------- Página del Códice: lo que se cuenta de cada una ---------- */
const LEY_PISTA = { ...Object.fromEntries(Object.entries(LEY_SITIO).map(([k, s]) => [k, s[0]])), mjolnir: 'primera' };
const pistaLey = k => k === 'mjolnir' ? 'Dicen que el Primer Herrero guarda una última arma, y que truena.' : `Se cuenta que duerme en: ${MAPS[LEY_PISTA[k]].name}.`;
function paginaLeyes(S, cx, W, H) {
  const col = W > 300 ? 6 : 4, fil = Math.ceil(LEY_IDS.length / col), pan = 62, cw = Math.floor((W - 22) / col), ch = Math.min(56, Math.floor((H - 50 - pan) / fil)), sz = Math.min(48, ch - 4, cw - 4), i0 = S.ly || 0; win(5, 38, W - 10, ch * fil + 11);
  LEY_IDS.forEach((k, i) => { const X = 11 + (i % col) * cw, Y = 44 + Math.floor(i / col) * ch, v = G.leyes?.[k] || 0, on = i === i0; if (on) brasa(X, Y, cw - 2, ch - 2); nicho(X, Y, cw - 2, ch - 2, on ? '#a8602c' : v > 1 ? '#6c4a24' : '#2a2630', on ? '#2c1812' : '#120f14'); let im = weaponSprite({ f: LEY[k].f, t: ['mito', LEY[k].t2], st: 2, ley: k }, 48); if (v < 2) im = silhouette(im, v ? '#6c6478' : '#343040'); cx.drawImage(im, Math.round(X + (cw - 2 - sz) / 2), Math.round(Y + (ch - 2 - sz) / 2), sz, sz); zone(X, Y, cw, ch, () => { S.ly = i; sfx('move'); }, () => S.ly = i); });
  const k = LEY_IDS[i0], v = G.leyes?.[k] || 0, y = 52 + ch * fil; win(5, y, W - 10, H - y - 3); text(fit(v > 1 ? LEY[k].n : v ? `${LEY[k].n} (vista)` : '¿¿¿???', W - 110), 13, y + 5, GOLD, SH_L); textR(`${leyesMias()}/12 leyendas`, W - 13, y + 5, '#a08860', SH_D); const n = Math.floor((H - y - 24) / 12); wrap(v > 1 ? `${LEY[k].de}. ${LEY[k].cuento}` : pistaLey(k), W - 28).slice(0, Math.max(1, n)).forEach((l, i) => text(l, 13, y + 18 + i * 12, '#8c8478', SH_D));
}
