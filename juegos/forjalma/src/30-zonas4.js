/* ============================================================
   MÓDULO 30 · ZONAS DE LA CRÓNICA, PARTE 4: Cementerio y Cripta Umbría,
   Ciudad Forja, la Fundición y la Primera Fragua
   Mecanismos nuevos:
   cirio/farol   se toma una llama que dura unos pasos y se lleva a los faroles
   m.cintas      bandas que empujan; un interruptor las voltea todas
   fulgor        luz ciega que apaga el orbe de Sombra   chatarra  armas muertas que funde el orbe de Forja
   ============================================================ */
/* ---------- Dibujos propios ---------- */
const LOSA4 = ['#b4acc0', '#8c849c', '#645c78', '#443e56', '#1e1a2c'], HIERRO4 = ['#c0b4b8', '#8c8088', '#605660', '#403842', '#1c161e'], ORO4 = ['#fff0b8', '#f0c058', '#c08838', '#7c5230', '#2c1a1c'], BRASA4 = ['#fff8d0', '#ffd060', '#ff8c30', '#c84428', '#5c1c20'];
/* casilla de banda: placas de hierro con flechas que avanzan */
const bandaTile = (d, f) => Tiles.fino('banda' + d + f, 16, 16, P => P.area(0, 0, 32, 32, (x, y) => {
  const [a, b] = DIRS[d], v = a || b, lar = a ? x : y, tra = a ? y : x; if (tra < 3 || tra > 28) return tra === 0 || tra === 31 ? HIERRO4[4] : tra === 1 || tra === 29 ? HIERRO4[1] : HIERRO4[3];
  const t = ((v > 0 ? lar : 31 - lar) - f * 2 + 64) % 16, c = Math.abs(tra - 15.5), q = (t + c * .55) % 16; if (c < 9 && q > 7 && q < 11) return q < 8.5 ? ORO4[1] : ORO4[2]; return t === 0 ? HIERRO4[4] : t === 1 ? HIERRO4[2] : (x + y & 3) ? '#4a424c' : '#443c46';
}));
DIBUJO.alto.mausoleo = 104; DIBUJO.alto.altohorno = 148; DIBUJO.alto.posada = 104;
Object.assign(DIBUJO, {
  /* mausoleo de los Portadores: frontón, cuatro columnas y una puerta que nadie quiere abrir */
  mausoleo: (b, on) => Tiles.fino('mausoleo' + on, 84, 104, P => {
    const K = LOSA4, cx = 84; P.area(6, 62, 156, 138, (x, y) => x < 8 || x > 159 ? K[4] : K[clamp(K.indexOf(laja(x, y, 22, 13, K, 7)) + (x > 120 ? 1 : 0), 0, 4)]); P.area(0, 190, 168, 18, (x, y) => y === 190 || y === 199 || y === 207 || x < 2 || x > 165 ? K[4] : y < 194 ? K[0] : y < 199 ? K[2] : y < 203 ? K[1] : K[3]);
    P.area(0, 14, 168, 52, (x, y) => { const d = Math.abs(x + .5 - cx), w = (y - 14) * 2.15; if (y > 56) return y === 57 || y === 65 ? K[4] : y < 60 ? K[0] : K[2]; if (d > w) return 0; if (d > w - 4) return K[4]; if (d > w - 9) return K[x < cx ? 0 : 1]; return y > 53 ? K[3] : K[2]; });
    /* en el frontón, una mano abierta */
    P.area(68, 32, 32, 24, (x, y) => { const X = x - 84, Y = y - 46; if (Math.abs(X) < 7 && Math.abs(Y) < 7) return K[0]; for (const q of [-6, -2, 2, 6]) if (Math.abs(X - q) < 1.6 && Y < -4 && Y > -14 + Math.abs(q)) return K[0]; return Math.abs(X - 9 - Y * -.4) < 2 && Y > -5 && Y < 3 ? K[0] : 0; });
    for (const x of [14, 42, 112, 140]) { P.area(x, 66, 15, 124, (i, j) => { const d = i - x; return d === 0 || d === 14 ? K[4] : d % 4 === 3 ? K[3] : d < 4 ? K[0] : d < 9 ? K[1] : K[2]; }); P.area(x - 2, 66, 19, 6, (i, j) => j === 71 ? K[4] : K[0]); P.area(x - 2, 183, 19, 7, (i, j) => j === 183 ? K[4] : K[1]); }
    P.area(62, 104, 44, 86, (x, y) => { const d = Math.abs(x + .5 - cx) / 20, t = (y - 104) / 20, o = t < 1 ? d * d + (1 - t) ** 2 : d * d; if (o > 1.16) return 0; if (o > .92) return K[4]; if (on) return rn(x, y) > .985 ? '#4c3880' : mix('#05030a', '#1c1230', clamp((y - 150) / 60, 0, 1)); return Math.abs(x - cx) < 1 ? K[4] : Math.hypot(Math.abs(x - cx) - 7, y - 150) < 3 ? ORO4[1] : (y % 22) < 2 ? K[4] : x < cx ? '#4c4460' : '#3a344c'; });
    P.area(6, 62, 156, 138, (x, y) => P.get(x, y) && vn(x / 9, y / 7) > .74 ? '#4c5c50' : 0);
  }),
  /* la boca de la Fundición: un alto horno con sus tubos */
  altohorno: (b, on) => Tiles.fino('altohorno' + on, 116, 148, P => {
    const K = HIERRO4, cx = 116; for (const [x, h, w] of [[16, 196, 26], [190, 176, 24]]) { P.area(x, 292 - h, w, h, (i, j) => { const d = (i - x) / w, r = (j - 292 + h) % 34; return i === x || i === x + w - 1 ? K[4] : r < 5 ? (r === 0 || r === 4 ? K[4] : ORO4[d < .4 ? 1 : 2]) : d < .25 ? K[0] : d < .6 ? K[1] : d < .85 ? K[2] : K[3]; }); P.area(x - 3, 288 - h, w + 6, 9, (i, j) => j === 288 - h || j === 296 - h ? K[4] : K[1]); }
    P.area(38, 30, 156, 266, (x, y) => { const t = (y - 30) / 266, w = 40 + (t < .25 ? t * 60 : 15 + (t - .25) * 74), d = (x + .5 - cx) / w; if (Math.abs(d) > 1) return 0; if (Math.abs(d) > 1 - 2 / w || y < 32) return K[4]; const r = (y - 30) % 62; if (r < 8) return r === 0 || r === 7 ? K[4] : ((x + 4) % 14) < 4 && r > 2 && r < 6 ? ORO4[1] : d < -.3 ? K[0] : d < .4 ? K[1] : K[2]; const c = laja(x, y, 20, 12, ['#a88078', '#80605c', '#5c4648', '#403238', '#201820'], 3), L_ = ['#a88078', '#80605c', '#5c4648', '#403238', '#201820']; return L_[clamp(L_.indexOf(c) + (d > .5 ? 1 : 0) - (d < -.6 ? 1 : 0), 0, 4)]; });
    P.area(66, 18, 100, 16, (x, y) => y === 18 || y === 33 || x === 66 || x === 165 ? K[4] : y < 23 ? K[0] : K[2]); P.area(74, 6, 84, 13, (x, y) => { const v = vn(x / 7, y / 4); return y > 16 ? BRASA4[1] : v > .35 + (16 - y) * .04 ? BRASA4[clamp(Math.floor((18 - y) / 4) + 1, 1, 3)] : 0; });
    for (const [x, y] of [[74, 128], [150, 128], [112, 112]]) { P.bola(x + 4, y + 8, 12, 12, K, { tex: 0 }); P.bola(x + 4, y + 8, 8, 8, BRASA4, { tex: .5 }); }
    P.area(86, 214, 60, 82, (x, y) => { const d = Math.abs(x + .5 - cx) / 27, t = (y - 214) / 26, o = t < 1 ? d * d + (1 - t) ** 2 : d * d; if (o > 1.18) return 0; if (o > 1.02) return ORO4[2]; if (o > .9) return K[4]; if (!on) return (y % 15) < 2 || x % 14 < 2 ? K[4] : K[2]; const v = vn(x / 6, y / 8); return y > 284 ? BRASA4[2] : v > .62 ? '#8c3424' : v > .45 ? '#48181c' : '#180a10'; });
  }),
  /* posada a medio hacer: paredes nuevas, medio techo, andamio */
  posada: (b, on) => Tiles.fino('posada' + on, 116, 104, P => {
    const W = ['#f4dcb0', '#d4b080', '#a88058', '#74543c', '#2c1c18'], M = ['#d8a870', '#ac7c4c', '#805838', '#543828', '#24161a'], T = ['#e89870', '#c4684c', '#984438', '#68302c', '#2c161c']; P.area(8, 84, 214, 122, (x, y) => x < 10 || x > 219 || y > 203 ? W[4] : x % 52 < 7 ? (x % 52 === 0 || x % 52 === 6 ? M[4] : M[x % 52 < 3 ? 0 : 1]) : y < 92 ? M[y === 84 || y === 91 ? 4 : 1] : vn(x / 9, y / 9) > .6 ? W[0] : x > 170 ? W[2] : W[1]);
    P.area(0, 30, 232, 58, (x, y) => { const t = (y - 30) / 58, x0 = 24 - t * 24, x1 = on ? 208 + t * 24 : 122 + t * 4 + (rn(y >> 2, 3) * 10); if (x < x0 || x > x1) return x > x1 && x < 208 + t * 24 && ((x + 4) % 26 < 5 || y < 34) ? M[x % 2 ? 1 : 2] : 0; const r = (y - 30) % 10, q = (x + ((y - 30) / 10 & 1) * 7) % 14; return x < x0 + 2 || y > 85 ? T[4] : r === 9 || q === 0 ? T[3] : r < 2 ? T[0] : q < 6 ? T[1] : T[2]; });
    P.area(94, 130, 44, 76, (x, y) => x < 97 || x > 134 || y < 133 ? M[4] : x < 100 || x > 131 || y < 136 ? M[1] : on ? '#ffd890' : '#1a1016'); for (const x of [34, 168]) P.area(x, 124, 36, 34, (i, j) => i - x < 2 || i - x > 33 || j < 126 || j > 155 ? M[4] : Math.abs(i - x - 17) < 2 || Math.abs(j - 140) < 2 ? M[1] : on ? (rn(i >> 3, j >> 3) > .5 ? '#ffe8a0' : '#ffc860') : '#241a28');
    P.area(72, 100, 88, 24, (x, y) => x < 74 || x > 157 || y === 100 || y === 123 ? M[4] : y < 103 ? M[0] : M[2]); for (let i = 0; i < 8; i++) { const x = 80 + i * 9; P.rect(x, 107, 2, 10, '#fff0c8'); P.rect(x + 2, [107, 115, 111, 107][i & 3], 3, 2, '#fff0c8'); }
    if (!on) { for (const x of [186, 214]) P.area(x, 44, 5, 162, (i, j) => i === x ? M[0] : i === x + 4 ? M[4] : M[1]); for (const y of [74, 132]) P.area(178, y, 50, 6, (i, j) => j === y ? M[0] : j === y + 5 ? M[4] : M[2]); }
  })
});
Object.assign(DIBUJO.ent, {
  lapida: e => { const v = (e.v ?? (e.x * 7 + e.y * 3)) % 3, fl = e.flor && G.flags[e.flor]; return Tiles.fino('lapida' + v + !!fl + !!e.abu, 24, 40, P => {
    const K = LOSA4; P.area(6, 72, 37, 7, (x, y) => y === 72 || y === 78 || x === 6 || x === 42 ? K[4] : y < 75 ? K[1] : K[3]); if (v === 2 && !e.abu) { P.area(19, 24, 11, 49, (x, y) => x === 19 || x === 29 ? K[4] : x < 23 ? K[0] : x < 26 ? K[1] : K[2]); P.area(10, 36, 29, 11, (x, y) => (x > 18 && x < 30) ? 0 : x === 10 || x === 38 || y === 36 || y === 46 ? K[4] : y < 40 ? K[0] : K[2]); }
    else P.area(10, 32, 29, 41, (x, y) => { const d = Math.abs(x - 24) / 14, t = (y - 32) / 13, o = v === 1 ? d * .9 : t < 1 ? d * d + (1 - t) ** 2 : d * d; if (o > 1) return 0; if (o > .86 || v === 1 && y < 34) return K[4]; return x < 15 ? K[0] : x > 33 ? K[3] : e.abu ? K[1] : y > 44 && y < 64 && (y & 3) === 0 && x > 16 && x < 32 && rn(x >> 1, y) > .25 ? K[3] : vn(x / 5, y / 5) > .62 ? K[2] : K[1]; });
    /* la del abuelo no dice nada: solo un fogón rayado con un clavo */
    if (e.abu) { P.area(17, 46, 15, 16, (x, y) => { const X = Math.abs(x - 24), Y = y - 46; return Y > 12 ? (Y === 13 ? K[4] : 0) : X < Math.min(5, Y * .7) && X > Math.min(5, Y * .7) - 2 ? K[4] : 0; }); } else P.area(6, 24, 37, 56, (x, y) => P.get(x, y) && vn(x / 6 + e.x, y / 6) > .74 ? '#5a6c58' : 0);
    if (fl) for (const [x, y, c] of [[16, 68, '#fff4e8'], [22, 65, '#ffd0d8'], [28, 69, '#fff4e8'], [34, 67, '#d8c0ff']]) { P.rect(x, y + 2, 1, 7, '#58784c'); P.bola(x, y, 3, 3, [c, c, c, '#a88898', '#3c2c3c'], { tex: 0 }); P.rect(x, y, 1, 1, '#f0b840'); }
  }); },
  cirio: (e, T) => { const f = OPTS.calm ? 0 : Math.floor(T / 130) % 4; return Tiles.fino('cirio' + f, 24, 40, P => { P.area(10, 68, 29, 11, (x, y) => y === 68 || y === 78 || x === 10 || x === 38 ? ORO4[4] : y < 71 ? ORO4[0] : x > 30 ? ORO4[3] : ORO4[1]); const C = ['#fff8e0', '#f0dcb0', '#c8a880', '#8c6c58', '#30202c']; for (const [x, y, h] of [[13, 50, 19], [21, 34, 35], [30, 44, 25]]) { P.area(x - 1, y, 8, h, (i, j) => i === x - 1 || i === x + 6 ? C[4] : i < x + 2 ? C[0] : i < x + 4 ? C[1] : C[2]); P.rect(x - 1, y + 2, 2, 5 + (x & 3), C[0]); P.area(x - 1, y - 13, 9, 13, (i, j) => { const t = (j - y + 13) / 13, w = Math.sin(t * 2.7) * 3.6, d = Math.abs(i - x - 2.5 - Math.sin(t * 5 + f * 1.6) * (1 - t) * 1.6); return d > w ? 0 : d < w * .4 && t > .45 ? '#ffffff' : d < w * .7 ? BRASA4[1] : BRASA4[2]; }); } }); },
  farol: (e, T) => { const on = !!G.flags[e.id], f = on && !OPTS.calm ? Math.floor(T / 140) % 4 : 0; return Tiles.fino('farol' + on + f, 24, 40, P => { const K = HIERRO4; P.area(15, 70, 19, 9, (x, y) => y === 70 || y === 78 || x === 15 || x === 33 ? K[4] : y < 73 ? K[0] : K[2]); P.area(21, 34, 7, 37, (x, y) => x === 21 || x === 27 ? K[4] : x < 24 ? K[0] : K[2]); P.area(11, 8, 27, 28, (x, y) => { const d = Math.abs(x - 24), w = y < 14 ? (y - 7) * 1.8 : y > 31 ? 13 - (y - 31) * 1.4 : 13; if (d > w) return 0; if (d > w - 1.6 || y === 14 || y === 31) return K[4]; if (y < 14) return K[x < 24 ? 0 : 2]; if (y > 31) return K[2]; if (d > w - 4 || d < 1) return K[1]; if (!on) return '#1c1828'; const v = vn(x / 4 + f, y / 5 - f * .8); return d < 4 && y > 19 ? '#ffffff' : v > .5 ? BRASA4[1] : BRASA4[2]; }); P.area(20, 2, 9, 7, (x, y) => { const q = Math.hypot(x - 24, y - 5); return q < 4 && q > 2 ? K[1] : 0; }); }); },
  fuelle: (e, T) => { const on = !G.flags[e.id], f = on && !OPTS.calm ? [0, 1, 2, 3, 2, 1][Math.floor(T / 170) % 6] : on ? 1 : 4; return Tiles.fino('fuelle' + on + f, 24, 40, P => { const C = ['#d89868', '#b07048', '#7c4c38', '#503230', '#20141a'], h = 30 - f * 6; P.area(5, 70, 39, 9, (x, y) => y === 70 || y === 78 || x === 5 || x === 43 ? C[4] : y < 73 ? C[0] : C[2]); P.area(8, 70 - h, 33, h, (x, y) => { const q = (y - 70 + h) % 7, in_ = q > 2 && q < 6 ? 2 : 0; return x < 8 + in_ || x > 40 - in_ ? 0 : x === 8 + in_ || x === 40 - in_ ? C[4] : q === 6 ? C[4] : q < 2 ? C[1] : x > 32 ? C[3] : C[2]; }); P.area(5, 62 - h, 39, 9, (x, y) => y === 62 - h || y === 70 - h || x === 5 || x === 43 ? C[4] : y < 65 - h ? C[0] : C[1]); P.area(18, 54 - h, 13, 9, (x, y) => x === 18 || x === 30 || y === 54 - h ? ORO4[4] : ORO4[x < 23 ? 0 : 1]); P.rect(41, 72, 7, 5, HIERRO4[1]); if (on && f > 1) for (let i = 0; i < 5; i++) P.rect(43 + (i % 3), 60 + i * 2, 2, 1, BRASA4[i % 3]); }); },
  fulgor: (e, T) => { const f = OPTS.calm ? 0 : Math.floor(T / 120) % 6; return Tiles.fino('fulgor' + f, 24, 40, P => P.area(5, 2, 39, 78, (x, y) => { const d = Math.abs(x - 24) / 19, v = vn(x / 4 + f * .7, y / 16 + f * .4), b = .55 + v * .5; if (d > b) return 0; return d < b * .45 ? '#ffffff' : d < b * .7 ? '#fffbe0' : d < b * .88 ? '#ffe898' : (x + y + f) & 1 ? '#f0b850' : 0; })); },
  chatarra: () => Tiles.fino('chatarra', 24, 40, P => { const K = HIERRO4; for (let i = 0; i < 15; i++) { const x = 6 + rn(i, 2) * 34, y = 40 + rn(i, 5) * 34, a = rn(i, 9) * 3.1, l = 11 + rn(i, 4) * 9, c = Math.cos(a) * l, s = Math.sin(a) * l * .8; P.line(x - c, y - s, x + c, Math.min(77, y + s), K[4], 5); P.line(x - c, y - s, x + c, Math.min(77, y + s), i % 3 ? K[2] : K[1], 3); P.line(x - c, y - s - 1, x + c, Math.min(76, y + s - 1), i % 4 ? K[1] : K[0], 1); } P.area(3, 24, 42, 56, (x, y) => P.get(x, y) && vn(x / 5, y / 4) > .66 ? '#a05838' : 0); P.bola(24, 62, 8, 7, K, { tex: .3 }); P.rect(20, 61, 3, 2, '#1c161e'); P.rect(26, 61, 3, 2, '#1c161e'); }),
  pedestal: (e, T) => { const on = !!G.flags.orbes_puestos, f = on && !OPTS.calm ? Math.floor(T / 180) % 4 : 0; return Tiles.fino('pedestal' + e.t + on + f, 24, 40, P => { const K = LOSA4, R = TYPES[e.t].r; P.area(10, 70, 29, 9, (x, y) => y === 70 || y === 78 || x === 10 || x === 38 ? K[4] : y < 73 ? K[0] : K[2]); P.area(15, 48, 19, 23, (x, y) => x === 15 || x === 33 ? K[4] : x < 20 ? K[0] : x < 28 ? K[1] : K[3]); P.area(11, 42, 27, 7, (x, y) => y === 42 || y === 48 || x === 11 || x === 37 ? K[4] : y < 45 ? K[0] : K[2]); P.area(20, 54, 9, 9, (x, y) => Math.abs(x - 24) + Math.abs(y - 58) < 5 ? R[on ? 1 : 3] : 0); if (on) { P.bola(24, 28 - (f & 2 ? 1 : 0), 10, 10, [R[0], R[1], R[2], R[3], R[4] || R[3]], { cel: 5, tex: .1, rough: 0, lob: 0 }); P.rect(20, 22, 3, 2, '#ffffff'); } else P.area(17, 38, 15, 4, (x, y) => K[3]); }); }
});
Object.assign(LUCES, { cirio: [54, '#ffd898'], fulgor: [44, '#fff8d8'], chatarra: [18, '#d8a890'], lapida: [16, '#c8c0e0'], pedestal: [30, '#ffe8c0'], farol: [24, '#e0d0e8'] });

