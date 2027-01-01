/* ============================================================
   MÓDULO 28 · ZONAS DE LA CRÓNICA, PARTE 3: Cumbre y Torre de Tormentas,
   Bastión y Capilla del Alba, y los rincones que abren el Rayo y la Luz
   Mecanismos nuevos:
   inter/arco  interruptores que cambian la corriente: unos arcos se apagan y otros se prenden
   foco/espejo/prisma  haces de luz que se guían girando espejos hasta un prisma
   bobina  máquina muerta que despierta el orbe de Rayo   velo  sombra que deshace el orbe de Luz
   ============================================================ */
/* ---------- Dibujos propios ---------- */
const COBRE = ['#f4c898', '#c88c5c', '#945c44', '#5c3a34', '#2c1c20'], CROMO = ['#eef2ff', '#a8b2cc', '#6c7694', '#424a66', '#1e2234'], CORRIENTE = [['#fffff0', '#ffe868', '#d89c30'], ['#f4fcff', '#78c0ff', '#3c68d8']];
const chispazo = (P, x0, y0, x1, y1, n, C, s) => { let x = x0, y = y0; for (let i = 1; i <= n; i++) { const k = i / n, X = i === n ? x1 : x0 + (x1 - x0) * k + (rn(i * 7 + s * 13, s) - .5) * 11, Y = i === n ? y1 : y0 + (y1 - y0) * k + (rn(s * 5 + i, i * 3) - .5) * 9; P.line(x, y, X, Y, C[2], 3); P.line(x, y, X, Y, C[1], 2); P.line(x, y, X, Y, C[0], 1); x = X; y = Y; } };
DIBUJO.alto.torreon = 168;
Object.assign(DIBUJO, {
  /* la Torre de Tormentas: piedra, cobre y una campana que nadie alcanza a ver bien */
  torreon: (b, on) => Tiles.fino('torreon' + on, 84, 168, P => {
    const K = ['#b0acd0', '#847fac', '#5c577e', '#3c385a', '#1c1a30'], cx = 84; P.area(4, 20, 160, 316, (x, y) => {
      const t = (y - 20) / 316, w = y < 92 ? 0 : 42 + Math.max(0, t - .24) * 30 + (y > 318 ? 8 : 0), d = (x + .5 - cx) / (w || 1); if (Math.abs(d) > 1) return 0; if (Math.abs(d) > 1 - 1.6 / w) return K[4]; const a = y % 58; if (a < 7) return a === 0 || a === 6 ? COBRE[4] : a < 3 ? COBRE[d < -.3 ? 0 : 1] : COBRE[d > .4 ? 3 : 2];
      const c = laja(x, y, 15, 11, K, 4), i = K.indexOf(c); return K[clamp(i + (d > .35 ? 1 : 0) + (d > .75 ? 1 : 0) - (d < -.65 ? 1 : 0), 0, 4)];
    });
    P.area(34, 84, 100, 12, (x, y) => y === 84 || y === 95 || x === 34 || x === 133 ? K[4] : y < 88 ? K[0] : x > 104 ? K[3] : K[2]); for (const x of [40, 66, 96, 120]) { P.rect(x - 1, 42, 9, 43, K[4]); P.rect(x, 42, 3, 42, K[0]); P.rect(x + 3, 42, 4, 42, K[2]); }
    P.area(54, 46, 60, 36, (x, y) => { const t = (y - 46) / 36, w = 9 + t * t * 15, d = (x + .5 - cx) / w; return Math.abs(d) > 1 ? 0 : Math.abs(d) > 1 - 1.5 / w || y > 79 ? COBRE[4] : d < -.4 ? COBRE[0] : d < .2 ? COBRE[1] : d < .65 ? COBRE[2] : COBRE[3]; }); P.bola(cx, 83, 4, 4, COBRE, { tex: 0 });
    P.area(28, 14, 112, 30, (x, y) => { const w = (y - 14) * 1.75 + 2, d = Math.abs(x + .5 - cx); return d > w ? 0 : d > w - 1.6 || y > 41 ? COBRE[4] : (y % 7 < 1) ? COBRE[3] : x < cx ? COBRE[1] : COBRE[2]; }); P.rect(cx - 1, 0, 3, 16, CROMO[1]); P.bola(cx, 4, 4, 4, ['#ffffff', '#fff4a0', '#ffd848', '#c88828', '#604018'], { tex: 0 });
    for (const [x, y] of [[62, 130], [98, 130], [62, 188], [98, 188], [80, 242]]) { P.rect(x - 1, y - 1, 11, 22, K[4]); P.area(x, y, 9, 20, (i, j) => i === x + 4 ? K[3] : j < y + 4 ? '#fff8c0' : rn(i, j >> 2) > .6 ? '#ffe070' : '#f0b040'); }
    P.area(60, 284, 50, 52, (x, y) => { const d = Math.abs(x + .5 - cx) / 22, t = (y - 284) / 20, o = t < 1 ? d * d + (1 - t) ** 2 : d * d; if (o > 1.16) return 0; if (o > 1) return COBRE[1]; if (o > .88) return COBRE[4]; return on ? '#080610' : Math.abs(x - cx) < 1 ? COBRE[4] : (x + y) % 9 < 1 ? COBRE[3] : x < cx ? COBRE[2] : COBRE[3]; });
  })
});
Object.assign(DIBUJO.ent, {
  arco: (e, T) => { const f = OPTS.calm ? 0 : Math.floor(T / 90) % 5; return Tiles.fino('arco' + e.v + f, 24, 40, P => { const C = CORRIENTE[e.v]; for (const x of [8, 34]) { P.rect(x - 1, 66, 8, 12, CROMO[4]); P.rect(x, 67, 6, 4, CROMO[1]); P.rect(x, 71, 6, 6, CROMO[3]); P.bola(x + 3, 64, 3, 3, [C[0], C[1], C[1], C[2], CROMO[4]], { tex: 0 }); } for (let i = 0; i < 3; i++) chispazo(P, 11, 62 - i * 11, 37, 62 - i * 11, 5, C, f * 3 + i + e.v * 9); P.area(8, 76, 33, 4, (x, y) => (x + y + f) % 4 === 0 ? C[2] : 0); }); },
  inter: e => { const v = +!!G.flags[e.cir]; return Tiles.fino('inter' + v, 24, 40, P => { P.area(10, 46, 28, 32, (x, y) => x === 10 || x === 37 || y === 46 || y === 77 ? CROMO[4] : y < 49 ? CROMO[0] : x < 14 ? CROMO[1] : x > 33 ? CROMO[3] : CROMO[2]); [0, 1].forEach(i => { const on = v === i, x = 16 + i * 16, C = CORRIENTE[i]; P.bola(x, 56, 5, 5, on ? [C[0], C[1], C[1], C[2], CROMO[4]] : ['#4c5068', '#3c4058', '#303448', '#242838', '#141824'], { tex: 0 }); }); P.rect(21, 64, 7, 10, CROMO[4]); for (let i = 0; i < 13; i++) P.rect(Math.round(23 + (v ? 1 : -1) * i * .6), 66 - i, 3, 1, i > 9 ? CORRIENTE[v][1] : CROMO[i & 1]); }); },
  pararrayo: (e, T) => { const on = !G.flags[e.id], f = on && !OPTS.calm ? Math.floor(T / 90) % 5 : 0; return Tiles.fino('pararr' + on + f, 24, 40, P => { const a = on ? 0 : 1; P.area(12, 64, 25, 14, (x, y) => y === 64 || y === 77 || x === 12 || x === 36 ? CROMO[4] : y < 67 ? CROMO[0] : x > 30 ? CROMO[3] : CROMO[2]); for (let y = a ? 34 : 8; y < 65; y++) { const x = a ? 24 + (64 - y) * .35 : 24; P.rect(x - 2, y, 5, 1, CROMO[4]); P.rect(x - 1, y, 2, 1, y % 9 < 3 ? COBRE[0] : CROMO[1]); P.rect(x + 1, y, 1, 1, y % 9 < 3 ? COBRE[2] : CROMO[3]); } for (const y of a ? [] : [26, 40, 54]) P.area(15, y, 19, 4, (x, z) => z === y ? COBRE[0] : z === y + 3 ? COBRE[4] : COBRE[1]); P.bola(a ? 35 : 24, a ? 32 : 7, 5, 5, on ? ['#ffffff', '#fffcc0', '#ffe868', '#d89c30', '#5c4020'] : CROMO, { tex: 0 }); if (on) { chispazo(P, 24, 8, 6, 24 + f * 3, 4, CORRIENTE[0], f); chispazo(P, 24, 8, 43, 30 - f * 2, 4, CORRIENTE[0], f + 7); } }); },
  foco: e => Tiles.fino('foco' + e.dir, 24, 40, P => { const O = ['#fff4c0', '#e8c068', '#b08440', '#6c4c30', '#2c1c1c']; P.area(16, 62, 17, 16, (x, y) => y > 75 || x === 16 || x === 32 ? O[4] : x < 21 ? O[1] : O[2]); P.bola(24, 52, 12, 12, O, { tex: .1 }); const [a, b] = DIRS[e.dir]; P.bola(24 + a * 8, 52 + b * 8, 6, 6, ['#ffffff', '#ffffff', '#fff8d0', '#ffe080', '#b08440'], { tex: 0 }); }),
  espejo: e => { const s = giro(e); return Tiles.fino('espejo' + s, 24, 40, P => { const O = ['#fff4c0', '#e0b460', '#a47838', '#64462c', '#281a1c']; P.area(14, 70, 21, 9, (x, y) => y === 70 || y === 78 || x === 14 || x === 34 ? O[4] : y < 73 ? O[0] : O[2]); P.rect(22, 62, 5, 9, O[4]); P.rect(23, 62, 2, 9, O[1]); P.area(6, 34, 37, 32, (x, y) => { const u = (x - 24) * (s ? 1 : -1), v = y - 50, d = (u - v) / 1.414, l = (u + v) / 1.414; if (Math.abs(d) > 6 || Math.abs(l) > 19) return 0; if (Math.abs(d) > 4 || Math.abs(l) > 17) return Math.abs(d) > 5 || Math.abs(l) > 18 ? O[4] : O[1]; const z = ((l + 40) | 0) % 13; return z < 2 ? '#ffffff' : d < 0 ? '#c8ecff' : z < 7 ? '#8cc0e8' : '#68a0d0'; }); }); },
  prisma: (e, T) => { const on = !!G.flags[e.id], f = on && !OPTS.calm ? Math.floor(T / 160) % 4 : 0; return Tiles.fino('prisma' + on + f, 24, 40, P => { const K = on ? ['#ffffff', '#fffbe0', '#ffe898', '#f0b850', '#8c5c30'] : ['#b8b8cc', '#8888a4', '#5c5c7c', '#3c3c58', '#1c1c30']; P.area(12, 66, 25, 12, (x, y) => y === 66 || y === 77 || x === 12 || x === 36 ? '#281a1c' : y < 69 ? '#f0e0c0' : x > 30 ? '#8c7868' : '#b8a48c'); P.area(12, 24, 25, 42, (x, y) => { const d = Math.abs(x - 24), w = y < 36 ? (y - 24) * .9 : y > 56 ? (66 - y) * 1.1 : 11; return d > w ? 0 : d > w - 1.4 ? K[4] : x < 20 ? K[0] : x < 25 ? K[1] : x < 30 ? K[2] : K[3]; }); if (on) for (let i = 0; i < 8; i++) { const a = i * .785 + f * .2; P.line(24 + Math.cos(a) * 15, 44 + Math.sin(a) * 15, 24 + Math.cos(a) * 21, 44 + Math.sin(a) * 21, '#fff4b0', 2); } }); },
  bobina: (e, T) => { const on = !!G.flags[e.id], f = on && !OPTS.calm ? Math.floor(T / 90) % 5 : 0; return Tiles.fino('bobina' + on + f, 24, 40, P => { P.area(9, 68, 31, 11, (x, y) => y === 68 || y === 78 || x === 9 || x === 39 ? CROMO[4] : y < 71 ? CROMO[1] : CROMO[3]); const C = on ? COBRE : ['#8c7c78', '#6c5c5c', '#4c4044', '#342c34', '#1a161e']; P.area(15, 30, 19, 38, (x, y) => { const q = (y - 30) % 5, d = x - 15; return d === 0 || d === 18 ? C[4] : q === 4 ? C[3] : q === 0 ? C[0] : d < 5 ? C[0] : d < 12 ? C[1] : C[2]; }); P.bola(24, 26, 14, 7, CROMO, { tex: .1 }); if (on) { chispazo(P, 24, 24, 4, 10 + f * 3, 4, CORRIENTE[1], f); chispazo(P, 24, 24, 44, 8 + f * 2, 4, CORRIENTE[1], f + 5); } else P.area(12, 24, 26, 46, (x, y) => P.get(x, y) && vn(x / 6, y / 5) > .68 ? '#54604c' : 0); }); },
  velo: (e, T) => { const f = OPTS.calm ? 0 : Math.floor(T / 200) % 6; return Tiles.fino('velo' + f, 24, 40, P => P.area(7, 6, 35, 74, (x, y) => { const v = vn(x / 6 + f * .3, y / 12 - f * .5), d = Math.abs(x - 24) / 17; if (d > .82 + v * .3 || y < 10 + v * 14) return 0; return v > .68 ? '#8c60d0' : v > .55 ? '#4c3480' : v > .3 ? '#281c48' : '#120c22'; })); },
  /* lo que Vhorr quitó: cada arma en su soporte, con su placa */
  soporte: e => Tiles.fino('soporte' + (e.arma || 'nada'), 24, 40, (P) => { P.area(9, 62, 31, 17, (x, y) => y === 62 || y === 78 || x === 9 || x === 39 ? '#1a141c' : y < 65 ? '#a890a0' : x > 33 ? '#40323e' : '#64505c'); P.area(17, 69, 15, 6, (x, y) => y === 69 ? COBRE[0] : COBRE[1]); P.rect(13, 50, 3, 12, CROMO[3]); P.rect(33, 50, 3, 12, CROMO[3]); if (!e.arma) return; const im = weaponSprite({ f: e.arma, t: [e.al || 'forja'], st: 2 }, 24), s = im.width / 24, d = new Uint32Array(im.getContext('2d').getImageData(0, 0, im.width, im.height).data.buffer); P.area(4, 14, 42, 42, (x, y) => d[((y - 14) * s * 24 / 42 | 0) * im.width + ((x - 4) * s * 24 / 42 | 0)] || 0); })
});
Object.assign(LUCES, { arco: [34, '#e8ecff'], inter: [26, '#fff0b0'], foco: [40, '#fff4d0'], espejo: [22, '#e0f0ff'], prisma: [32, '#fff0c8'], bobina: [24, '#d0dcff'], velo: [18, '#b090e0'], soporte: [20, '#e0c8b0'], bocina: [26, '#ffdca8'] });
DIBUJO.ent.bocina = () => Tiles.fino('bocina', 24, 40, P => { P.rect(21, 44, 7, 35, COBRE[4]); P.rect(22, 44, 2, 34, COBRE[0]); P.rect(24, 44, 3, 34, COBRE[2]); P.area(6, 20, 36, 28, (x, y) => { const d = Math.hypot((x - 24) / 17, (y - 34) / 13); return d > 1 ? 0 : d > .9 ? COBRE[4] : d > .74 ? (x < 24 ? COBRE[0] : COBRE[1]) : d > .62 ? COBRE[3] : d > .5 ? COBRE[2] : '#120c14'; }); P.rect(15, 76, 19, 3, COBRE[4]); });

/* ---------- Mecanismos ---------- */
const giro = e => +!!G.flags[e.id] ^ (e.r || 0);      // 0 es «/» y 1 es «\»
const REBOTE = [{ right: 'up', left: 'down', up: 'right', down: 'left' }, { right: 'down', left: 'up', up: 'left', down: 'right' }];
/* recorre cada haz; devuelve los tramos y los prismas que toca */
function traza(W) {
  const m = W.map, T = [], P = []; for (const f of W.ents) {
    if (f.k !== 'foco') continue; let { x, y, dir } = f, a = x, b = y; for (let n = 0; n < 160; n++) {
      x += DIRS[dir][0]; y += DIRS[dir][1]; const e = W.entAt(x, y); if (!m.in(x, y) || SOLID.has(m.o[y][x]) || (e && ['gate', 'foco', 'velo', 'pena', 'arco', 'fulgor'].includes(e.k))) { x -= DIRS[dir][0]; y -= DIRS[dir][1]; break; }
      if (e?.k === 'prisma') { P.push(e); break; } if (e?.k === 'espejo') { T.push([a, b, x, y]); a = x; b = y; dir = REBOTE[giro(e)][dir]; }
    } T.push([a, b, x, y]);
  } return { T, P };
}
const abreRejas = W => W.ents = W.ents.filter(q => !(q.k === 'gate' && W.gateOpen(q)));
Object.assign(USOS, {
  async inter(W, e) { const F = G.flags; sfx('rayo'); W.quake = 260; Parts.burst('rayo', e.x * 16 + 8, e.y * 16, 18, 1.4); F[e.cir] = F[e.cir] ? 0 : 1; W.load(W.map.id, W.p.x, W.p.y, W.p.dir); await wait(200); if (e.msg && !F['sabe_' + e.cir]) { F['sabe_' + e.cir] = 1; await say(e.msg); } else if (!e.msg && !F.sabe_inter) { F.sabe_inter = 1; await say('La corriente cambia de lado. Los arcos de un color se apagan y los del otro se encienden.'); } saveGame(true); },
  arco: (W, e) => say(`Un arco de corriente ${e.v ? ($E ? 'blue' : 'azul') : ($E ? 'yellow' : 'amarilla')}. Cruzarlo sería la última mala idea. En algún lado hay un interruptor.`),
  async espejo(W, e) { G.flags[e.id] = G.flags[e.id] ? 0 : 1; sfx('move'); W.haces = traza(W); await wait(160); const n = W.haces.P.filter(p => !G.flags[p.id]); for (const p of n) { G.flags[p.id] = 1; sfx('luz'); Parts.burst('luz', p.x * 16 + 8, p.y * 16, 26, 1.6); W.quake = 220; await wait(380); abreRejas(W); await say(tx(p.msg)); } saveGame(true); },
  foco: () => say('Una lámpara antigua. Su luz no parpadea y no calienta. Solo va derecho, hasta que algo la detiene o la dobla.'),
  prisma: (W, e) => say(G.flags[e.id] ? 'El prisma guarda la luz. Ya no necesita el haz.' : 'Un prisma apagado. Espera un haz de luz.'),
  soporte: (W, e) => say(e.text),
  bocina: (W, e) => TALK[e.talk](W, e)
});
Object.assign(FIELD, {
  bobina: { ok: () => 0, orbe: 'rayo', hint: 'Una bobina de cobre más vieja que los mapas. Está muerta. Haría falta un rayo que obedeciera.', ask: n => `¿Despertar la bobina con ${n}?`, s: 'rayo', c: 'rayo' },
  velo: { ok: () => 0, orbe: 'luz', hint: 'Una sombra colgada en el aire, como una tela mojada. La mano la atraviesa y no encuentra nada. El cuerpo no pasa.', ask: n => `¿Deshacer el velo con ${n}?`, s: 'luz', c: 'luz' }
});