/* ---------- Mecanismos ---------- */
const LLAMA = 60;
Object.assign(USOS, {
  lapida: (W, e) => e.run ? e.run(W, e) : say(e.text),
  async cirio(W, e) { sfx('fuego'); Parts.burst('fuego', e.x * 16 + 8, e.y * 16, 16, 1); W.llama = LLAMA; if (!G.flags.sabe_llama) { G.flags.sabe_llama = 1; await say([`Prendes un cabo de vela en el cirio. Es una llama chiquita. Te va a durar ${LLAMA} pasos.`, 'Llévala a un farol antes de que se acabe. Si se apaga, vuelve al cirio por más.']); } },
  async farol(W, e) { const F = G.flags; if (F[e.id]) return say('El farol arde parejo. Ya no necesita a nadie.'); if (!(W.llama > 0)) return say('Un farol frío. Necesita una llama prestada. En las salas grandes hay cirios encendidos.'); F[e.id] = 1; W.llama = 0; sfx('luz'); Parts.burst('fuego', e.x * 16 + 8, e.y * 16, 30, 1.6); W.quake = 260; await wait(300); abreRejas(W); await say(tx(e.msg)); saveGame(true); },
  async pedestal(W, e) {
    const F = G.flags; if (F.orbes_puestos) return say(`El Orbe de ${TYPES[e.t].n}, en su sitio. Tibio.`); if (emblems() < 10) return say('Un pedestal vacío. Espera un orbe.'); if (await choose('Diez pedestales vacíos alrededor de una puerta sin cerradura. Los orbes te pesan en la bolsa, como si ya supieran.', ['Poner los diez orbes', 'Todavía no']) !== 0) return;
    for (const p of W.ents.filter(q => q.k === 'pedestal')) { sfx('luz'); Parts.burst(p.t, p.x * 16 + 8, p.y * 16, 24, 1.5); await wait(190); } F.orbes_puestos = 1; if (!OPTS.calm) W.quake = 700; sfx('door'); await wait(500); abreRejas(W); await say(['Los diez orbes flotan y se quedan quietos. No hay trueno, no hay voz.', 'Las rejas se abren como se abre la puerta de una casa: hacia adentro.']); saveGame(true);
  }
});
Object.assign(FIELD, {
  fulgor: { ok: () => 0, orbe: 'sombra', hint: 'Una luz tan fuerte que no deja ver qué hay detrás. Aunque cierres los ojos, duele. Solo una sombra que obedezca podría taparla.', ask: n => `¿Apagar el fulgor con ${n}?`, s: 'sombra', c: 'sombra' },
  chatarra: { ok: () => 0, orbe: 'forja', hint: 'Un montón de armas muertas, soldadas unas con otras. No hay por dónde jalar. Un fuego común no las junta ni las separa.', ask: n => `¿Fundir la chatarra con ${n}?`, s: 'forja', c: 'forja' }
});