/* ---------- CUMBRE DE TORMENTAS ---------- */
fragua('cumbre', 'de la Cumbre', ['cumbre', 8, 31], L(1, 5, 4, 7), 'celso'); fragua('bastion', 'del Bastión', ['bastion', 27, 30], L(2, 4, 4, 3), 'jacinta');
(() => {
  const V = MAPS.volcan, PASO = 'Un sendero sube hasta perderse entre las nubes. Truena sin parar y la roca quema los pies. Así no se puede subir.'; V.road([[10, 7], [10, 0]]); for (const x of [10, 11]) V.E('warp', x, 0, { to: 'cumbre', tx: x + 10, ty: 38, dir: 'up', edge: 1, need: 'parte2', closed: PASO }); V.E('sign', 12, 9, { text: 'Al norte: Cumbre de Tormentas.\nSi oye la campana, bájese. Si no la oye, también.' });
  const m = new MapB('cumbre', 'Cumbre de Tormentas', 44, 40, 'cumbre', 'g', { music: 'cumbre' }); m.entra = () => { if (pararrayos() === 3) G.flags.abre_torre = 1; }; m.O('#', 0, 0, 44, 40);
  abre(m, 4, 25, 36, 11); abre(m, 13, 6, 18, 20); abre(m, 3, 9, 9, 13); abre(m, 32, 9, 9, 13); abre(m, 11, 18, 3, 3); abre(m, 30, 18, 3, 3); m.road([[20, 39], [20, 10]]).road([[0, 32], [36, 32]]).road([[7, 19], [20, 19]], 2).road([[20, 19], [36, 19]], 2);
  for (const x of [20, 21]) m.E('warp', x, 39, { to: 'volcan', tx: x - 10, ty: 1, dir: 'down', edge: 1 }); for (const y of [32, 33]) m.E('warp', 0, y, { to: 'bastion', tx: 32, ty: y - 2, dir: 'left', edge: 1, need: 'orbe_rayo', closed: 'El camino al Bastión está cruzado de relámpagos. Mientras la torre siga encendida, no hay paso.' });
  m.prop('torreon', 18, 5, 5, 5, { flag: 'abre_torre' }).E('warp', 20, 9, { to: 'torre', tx: 17, ty: 44, dir: 'up', door: 1, need: 'abre_torre', closed: 'La puerta de cobre está caliente y te eriza el pelo. Tocarla sería tocar el rayo.' }).O(' ', 16, 10, 10, 3).E('bocina', 23, 10, { talk: 'zenon' });
  m.prop('house', 6, 26, 5, 5, { dx: 2, roof: 'morado', icon: 'yunque' }).E('warp', 8, 30, { to: 'fragua_cumbre', tx: 5, ty: 6, dir: 'up', door: 1 }).E('npc', 12, 30, { look: L(4, 5, 0, 4), dir: 'down', talk: 'mercader' });
  const pr = (x, y, i) => m.E('palanca', x, y, { dib: 'pararrayo', id: 'pararrayo' + i, msg: () => { const n = pararrayos(); m.entra(); return n === 3 ? 'El último pararrayo se dobla. El trueno se aleja, como si alguien cerrara una ventana. En la bocina de la torre, alguien llora de alivio.' : `El pararrayo se dobla y suelta su última chispa. La torre tiembla. Van ${n} de tres.`; } }); pr(6, 10, 1); pr(38, 10, 2); pr(38, 34, 3);
  m.O('H', 4, 13, 4, 5).O('H', 36, 13, 4, 5).O('H', 14, 21, 5, 4).O('H', 24, 22, 6, 3).O('H', 26, 28, 7, 4).O('H', 5, 34, 9, 2).O('J', 25, 12, 4, 4).O('L', 19, 11).O('L', 22, 11).O('L', 18, 31).O('L', 23, 31).O('L', 11, 31).O(' ', 20, 10, 2, 26);
  m.E('npc', 15, 29, { look: L(3, 1, 3, 6), dir: 'down', talk: 'nadia' }).E('npc', 25, 34, { look: L(0, 2, 2, 1), dir: 'up', talk: 'tomi', wander: 1 }).E('npc', 16, 34, { look: L(1, 3, 1, 5), dir: 'right', talk: 'inara7' });
  m.E('trainer', 18, 28, { t: 'cu1', dir: 'right', sight: 4 }).E('trainer', 10, 20, { t: 'cu2', dir: 'up', sight: 4 }).E('trainer', 34, 20, { t: 'cu3', dir: 'up', sight: 4, when: aun('perdon_cu3') }).E('trainer', 24, 17, { t: 'cu4', dir: 'left', sight: 4 }).E('trainer', 35, 34, { t: 'cu5', dir: 'up', sight: 3 });
  m.E('fiera', 27, 9, { id: 'fi_centella', arma: ['lanza', 'rayo', 57, { nick: 'Centella Madre', relic: 1 }], when: () => Misiones.st('caza7') === 1 && !G.flags.fi_centella }).O(' ', 26, 9, 3, 3);
  m.E('vein', 3, 20, { metal: 'mithril' }).E('vein', 40, 20, { metal: 'mithril' }).E('vein', 13, 7, { metal: 'mithril' }).E('vein', 39, 26, { metal: 'acero' }).E('chest', 3, 10, { loot: { kit3: 2, nucleo_rayo: 2 } }).E('chest', 40, 9, { loot: { mithril: 4, chispa: 1 } }).E('chest', 30, 7, { c: 'r', loot: { piedra_tormenta: 1, drusa: 2 } }).E('chest', 39, 28, { loot: { sello_m: 2, aceite: 2 } });
  m.E('sign', 19, 36, { text: 'CUMBRE DE TORMENTAS\nNorte: la Torre. Oeste: el Bastión, cuando el cielo deje.\nLos pararrayos no protegen: alimentan.' }).O(' ', 18, 35, 3, 1).scatter('T', 4, 9, 36, 27, .045, 'g').scatter('r', 4, 9, 36, 27, .02, 'g').O(' ', 23, 11).O(' ', 22, 10, 2, 1); addMap(m);
})();

/* ---------- TORRE DE TORMENTAS ---------- */
(() => {
  const m = gruta('torre', 'Torre de Tormentas', 36, 46, 'torre', 'i', { music: 'cumbre' }); m.road([[17, 45], [17, 41]], 2, 'k').O('#', 18, 45);
  abre(m, 12, 33, 12, 9); abre(m, 3, 31, 7, 11); abre(m, 26, 31, 7, 11); abre(m, 12, 19, 12, 10); abre(m, 3, 17, 7, 11); abre(m, 26, 17, 7, 11); abre(m, 9, 3, 18, 10); abre(m, 29, 4, 4, 10);
  abre(m, 10, 36, 2, 1); abre(m, 24, 36, 2, 1); abre(m, 17, 29, 2, 4); abre(m, 6, 28, 1, 3); abre(m, 29, 28, 1, 3); abre(m, 10, 23, 2, 1); abre(m, 24, 23, 2, 1); abre(m, 17, 13, 2, 6); abre(m, 30, 14, 1, 3);
  const A = (x, y, v) => m.E('arco', x, y, { v, when: () => +!!G.flags.cir_torre === v }), I = (x, y) => m.E('inter', x, y, { cir: 'cir_torre' });
  A(10, 36, 0); A(25, 36, 1); A(6, 29, 1); A(29, 29, 0); A(10, 23, 0); A(25, 23, 1); A(30, 15, 0); I(14, 35); I(4, 34); I(31, 34); I(4, 20); I(31, 20); I(21, 21);
  for (const x of [17, 18]) m.E('gate', x, 31, { id: 'atajo_t' + x, cond: F_('pal_torre'), closed: 'Una reja de cobre. El mecanismo está del otro lado, al norte.' }); m.E('palanca', 15, 27, { id: 'pal_torre', msg: 'La reja del centro se levanta. Ya puedes ir y venir sin pelearte con la corriente.' });
  const g = { cond: ganados('to1', 'to2', 'to3', 'to4'), closed: 'Una reja con cuatro engranes trabados. Cada quien que cuida la torre trae una manivela.' }; for (const x of [17, 18]) m.E('gate', x, 16, { id: 'reja_to' + x, ...g });
  m.G('k', 17, 33, 2, 9).G('k', 17, 13, 2, 16).G('k', 16, 4, 4, 5).O('K', 13, 34).O('K', 22, 34).O('K', 13, 40).O('K', 22, 40).O('K', 13, 20).O('K', 22, 20).O('K', 13, 27).O('K', 22, 27).O('K', 11, 5).O('K', 24, 5).O('K', 11, 11).O('K', 24, 11).O('L', 16, 42).O('L', 19, 42).O('L', 16, 12).O('L', 19, 12);
  m.G('g', 7, 37, 3, 5).O('H', 7, 37, 3, 5).G('g', 26, 37, 3, 5).O('H', 26, 37, 3, 5).G('g', 7, 18, 3, 4).O('H', 7, 18, 3, 4).G('g', 26, 24, 3, 4).O('H', 26, 24, 3, 4).G('g', 20, 23, 4, 4).O('H', 20, 23, 4, 4);
  m.E('warp', 17, 45, { to: 'cumbre', tx: 20, ty: 10, dir: 'down', edge: 1 });
  m.E('trainer', 5, 38, { t: 'to1', dir: 'right', sight: 2 }).E('trainer', 30, 38, { t: 'to2', dir: 'up', sight: 3 }).E('trainer', 5, 25, { t: 'to3', dir: 'up', sight: 3 }).E('trainer', 30, 23, { t: 'to4', dir: 'up', sight: 2 }).E('trainer', 30, 5, { t: 'urraca', dir: 'down', sight: 0 }).E('trainer', 17, 4, { t: 'zenon', dir: 'down', sight: 0 });
  m.E('npc', 31, 12, { look: KAEL, dir: 'right', talk: 'kael_torre', when: aun('kael_torre') }).E('soporte', 32, 12, { text: 'Una placa de cobre, con letra muy bonita: «Katana de Kael. No la cuelgo. Esta la uso».' });
  m.E('soporte', 29, 8, { arma: 'arco', al: 'viento', text: '«Arco de una niña de nueve años. Se llamaba Silbido. No el arco: la niña».' }).E('soporte', 32, 8, { arma: 'espada', al: 'luz', text: '«Espada de un padre. Me la dio a cambio de no soñar. Cumplí».' }).E('soporte', 29, 4, { arma: 'baston', al: 'natura', text: '«Bastón de curandera. Pesa más que todos. No sé por qué».' });
  for (const [i, x, y, t] of [[1, 9, 31, 'Un violín sin cuerdas, envuelto en un pañuelo de flores.'], [2, 32, 41, 'Un caballito de madera. Le falta una oreja, de tanto quererlo.'], [3, 9, 27, 'Un anillo de boda colgado de un clavo, con una fecha de este año.']]) m.E('brillo', x, y, { id: 'robo' + i, when: () => Misiones.st('robado') === 1 && !G.flags['robo' + i], text: t }).O(' ', x, y);
  m.E('vein', 3, 41, { metal: 'mithril' }).E('vein', 32, 27, { metal: 'mithril' }).E('chest', 3, 31, { loot: { kit3: 2, nucleo_rayo: 2 } }).E('chest', 32, 31, { loot: { mithril: 4, sello_m: 1 } }).E('chest', 3, 17, { c: 'r', loot: { piedra_tormenta: 1, piedra_astral: 1 } }).E('chest', 32, 17, { loot: { drusa: 2, chispa: 1 } }).E('chest', 26, 3, { loot: { kit3: 2, mithril: 3 } });
  m.E('sign', 20, 38, { text: 'Bitácora del campanero: «Tormenta en Valdeluz. Yo dormido. Desperté con el silencio». La misma línea, todos los días, durante un año.' }); addMap(m);
})();