/* ---------- CEMENTERIO DE LOS PORTADORES ---------- */
fragua('umbria', 'del Cementerio', ['umbria', 32, 10], L(4, 4, 4, 7), 'crispin'); fragua('ciudad', 'de la Ciudad', ['ciudad', 7, 13], L(3, 6, 0, 0), 'chabela');
/* epitafios: cada tumba dice algo; una sola no dice nada */
const EPITAFIOS = ['«Nerio, Portador. Doce armas. Ninguna lloró por él. Él sí por ellas».', '«Aquí yace Amparo la Zurda. Tenía razón».', '«Tres orbes. Casi cuatro».', '«Lope. Salió a las seis, para ganarle al calor».', '«Hermanas Duarte. Una sola tumba porque así lo pidieron».', '«Gran Portadora Irene. Le decían Gran. Ella decía que Irene».', '«No supimos su nombre. Supimos su caballo: Canela».', '«Fabián. Aprendió a pelear. No le dio tiempo de aprender a parar».', '«Una espada, un escudo y un perro. El perro murió primero, de viejo».', '«Ocho orbes. Le faltó dormir».', '«Julia. Aquí la dejamos, como pidió: mirando hacia la aldea».', '«Portador Remo. Si lees esto, riega».'];
(() => {
  const A = MAPS.aldea, NO = 'El camino viejo del cementerio. Tu abuela siempre dijo: «Ahí no se va sin cenar».'; A.road([[16, 22], [16, 27]]); for (const x of [16, 17]) A.E('warp', x, 27, { to: 'umbria', tx: x + 4, ty: 1, dir: 'down', edge: 1, need: 'umb1', closed: NO });
  const m = new MapB('umbria', 'Cementerio de los Portadores', 42, 36, 'umbria', 'g', { music: 'umbria' }); m.border('T', 2); m.road([[20, 0], [20, 18]]).road([[4, 18], [41, 18]]).road([[10, 18], [10, 10]]).road([[20, 18], [20, 31]]).road([[6, 31], [35, 31]]).road([[32, 18], [32, 10]]);
  for (const x of [20, 21]) m.E('warp', x, 0, { to: 'aldea', tx: x - 4, ty: 26, dir: 'up', edge: 1 }); for (const y of [18, 19]) m.E('warp', 41, y, { to: 'ciudad', tx: 1, ty: y, dir: 'right', edge: 1, need: 'orbe_sombra', closed: 'El camino del este se mete en una sombra que no es de nada. Mientras no se calme lo de la cripta, no hay paso.' });
  m.prop('mausoleo', 8, 4, 5, 5, { flag: 'abre_cripta' }).E('warp', 10, 8, { to: 'cripta', tx: 18, ty: 42, dir: 'up', door: 1, need: 'abre_cripta', closed: 'La puerta del mausoleo. Abajo, apenas, se ve una luz de farol que se aleja. Está cerrada con llave por dentro.' }).O(' ', 8, 9, 5, 2);
  m.prop('house', 30, 5, 5, 5, { dx: 2, roof: 'morado', icon: 'yunque' }).E('warp', 32, 9, { to: 'fragua_umbria', tx: 5, ty: 6, dir: 'up', door: 1 }).E('npc', 36, 11, { look: L(1, 5, 2, 4), dir: 'left', talk: 'mercader' });
  /* las tumbas, en hileras; la del abuelo es la última de la izquierda, junto a la barda */
  let n = 0; for (const [y, xs] of [[22, [5, 8, 11, 14, 17, 24, 27, 30]], [26, [5, 8, 11, 14, 17, 24, 27, 30]], [29, [5, 8, 11, 14, 27, 30, 33, 36]], [14, [5, 24, 27]]]) for (const x of xs) { const o = { text: EPITAFIOS[n % 12], v: n % 3 }; if (x === 5 && y === 29) Object.assign(o, { abu: 1, v: 0, id: 'tumba_abuelo', run: W => tumbaAbuelo(W) }); else if ([3, 9, 13, 18, 25].includes(n)) { const i = [3, 9, 13, 18, 25].indexOf(n) + 1; Object.assign(o, { flor: 'flor' + i, run: (W, e) => ponFlor(W, e) }); } m.E('lapida', x, y, o).O(' ', x, y + 1); n++; }
  m.O('H', 23, 3, 6, 5).O('H', 34, 21, 5, 7).O('H', 3, 11, 4, 2).O('H', 13, 3, 5, 6).O('J', 34, 13, 5, 4).O('H', 24, 10, 6, 3).O('L', 9, 10).O('L', 12, 10).O('L', 19, 21).O('L', 22, 21).O(' ', 20, 1, 2, 31);
  m.E('npc', 18, 16, { look: L(2, 1, 4, 7), dir: 'right', talk: 'remedios' }).E('npc', 7, 24, { look: L(0, 0, 4, 5), dir: 'down', talk: 'fidel' });
  m.E('trainer', 23, 7, { t: 'um1', dir: 'left', sight: 2 }).E('trainer', 13, 15, { t: 'um2', dir: 'left', sight: 2, when: aun('perdon_um2') }).E('trainer', 29, 16, { t: 'um3', dir: 'down', sight: 3 }).E('trainer', 23, 24, { t: 'um4', dir: 'left', sight: 2 });
  m.E('vein', 3, 4, { metal: 'mithril' }).E('vein', 38, 29, { metal: 'mithril' }).E('vein', 38, 12, { metal: 'mithril' }).E('chest', 38, 21, { loot: { kit3: 3, nucleo_sombra: 2 } }).E('chest', 3, 9, { loot: { mithril: 4, chispa: 1 } }).E('chest', 28, 3, { c: 'r', loot: { piedra_umbria: 1, drusa: 2 } }).E('chest', 18, 33, { loot: { sello_m: 2, aceite: 2 } });
  m.E('sign', 19, 12, { text: 'CEMENTERIO DE LOS PORTADORES\nOeste: el mausoleo. Este: la fragua y el camino a la Ciudad.\nSe ruega no traer armas. Ya sabemos que nadie hace caso.' }).O(' ', 18, 11, 2, 3); m.scatter('T', 3, 3, 36, 30, .035, 'g').scatter('f', 3, 3, 36, 30, .05, 'g'); addMap(m);
})();