/* ---------- CAPILLA DEL ALBA ---------- */
(() => {
  const m = gruta('capilla', 'Capilla del Alba', 36, 46, 'capilla', 'i', { music: 'capilla' }); m.road([[17, 45], [17, 41]], 2, 'k').O('#', 18, 45);
  abre(m, 9, 31, 18, 11); abre(m, 9, 16, 18, 11); abre(m, 3, 16, 5, 11); abre(m, 28, 16, 5, 11); abre(m, 9, 3, 18, 9); abre(m, 3, 4, 5, 9); abre(m, 17, 27, 2, 4); abre(m, 17, 12, 2, 4); abre(m, 8, 21, 1, 1); abre(m, 27, 21, 1, 1); abre(m, 5, 13, 1, 3);
  m.G('k', 17, 31, 2, 11).G('k', 17, 12, 2, 19).G('k', 16, 4, 4, 5); const E = (x, y, i, r) => m.E('espejo', x, y, { id: 'espejo' + i, r }), Q = (x, y, i, msg) => m.E('prisma', x, y, { id: 'prisma' + i, msg });
  m.E('foco', 10, 34, { dir: 'right' }); E(21, 34, 1, 0); E(21, 40, 2, 0); Q(25, 40, 1, 'El prisma se enciende y canta, bajito. Al norte, la primera reja se abre.');
  m.E('foco', 11, 26, { dir: 'up' }); E(11, 18, 3, 1); E(20, 18, 4, 0); E(20, 24, 5, 0); Q(25, 24, 2, () => G.flags.prisma3 ? 'Los tres prismas arden. La última reja deja de pesar.' : 'El prisma se enciende. Falta uno, en el ala del este.');
  m.E('foco', 29, 17, { dir: 'down' }); E(29, 25, 6, 0); E(32, 25, 7, 1); Q(32, 18, 3, () => G.flags.prisma2 ? 'Los tres prismas arden. La última reja deja de pesar.' : 'El prisma se enciende. Falta uno, en la nave del centro.');
  for (const x of [17, 18]) { m.E('gate', x, 29, { id: 'reja_cp' + x, cond: F_('prisma1'), closed: 'Una reja de luz, maciza como vidrio. Se alimenta de un prisma apagado.' }); m.E('gate', x, 14, { id: 'reja_al' + x, cond: () => !!(G.flags.prisma2 && G.flags.prisma3), closed: 'Del otro lado alguien afila una espada, despacio. Dos prismas apagados cierran el paso.' }); }
  m.O('K', 9, 31).O('K', 26, 31).O('K', 9, 41).O('K', 26, 41).O('K', 14, 20).O('K', 22, 20).O('K', 14, 26).O('K', 10, 4).O('K', 25, 4).O('K', 10, 10).O('K', 25, 10).O('L', 16, 42).O('L', 19, 42).O('L', 16, 11).O('L', 19, 11).O('q', 13, 4).O('q', 22, 4);
  m.G('g', 10, 36, 4, 5).O('H', 10, 36, 4, 5).G('g', 3, 23, 4, 4).O('H', 3, 23, 4, 4).G('g', 22, 21, 4, 2).O('H', 23, 21, 3, 2);
  m.E('warp', 17, 45, { to: 'bastion', tx: 16, ty: 8, dir: 'down', edge: 1 });
  m.E('trainer', 15, 33, { t: 'cp1', dir: 'right', sight: 3 }).E('trainer', 4, 20, { t: 'cp2', dir: 'right', sight: 3, when: aun('perdon_cp2') }).E('trainer', 30, 22, { t: 'cp3', dir: 'left', sight: 2 }).E('trainer', 16, 20, { t: 'cp4', dir: 'right', sight: 3 }).E('trainer', 5, 5, { t: 'mediodia', dir: 'down', sight: 0 }).E('trainer', 17, 4, { t: 'aurelio', dir: 'down', sight: 0 });
  const D = (i, zona, l) => m.E('escena', zona[0], zona[1], { id: 'diario' + i, zona, run: () => say(l) });
  D(1, [17, 37, 2, 1], ['En la pared hay algo escrito con un clavo. La letra es joven y va de prisa:', '«Aurelio, Portador. Voy por mi tercer orbe. Escondí un cofre en la cueva del viento, por si yo no llego y llega otro».']);
  D(2, [17, 28, 2, 1], ['La misma letra, más adelante:', '«Seis cofres. Cinco orbes. Jimena dice que cuando esto acabe ponemos una posada. Ya tiene el nombre. No me lo quiere decir».']);
  D(3, [17, 13, 2, 1], ['Aquí la letra ya es la que conoces, la de las cartas del Gran Maestro:', '«Llegué a su puerta. Me preguntó qué quería salvar. Dije: a Jimena. Él abrió la mano y ella caminó hacia él, con los ojos rojos. No pude pegarle».', '«Me arrodillé. Me dio un orbe y me dejó ir, para que me acordara. Lo cuidé veinte años para no acordarme».']);
  m.E('vein', 3, 16, { metal: 'mithril' }).E('vein', 28, 26, { metal: 'mithril' }).E('chest', 26, 33, { loot: { kit3: 2, aceite: 2 } }).E('chest', 7, 16, { loot: { nucleo_luz: 3, mithril: 3 } }).E('chest', 3, 12, { c: 'r', loot: { piedra_solar: 1, piedra_astral: 1, drusa: 1 } }).E('chest', 26, 3, { loot: { kit3: 3, chispa: 2 } });
  addMap(m);
})();

/* ---------- LO QUE ZAAH ESCONDIÓ, SEGUNDA PARTE: bobinas y velos ---------- */
const SECRETOS2 = ['sec7', 'sec8', 'sec9', 'sec10'];
{
  const M = MAPS.mina, H = MAPS.horno, R = MAPS.raices, A = MAPS.archivo, cof = (m, x, y, id, o) => m.E('chest', x, y, { id, c: 'r', ...o }), reja = id => ({ cond: F_(id), closed: 'Una puerta de hierro sin cerradura. Un cable de cobre sale de ella y se pierde bajo la piedra.' });
  abre(M, 26, 33, 6, 4); abre(M, 24, 34, 2, 1); M.E('bobina', 22, 36, { id: 'bob_mina', msg: 'La bobina zumba. Al este, una puerta de hierro se corre sola.' }).E('gate', 24, 34, { id: 'hierro_mina', ...reja('bob_mina') }); cof(M, 30, 34, 'sec7', { weapon: ['mandoble', 'rayo', 60, { nick: 'Veta Viva', relic: 1, br: 'tormenta' }] });
  abre(H, 27, 31, 5, 6); abre(H, 24, 34, 3, 1); H.E('bobina', 21, 37, { id: 'bob_horno', msg: 'La bobina escupe ceniza y arranca. Al este, una puerta de hierro se corre sola.' }).E('gate', 24, 34, { id: 'hierro_horno', ...reja('bob_horno') }); cof(H, 30, 33, 'sec8', { weapon: ['katana', 'fuego', 60, { nick: 'Última Brasa', relic: 1, br: 'solar' }] });
  abre(R, 28, 4, 5, 6); abre(R, 26, 6, 2, 1); R.E('velo', 26, 6, { id: 'velo_raices' }); cof(R, 31, 6, 'sec9', { weapon: ['lanza', 'luz', 67, { nick: 'Primer Claro', relic: 1, br: 'astral' }] });
  abre(A, 30, 4, 5, 6); abre(A, 28, 6, 2, 1); A.E('velo', 28, 6, { id: 'velo_archivo' }); cof(A, 33, 6, 'sec10', { weapon: ['guanteletes', 'sombra', 67, { nick: 'Manos de Nadie', relic: 1, br: 'umbria' }] });
}