/* ---------- CRIPTA UMBRÍA ---------- */
(() => {
  const m = gruta('cripta', 'Cripta Umbría', 38, 44, 'cripta', 'i', { music: 'cripta' }); m.road([[18, 43], [18, 41]], 2, 'k').O('#', 19, 43);
  abre(m, 10, 31, 18, 10); abre(m, 3, 28, 6, 13); abre(m, 29, 28, 6, 13); abre(m, 10, 16, 18, 11); abre(m, 3, 14, 6, 12); abre(m, 29, 14, 6, 12); abre(m, 10, 3, 18, 9); abre(m, 3, 3, 6, 8); abre(m, 30, 3, 5, 8);
  abre(m, 9, 36, 1, 1); abre(m, 28, 36, 1, 1); abre(m, 18, 27, 2, 4); abre(m, 9, 22, 1, 1); abre(m, 28, 22, 1, 1); abre(m, 18, 12, 2, 4); abre(m, 5, 11, 1, 3); abre(m, 32, 11, 1, 3);
  m.G('k', 18, 31, 2, 10).G('k', 18, 12, 2, 19).G('k', 17, 4, 4, 5);
  m.E('cirio', 14, 36).E('cirio', 23, 22);
  m.E('farol', 4, 29, { id: 'farol1', msg: 'El farol prende. Al este, una reja se abre despacio, como quien no quiere despertar a nadie.' }).E('farol', 33, 29, { id: 'farol2', msg: 'El segundo farol prende. La reja del centro se abre.' }).E('farol', 32, 4, { id: 'farol3', msg: 'El último farol prende. Al norte, muy lejos, alguien tose.' });
  m.E('gate', 28, 36, { id: 'reja_cr_e', cond: F_('farol1'), closed: 'Una reja negra. En el marco hay un farol dibujado, y una flecha que apunta al oeste.' });
  for (const x of [18, 19]) { m.E('gate', x, 29, { id: 'reja_cr_c' + x, cond: F_('farol2'), closed: 'Una reja negra. En el marco hay un farol dibujado, y una flecha que apunta al este.' }); m.E('gate', x, 13, { id: 'reja_cr_n' + x, cond: () => !!G.flags.farol3 && ganados('cr1', 'cr2', 'cr3', 'cr4')(), closed: 'La última reja. Pide tres faroles encendidos, y que ninguno de los cuatro que cuidan la cripta siga de pie.' }); }
  m.O('K', 10, 31).O('K', 27, 31).O('K', 10, 40).O('K', 27, 40).O('K', 13, 19).O('K', 24, 19).O('K', 13, 25).O('K', 24, 25).O('K', 12, 4).O('K', 25, 4).O('K', 12, 10).O('K', 25, 10).O('L', 17, 40).O('L', 20, 40).O('L', 17, 11).O('L', 20, 11);
  m.G('g', 22, 33, 4, 5).O('H', 22, 33, 4, 5).G('g', 3, 37, 4, 4).O('H', 3, 37, 4, 4).G('g', 31, 36, 4, 5).O('H', 31, 36, 4, 5).G('g', 11, 21, 4, 3).O('H', 11, 21, 4, 3).G('g', 3, 15, 3, 4).O('H', 3, 15, 3, 4);
  for (const [x, y, i] of [[7, 30, 1], [7, 33, 4], [31, 31, 7], [34, 33, 2], [7, 16, 6], [7, 19, 11], [31, 17, 0], [34, 19, 8]]) m.E('lapida', x, y, { text: EPITAFIOS[i], v: i % 3 });
  m.E('warp', 18, 43, { to: 'umbria', tx: 10, ty: 9, dir: 'down', edge: 1 });
  m.E('trainer', 7, 36, { t: 'cr1', dir: 'right', sight: 3 }).E('trainer', 30, 34, { t: 'cr2', dir: 'down', sight: 3 }).E('trainer', 7, 23, { t: 'cr3', dir: 'up', sight: 2 }).E('trainer', 31, 21, { t: 'cr4', dir: 'down', sight: 2 }).E('trainer', 5, 4, { t: 'sinnombre', dir: 'down', sight: 0 }).E('trainer', 18, 4, { t: 'tomas', dir: 'down', sight: 0, when: aun('fin') });
  const D = (i, zona, l) => m.E('escena', zona[0], zona[1], { id: 'tomas' + i, zona, run: () => say(l) });
  D(1, [18, 37, 2, 1], ['En el suelo hay huellas de pantuflas. Tomás bajó en pantuflas.', 'Junto a la pared, una lista escrita con lápiz: «Farol. Cobija. Pan para él, por si tiene hambre».']); D(2, [18, 24, 2, 1], ['Otra hoja de la lista, tachada casi toda:', '«Preguntarle si le dolió. Decirle que cuidé al niño. Decirle que yo quería ser como él. Decirle que ya no estoy enojado».']);
  m.E('vein', 3, 31, { metal: 'mithril' }).E('vein', 34, 24, { metal: 'mithril' }).E('chest', 34, 28, { loot: { kit3: 2, aceite: 2 } }).E('chest', 3, 25, { loot: { nucleo_sombra: 3, mithril: 3 } }).E('chest', 8, 3, { c: 'r', loot: { piedra_umbria: 1, piedra_abisal: 1, drusa: 1 } }).E('chest', 27, 3, { loot: { kit3: 3, chispa: 2 } });
  addMap(m);
})();

/* ---------- CIUDAD FORJA ---------- */
const fuelles = () => cuantos('fuelle1', 'fuelle2', 'fuelle3');
(() => {
  const m = new MapB('ciudad', 'Ciudad Forja', 48, 40, 'ciudad', 'g', { music: 'ciudad' }); m.entra = () => { if (fuelles() === 3 && G.flags.t_jimena) G.flags.abre_fundicion = 1; }; m.O('#', 0, 0, 48, 40); abre(m, 3, 5, 42, 31);
  m.road([[0, 18], [47, 18]]).road([[23, 9], [23, 33]]).road([[7, 13], [7, 18]]).road([[7, 31], [41, 31]]).road([[36, 18], [36, 31]]).road([[10, 18], [10, 31]]);
  for (const y of [18, 19]) m.E('warp', 0, y, { to: 'umbria', tx: 40, ty: y, dir: 'left', edge: 1 }).E('warp', 47, y, { to: 'primera', tx: y - 4, ty: 38, dir: 'up', edge: 1, need: 'orbe_forja', closed: 'El camino del este baja hacia un resplandor. El aire tiembla. Mientras la Fundición siga soplando, es como querer entrar a un horno.' });
  m.prop('altohorno', 20, 3, 7, 6, { flag: 'abre_fundicion' }).E('warp', 23, 8, { to: 'fundicion', tx: 20, ty: 42, dir: 'up', door: 1, need: 'abre_fundicion', closed: 'La compuerta de la Fundición. El aire de los fuelles la tiene apretada por dentro. Y en la ciudad hay alguien que todavía no te deja pasar.' }).O(' ', 20, 9, 7, 2);
  m.prop('house', 5, 8, 5, 5, { dx: 2, roof: 'rojo', icon: 'yunque' }).E('warp', 7, 12, { to: 'fragua_ciudad', tx: 5, ty: 6, dir: 'up', door: 1 });
  for (const [x, y, r] of [[13, 7, 'morado'], [30, 7, 'rojo'], [38, 7, 'morado'], [13, 23, 'rojo'], [27, 23, 'morado']]) m.prop('house', x, y, 5, 5, { dx: 2, roof: r }).O(' ', x, y + 5, 5, 2);
  m.prop('posada', 38, 22, 7, 5, { flag: 'fin' }).O(' ', 38, 27, 7, 3).road([[38, 28], [43, 28]], 2);
  const fu = (x, y, i) => m.E('palanca', x, y, { dib: 'fuelle', id: 'fuelle' + i, msg: () => { m.entra(); const n = fuelles(); return n === 3 ? 'El último fuelle suelta el aire, larguísimo, como quien llega a su casa. En las calles los martillos se callan uno por uno. Alguien empieza a roncar.' : `Le quitas el seguro y el fuelle se desinfla. Un martillo, en alguna parte, pierde el ritmo. Van ${n} de tres.`; } }); fu(4, 33, 1); fu(43, 15, 2); fu(20, 28, 3);
  m.O('H', 3, 21, 5, 8).O('H', 29, 32, 9, 3).O('H', 18, 12, 4, 5).O('H', 38, 32, 6, 3).O('J', 11, 33, 8, 2).O('H', 27, 12, 8, 4).O('L', 22, 11).O('L', 25, 11).O('L', 22, 17).O('L', 25, 17).O('L', 22, 20).O('L', 25, 20).O('L', 35, 21).O('L', 12, 21).O(' ', 23, 9, 2, 26);
  m.E('npc', 12, 16, { look: L(1, 1, 0, 2), dir: 'down', talk: 'dominga' }).E('npc', 26, 21, { look: L(4, 0, 1, 1), dir: 'down', talk: 'nico', wander: 1 }).E('npc', 20, 21, { look: L(1, 3, 1, 5), dir: 'right', talk: 'inara9' }).E('npc', 29, 30, { look: L(1, 2, 0, 4), dir: 'down', talk: 'ulises3' }).E('npc', 9, 15, { look: L(2, 6, 4, 4), dir: 'left', talk: 'mercader' });
  /* vecinos que martillan dormidos y, apagados los fuelles, por fin duermen */
  for (const [i, x, y, l] of [[1, 15, 14, L(3, 2, 1, 5)], [2, 33, 14, L(0, 1, 3, 2)], [3, 31, 21, L(2, 4, 0, 4)]]) m.E('npc', x, y, { id: 'obrero' + i, look: l, dir: 'down', talk: 'obrero', when: () => fuelles() < 3 }).E('npc', x, y, { id: 'dormido' + i, look: { ...l, dor: 1 }, duerme: 1, dir: 'down', talk: 'roncan', when: () => fuelles() === 3 && !G.flags.fin });
  m.E('trainer', 15, 20, { t: 'ci1', dir: 'up', sight: 2 }).E('trainer', 7, 30, { t: 'ci2', dir: 'left', sight: 3 }).E('trainer', 40, 17, { t: 'ci3', dir: 'down', sight: 2, when: aun('perdon_ci3') }).E('trainer', 22, 27, { t: 'ci4', dir: 'right', sight: 2 }).E('trainer', 33, 17, { t: 'ci5', dir: 'down', sight: 2 }).E('trainer', 43, 33, { t: 'capataz', dir: 'left', sight: 0 }).E('trainer', 41, 27, { t: 'jimena', dir: 'down', sight: 0 }).E('npc', 42, 27, { id: 'jimena_fin', look: L(3, 3, 3, 2, 6), dir: 'down', talk: 'jimena', when: F_('fin') });
  m.E('fiera', 5, 6, { id: 'fi_mia', arma: ['arco', 'sombra', 82, { nick: 'Paciencia', relic: 1, br: 'umbria' }], when: () => Misiones.st('caza9') === 1 && !G.flags.fi_mia }).O(' ', 4, 6, 3, 2);
  for (const [i, x, y, t] of [[1, 31, 34, 'Un lonche envuelto en un trapo a cuadros. Dice «Papá».'], [2, 12, 29, 'Un lonche en una lata. Dice «Papá», con una A al revés.'], [3, 44, 20, 'Un lonche con una flor encima. La flor ya se secó. Dice «Papá».']]) m.E('brillo', x, y, { id: 'lonche' + i, when: () => Misiones.st('lonches') === 1 && !G.flags['lonche' + i], text: t }).O(' ', x, y);
  m.E('vein', 3, 7, { metal: 'mithril' }).E('vein', 44, 10, { metal: 'mithril' }).E('vein', 3, 35, { metal: 'mithril' }).E('vein', 27, 35, { metal: 'mithril' }).E('chest', 44, 6, { loot: { kit3: 3, mithril: 3 } }).E('chest', 19, 34, { loot: { sello_m: 3, aceite: 2 } }).E('chest', 28, 5, { c: 'r', loot: { piedra_solar: 1, drusa: 3 } }).E('chest', 3, 29, { loot: { chispa: 2, kit3: 2 } });
  m.E('sign', 2, 17, { text: 'CIUDAD FORJA\nTurno de día: todos. Turno de noche: todos.\nNo se permite bostezar.' }).O('#', 2, 16); m.O(' ', 3, 17, 1, 1).scatter('r', 4, 5, 40, 30, .02, 'g'); addMap(m);
})();