Object.assign(WILD, {
  cumbre: { lv: [50, 53], f: { lanza: 16, arco: 15, katana: 14, baston: 14, dagas: 12, mandoble: 11, hacha: 10, espada: 8 }, t: { rayo: 36, viento: 20, hielo: 12, tierra: 10, forja: 12, luz: 10 } },
  torre: { lv: [54, 57], f: { baston: 16, lanza: 15, katana: 14, mazo: 13, arco: 12, escudo: 11, guanteletes: 10, mandoble: 9 }, t: { rayo: 46, forja: 20, viento: 14, luz: 10, sombra: 10 } },
  bastion: { lv: [58, 61], f: Object.fromEntries(FAM_IDS.map(f => [f, 10])), t: Object.fromEntries(TYPE_IDS.map(t => [t, t === 'luz' ? 22 : 9])) },
  capilla: { lv: [62, 65], f: { espada: 16, lanza: 15, escudo: 15, baston: 14, arco: 12, mandoble: 10, katana: 10, guanteletes: 8 }, t: { luz: 46, forja: 16, viento: 12, fuego: 12, sombra: 14 } }
});
Object.assign(EN, { torre: 'cumbre', fragua_cumbre: 'cumbre', capilla: 'bastion', fragua_bastion: 'bastion' });
REG.cumbre = [.85, .2, 'Cumbre de Tormentas']; REG.bastion[0] = .52; REG_LINK.push(['volcan', 'cumbre'], ['cumbre', 'bastion', 'orbe_rayo']);