/* ---------- LA FUNDICIÓN ---------- */
(() => {
  const m = gruta('fundicion', 'La Fundición', 42, 44, 'ciudad', 'i', { music: 'ciudad' }); m.road([[20, 43], [20, 40]], 2, 'k').O('#', 21, 43); m.cintas = {}; const B = (x, y, w, h, d) => { abre(m, x, y, w, h); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.cintas[i + ',' + j] = d; };
  abre(m, 12, 32, 18, 8); abre(m, 3, 30, 5, 10); abre(m, 34, 30, 5, 10); abre(m, 12, 14, 18, 8); abre(m, 3, 11, 5, 11); abre(m, 34, 11, 5, 11); abre(m, 12, 3, 18, 7); abre(m, 20, 10, 2, 4);
  B(8, 36, 4, 1, 'left'); B(30, 36, 4, 1, 'left'); B(20, 22, 2, 10, 'down'); B(8, 18, 4, 1, 'right'); B(30, 18, 4, 1, 'right');
  const I = (x, y) => m.E('inter', x, y, { cir: 'cir_bandas', msg: 'Algo truena debajo del piso. Todas las bandas de la Fundición cambian de lado al mismo tiempo.' }); I(15, 34); I(4, 32); I(37, 32); I(15, 16); I(4, 13); I(37, 13);
  for (const x of [20, 21]) m.E('gate', x, 12, { id: 'reja_fo' + x, cond: ganados('fo1', 'fo2', 'fo3', 'fo4'), closed: 'Una compuerta con cuatro cadenas. Cada cadena baja a una sala distinta, y en cada sala hay alguien jalando.' });
  m.G('k', 20, 32, 2, 9).G('k', 20, 10, 2, 12).G('k', 19, 4, 4, 5).O('K', 12, 32).O('K', 29, 32).O('K', 12, 39).O('K', 29, 39).O('K', 12, 14).O('K', 29, 14).O('K', 12, 21).O('K', 29, 21).O('K', 14, 4).O('K', 27, 4).O('K', 14, 9).O('K', 27, 9).O('L', 19, 39).O('L', 22, 39).O('L', 19, 9).O('L', 22, 9); m.G('l', 12, 5, 1, 4).G('l', 29, 5, 1, 4).G('l', 16, 17, 2, 2).G('l', 25, 17, 2, 2);
  m.G('g', 24, 34, 4, 4).O('H', 24, 34, 4, 4).G('g', 3, 36, 3, 4).O('H', 3, 36, 3, 4).G('g', 36, 35, 3, 4).O('H', 36, 35, 3, 4).G('g', 3, 15, 3, 3).O('H', 3, 15, 3, 3).G('g', 36, 16, 3, 4).O('H', 36, 16, 3, 4).G('g', 23, 19, 5, 2).O('H', 23, 19, 5, 2);
  m.E('warp', 20, 43, { to: 'ciudad', tx: 23, ty: 9, dir: 'down', edge: 1 });
  m.E('trainer', 6, 33, { t: 'fo1', dir: 'down', sight: 3 }).E('trainer', 35, 33, { t: 'fo2', dir: 'down', sight: 3 }).E('trainer', 6, 15, { t: 'fo3', dir: 'down', sight: 3 }).E('trainer', 35, 15, { t: 'fo4', dir: 'down', sight: 3 }).E('trainer', 20, 4, { t: 'brasa', dir: 'down', sight: 0, when: aun('fin') });
  m.E('soporte', 17, 4, { text: 'Un gancho vacío, a la altura de una niña. Debajo alguien rayó: «Brasa, 9 años. Delantal nuevo».' });
  m.E('vein', 3, 39, { metal: 'mithril' }).E('vein', 38, 21, { metal: 'mithril' }).E('chest', 38, 39, { loot: { kit3: 3, aceite: 2 } }).E('chest', 3, 21, { loot: { mithril: 5, sello_m: 2 } }).E('chest', 38, 11, { c: 'r', loot: { piedra_solar: 1, piedra_tormenta: 1, drusa: 2 } }).E('chest', 3, 11, { loot: { drusa: 2, chispa: 2 } }).E('chest', 16, 3, { loot: { kit3: 3, chispa: 2 } });
  addMap(m);
})();

/* ---------- LA PRIMERA FRAGUA ---------- */
(() => {
  const m = gruta('primera', 'La Primera Fragua', 30, 40, 'primera', 'i', { music: 'primera' }); m.road([[14, 39], [14, 37]], 2, 'k'); abre(m, 6, 25, 18, 13); abre(m, 14, 21, 2, 4); abre(m, 5, 3, 20, 15); abre(m, 14, 18, 2, 3);
  m.G('k', 14, 25, 2, 13).G('k', 14, 9, 2, 16).G('g', 7, 32, 5, 5).O('H', 7, 32, 5, 5).G('g', 18, 32, 5, 5).O('H', 18, 32, 5, 5).G('l', 5, 4, 2, 12).G('l', 23, 4, 2, 12).O('K', 8, 4).O('K', 21, 4).O('K', 8, 16).O('K', 21, 16).O('K', 6, 25).O('K', 23, 25).O('L', 13, 37).O('L', 16, 37).O('L', 11, 4).O('L', 18, 4);
  for (const x of [14, 15]) m.E('warp', x, 39, { to: 'ciudad', tx: 46, ty: x + 4, dir: 'left', edge: 1 }).E('gate', x, 21, { id: 'reja_pr' + x, cond: () => !!(G.flags.orbes_puestos && G.flags.kael_primera), closed: 'Una puerta doble, de fierro negro, sin cerradura. A los lados hay diez pedestales.' });
  TYPE_IDS.forEach((t, i) => m.E('pedestal', i < 5 ? 13 - i - (i > 2 ? 1 : 0) : 11 + i - (i > 7 ? -1 : 0), i % 5 < 3 ? 25 : 27, { t }));
  m.E('npc', 14, 30, { id: 'kael_caido4', look: { ...KAEL, cape: 1, dor: 1 }, caido: 1, duerme: 1, dir: 'down', talk: 'kael_primera', when: aun('kael_primera') }).E('npc', 16, 29, { id: 'kael_pie', look: KAEL, dir: 'up', talk: 'kael_listo', when: () => !!G.flags.kael_primera && !G.flags.fin });
  m.E('anvil', 9, 29, { anvil: 'primera' }).E('sign', 12, 36, { text: 'No hay letrero. Hay una marca en la piedra, a la altura de la mano, gastada por mil años de apoyarse ahí antes de entrar.' });
  m.E('trainer', 14, 7, { t: 'vhorr', dir: 'down', sight: 0, when: () => !G.flags.t_vhorr || !!G.flags.fin }).E('escena', 14, 12, { id: 'esc_fin', zona: [0, 0, 30, 40], si: () => !!G.flags.t_vhorr && !G.flags.fin, run: W => ending(W) });
  m.E('chest', 23, 29, { loot: { kit3: 5, chispa: 3 } }).E('vein', 6, 30, { metal: 'mithril' }); addMap(m);
})();

/* ---------- LO QUE ZAAH ESCONDIÓ, TERCERA PARTE: fulgores y chatarra ---------- */
const SECRETOS3 = ['sec11', 'sec12', 'sec13', 'sec14'];
{
  const T = MAPS.templo, C = MAPS.capilla, V = MAPS.vendaval, O = MAPS.torre, cof = (m, x, y, id, o) => m.E('chest', x, y, { id, c: 'r', ...o });
  abre(T, 28, 4, 5, 5); abre(T, 26, 6, 2, 1); T.E('fulgor', 26, 6, { id: 'ful_templo' }); cof(T, 31, 6, 'sec11', { weapon: ['mazo', 'agua', 82, { nick: 'Marea Quieta', relic: 1, br: 'abisal' }] });
  abre(C, 29, 4, 4, 5); abre(C, 27, 6, 2, 1); C.E('fulgor', 27, 6, { id: 'ful_capilla' }); cof(C, 31, 6, 'sec12', { weapon: ['escudo', 'sombra', 82, { nick: 'Eclipse', relic: 1, br: 'astral' }] });
  abre(V, 23, 5, 5, 5); abre(V, 22, 7, 1, 1); V.E('chatarra', 22, 7, { id: 'cha_vendaval' }); cof(V, 26, 7, 'sec13', { weapon: ['arco', 'forja', 84, { nick: 'Flecha Cero', relic: 1, br: 'tormenta' }] });
  abre(O, 3, 5, 5, 5); abre(O, 8, 7, 1, 1); O.E('chatarra', 8, 7, { id: 'cha_torre' }); cof(O, 5, 7, 'sec14', { weapon: ['dagas', 'forja', 84, { nick: 'Dos Clavos', relic: 1, br: 'umbria' }] });
}

Object.assign(WILD, {
  umbria: { lv: [66, 69], f: { guadana: 16, katana: 15, dagas: 14, baston: 13, arco: 12, espada: 11, hacha: 10, lanza: 9 }, t: { sombra: 36, natura: 16, hielo: 14, viento: 12, luz: 12, tierra: 10 } },
  cripta: { lv: [70, 73], f: { guadana: 16, escudo: 14, baston: 14, katana: 13, mandoble: 12, dagas: 12, guanteletes: 10, lanza: 9 }, t: { sombra: 46, hielo: 18, tierra: 14, luz: 12, natura: 10 } },
  ciudad: { lv: [74, 77], f: { mazo: 18, hacha: 15, guanteletes: 14, mandoble: 13, escudo: 12, lanza: 10, espada: 10, arco: 8 }, t: { forja: 36, fuego: 24, rayo: 14, tierra: 14, sombra: 12 } },
  fundicion: { lv: [78, 81], f: { mazo: 20, mandoble: 15, hacha: 14, guanteletes: 14, escudo: 13, espada: 12, lanza: 12 }, t: { forja: 46, fuego: 28, tierra: 14, rayo: 12 } },
  primera: { lv: [83, 87], f: Object.fromEntries(FAM_IDS.map(f => [f, 10])), t: Object.fromEntries(TYPE_IDS.map(t => [t, 10])) }
});
Object.assign(EN, { cripta: 'umbria', fragua_umbria: 'umbria', fundicion: 'ciudad', fragua_ciudad: 'ciudad' });
Object.assign(REG, { umbria: [.67, .77, 'Cementerio de los Portadores'], ciudad: [.68, .4, 'Ciudad Forja'], primera: [.5, .4, 'La Primera Fragua'] }); Object.assign(CERRADA, { umbria: 'umb1', ciudad: 'orbe_sombra', primera: 'orbe_forja' });
REG_LINK.push(['aldea', 'umbria', 'umb1'], ['umbria', 'ciudad', 'orbe_sombra'], ['ciudad', 'primera', 'orbe_forja']);
