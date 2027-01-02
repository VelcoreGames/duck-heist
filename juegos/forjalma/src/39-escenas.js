/* ============================================================
   MÓDULO 39 · ESCENAS: la historia en grande.
   Una lámina a pantalla completa con las mismas figuras de los
   duelos; el diálogo corre encima. Cada lámina tiene etapas: go(n)
   pasa a la siguiente y k va de 0 a 1 mientras cambia.
   ============================================================ */
class CineScene {
  constructor(o) { this.o = o; this.t = 0; this.e = 0; this.et = 0; this.A = []; this.cx2 = null; Fondos.pide(o.bg); o.ini?.(this); for (const a of this.A) a.L.prepara(a.u || 1.3); }
  get k() { const t = Math.min(1, this.et / (this.o.ms || 1100)); return t * t * (3 - 2 * t); }
  go(n) { this.e = n; this.et = 0; this.o.al?.(this, n); }
  actor(look, W, o = {}) { const a = { L: new Luchador(look, o.s ?? 1, !!o.atras), W: [W?.[0] || null, W?.[1] || null], ...o }; if (o.p != null) a.L.p = o.p; this.A.push(a); return a; }
  update(dt) { this.t += dt; this.et += dt; Parts.update(dt); for (const a of this.A) a.L.update(dt, a.W); this.o.mueve?.(this, dt); }
  key() { } tap() { }
  /* pinta a alguien con los pies en (x, y), en fracciones de la pantalla; negro: qué tan a contraluz está */
  pon(cx, a, { x = a.x, y = a.y, u = a.u, vis = 1, negro = 0, tinta = '#0a0710', arma = 1 } = {}) {
    const W = View.W, H = View.H, D = a.W.map(w => w && { vis: arma, sc: 1, ox: 0, oy: 0, rot: 0, blink: this.t }), X = Math.round(x * W), Y = Math.round(y * H), U = u * (a.L.l.alto || 1); a.L.vis = vis;
    if (!negro) return void a.L.dibuja(cx, X, Y, U, a.W, D); const q = this.q && this.q.width === W * 2 && this.q.height === H * 2 ? this.q : this.q = mk(W * 2, H * 2), c = q.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W * 2, H * 2); c.imageSmoothingEnabled = false; c.scale(2, 2); a.L.dibuja(c, X, Y, U, a.W, D); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = negro; c.fillStyle = tinta; c.fillRect(0, 0, W * 2, H * 2); cx.drawImage(q, 0, 0, W, H);
  }
  luz(cx, col, x, y, r, a = .5) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a * (OPTS.calm ? 1 : .92 + Math.sin(this.t / 240 + x * 9) * .08); const q = r * View.H; cx.drawImage(resplandor(col, 60), x * View.W - q, y * View.H - q, q * 2, q * 2); cx.restore(); }
  /* columna de luz que baja del cielo */
  rayo(cx, col, x, y, w, a) { if (a <= 0) return; const W = View.W, H = View.H, X = x * W, n = 14; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = col; for (let i = 0; i < n; i++) { const q = (i + 1) / n; cx.globalAlpha = a * .055; cx.beginPath(); cx.moveTo(X - w * W * .34 * q, 0); cx.lineTo(X + w * W * .34 * q, 0); cx.lineTo(X + w * W * .5 * q, y * H); cx.lineTo(X - w * W * .5 * q, y * H); cx.fill(); } cx.restore(); }
  draw(cx) {
    const W = View.W, H = View.H, o = this.o, im = Fondos.pon(o.bg, W * 2, H * 2, W, Math.round(H * (o.suelo || .72)) * 2, 296, 188) || battleBg(o.bg, W, H), z = 1.06 + (OPTS.calm ? 0 : Math.min(.1, this.t / 130000)); box(0, 0, W, H, '#07060a'); cx.drawImage(im, -(z - 1) * W / 2, -(z - 1) * H / 2, W * z, H * z);
    if (o.noche) { cx.save(); cx.globalCompositeOperation = 'multiply'; cx.fillStyle = o.noche; cx.fillRect(0, 0, W, H); cx.restore(); } o.pinta(this, cx, W, H); Parts.draw(cx);
    cx.drawImage(Tiles.get(`orilla${W}_${H}`, W, H, c => { const g = c.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, Math.max(W, H) * .66); g.addColorStop(0, 'rgba(6,4,10,0)'); g.addColorStop(1, 'rgba(6,4,10,.7)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }), 0, 0);
    const b = Math.round(H * .065); box(0, 0, W, b, '#07060a'); box(0, H - b, W, b, '#07060a');
  }
}
/* corre una lámina: los números cambian de etapa, los textos se dicen, las funciones se esperan */
async function cine(o, pasos, quien, sale = true) {
  await fadeOut(320); Parts.l = []; const T = new CineScene(o); run(T); await fadeIn(480);
  for (const p of pasos) { if (typeof p === 'number') { T.go(p); await wait(o.pausa ?? 700); } else if (typeof p === 'function') await p(T); else if (p && p.quien) await say(p.di, p.quien); else if (p && p.length) await say(p, quien); }
  await fadeOut(360); Parts.l = []; T.done(); if (sale) await fadeIn(420);
}
const arriba = T => View.portrait ? .6 : .74;                                        // dónde pisan, para que el diálogo no tape a nadie
const talla = (k = 1) => clamp(View.H * (View.portrait ? .36 : .6) / 108, .8, 1.7) * k;
const portador = (T, o = {}) => T.actor(G.look, empunadas(G.arsenal, G.manos), { s: 0, atras: true, x: View.portrait ? .26 : .25, y: arriba() + .15, u: talla(1.22), ...o });
const armaDe = (tr, i = 0) => { const p = tr.party[i]; return p && { ...mkWeapon(p[0], p[1], 60, { iv: 1, ...p[3] }), st: 2 }; };

/* ---------- Un Corrompido importante te espera, y cae ---------- */
const frente = (W, tr) => ({
  bg: W.map.bg || W.map.biome, noche: '#9c90a4', ini(T) { const a = tr.party.length - 1, u = armaDe(tr, a), v = tr.n_ > 1 ? armaDe(tr, a - 1) : null; T.r = T.actor(tr.look, caben(u, v) ? acomoda(u, v) : [u, null], { x: View.portrait ? .66 : .64, y: arriba(), u: talla(tr.gran || 1) }); T.h = portador(T); T.c = TYPES[tr.orbe || tr.party[a][1]].r; },
  pinta(T, cx) { T.luz(cx, T.c[2], T.r.x, T.r.y - .3, .62, .55); T.luz(cx, '#c02030', T.r.x, T.r.y - .1, .3, .28); T.pon(cx, T.r, { negro: .32 * (1 - T.k) }); T.pon(cx, T.h, { negro: .62 }); if (!OPTS.calm && Math.random() < .2) Parts.add({ x: Math.random() * View.W, y: View.H, vx: 8 - Math.random() * 16, vy: -14 - Math.random() * 22, d: 3400, r: T.c, s: 1 }); }
});
const caida = (W, tr) => ({
  bg: W.map.bg || W.map.biome, noche: '#7c7494', ini(T) { const a = tr.party.length - 1; T.r = T.actor({ ...tr.look, dor: 1 }, [armaDe(tr, a), null], { x: View.portrait ? .6 : .6, y: arriba(), u: talla(1.06), p: P_.rodilla }); T.h = portador(T, { W: [null, null], x: View.portrait ? .2 : .2 }); T.c = TYPES[tr.orbe || tr.party[a][1]].r; },
  al(T, n) { if (n === 1) { T.w = T.r.W[0]; T.r.W = [null, null]; sfx('luz'); } },
  pinta(T, cx, W, H) {
    const k = T.e ? T.k : 0, x = T.r.x, y = T.r.y; T.luz(cx, '#b01828', x, y - .2, .5, .5 * (1 - k)); T.rayo(cx, '#fff0c8', x, y, .34, k); T.luz(cx, '#ffe2a0', x, y - .05, .5, .5 * k); T.pon(cx, T.r, { negro: .5 * (1 - k), tinta: '#1c0610' });
    /* su arma queda clavada a un lado */
    if (T.w) { const im = weaponSprite(T.w, 96), s = H * .36; cx.save(); cx.globalAlpha = k; cx.translate(x * W + s * .78, y * H - s * .3); cx.rotate(Math.PI * .8); cx.drawImage(im, -s / 2, -s / 2, s, s); cx.restore(); }
    if (tr.orbe && T.e) { const ox = x - .15 * k, oy = y - .26 - .22 * k, s = Math.round(16 + 20 * k); T.luz(cx, T.c[1], ox, oy, .2 + .1 * k, .8 * k); cx.globalAlpha = k; cx.drawImage(orbeIcon(tr.orbe), Math.round(ox * W - s / 2), Math.round(oy * H - s / 2), s, s); cx.globalAlpha = 1; }
    T.pon(cx, T.h, { negro: .7 }); if (T.e && !OPTS.calm && Math.random() < .5) Parts.add({ x: x * W + (Math.random() - .5) * H * .5, y: y * H, vx: 4 - Math.random() * 8, vy: -16 - Math.random() * 26, d: 2600, r: ['#ffffff', '#fff4d0', '#ffe0a0', '#e8b060', '#a87038'], s: 1 });
  }
});
/* ---------- Vhorr habla desde lejos: cada orbe lo acerca ---------- */
const sombraVhorr = t => ({
  bg: 'primera', noche: '#8c4448', ms: 2600, pausa: 900, ini(T) { const n = emblems(); T.v = T.actor(VHORR[Math.min(4, Math.floor(n / 2.2))], n > 3 ? [{ ...mkWeapon('mazo', 'forja', 80, { iv: 1 }), st: 2 }, null] : null, { x: .5, y: .82 + n * .012, u: talla(.5 + n * .075) }); T.n = n; },
  pinta(T, cx, W, H) {
    const k = T.k, v = T.v, hy = v.y - v.u * 104 / H; T.luz(cx, '#ff6a28', .5, v.y - .3, .5 + T.n * .03, .75); T.luz(cx, '#ffb050', .5, v.y, .4, .5); T.pon(cx, v, { negro: .97 });
    /* lo único que se le distingue son los ojos */
    const s = Math.max(1, Math.round(v.u * 2)), a = clamp((T.t - 700) / 900, 0, 1) * (T.t % 4200 < 130 ? 0 : 1); cx.globalAlpha = a; for (const q of [-4, 1]) { box(Math.round(W * .5 + (q - 2) * v.u), Math.round(hy * H + 17 * v.u), s, s, '#ffd0a0'); } cx.globalAlpha = 1; T.luz(cx, '#ff3020', .5, hy + 18 * v.u / H, .09, a * .8);
    for (let i = 0; i < T.n; i++) { const g = (i - (T.n - 1) / 2) * .078, y = .17 + Math.abs(g) * .22 + (OPTS.calm ? 0 : Math.sin(T.t / 700 + i) * .006), s = TYPE_IDS[i] === t ? 22 : 16; cx.globalAlpha = .9 * k; cx.drawImage(orbeIcon(ORDEN_ORBES[i]), Math.round((.5 + g) * W - s / 2), Math.round(y * H), s, s); } cx.globalAlpha = 1;
    if (!OPTS.calm && Math.random() < .5) Parts.add({ x: Math.random() * W, y: H, vx: 10 - Math.random() * 20, vy: -24 - Math.random() * 40, d: 3000, r: TYPES.fuego.r, s: 1 });
  }
});
const ORDEN_ORBES = ['viento', 'natura', 'agua', 'fuego', 'tierra', 'hielo', 'rayo', 'luz', 'sombra', 'forja'];
/* ---------- El hombre que barre ---------- */
const barrendero = {
  bg: 'primera', noche: '#c8a8a4', ms: 1500, ini(T) { T.v = T.actor(VHORR[0], null, { s: 1, atras: true, x: View.portrait ? .62 : .6, y: arriba() - .02, u: talla(.92) }); T.h = portador(T); },
  al(T, n) { if (n === 1) { T.A = T.A.filter(a => a !== T.v); T.v = T.actor(VHORR[0], null, { x: View.portrait ? .62 : .6, y: arriba() - .02, u: talla(.92) }); } if (n === 2) { sfx('sombra'); T.A = T.A.filter(a => a !== T.v); T.v = T.actor(VHORR[1], [{ ...mkWeapon('mazo', 'forja', 85, { iv: 1 }), st: 2 }, null], { x: View.portrait ? .62 : .6, y: arriba() - .02, u: talla(1) }); } },
  pinta(T, cx, W, H) {
    const on = T.e ? 1 : 0, k = T.e === 1 ? T.k : on, f = T.e === 2 ? T.k : 0; T.luz(cx, '#ff9038', T.v.x, T.v.y - .2, .6, .42 + .3 * f);
    TYPE_IDS.forEach((t, i) => { const a = Math.PI * (1 + (i + .5) / 10), x = T.v.x + Math.cos(a) * (View.portrait ? .34 : .3), y = T.v.y - .28 + Math.sin(a) * (View.portrait ? .16 : .3) * 1.08, s = 20; if (k > i / 12) { T.luz(cx, TYPES[t].r[2], x, y, .09, .7 * k); cx.drawImage(orbeIcon(t), Math.round(x * W - s / 2), Math.round(y * H - s / 2), s, s); } });
    if (f) { const g = { ...T.v, L: T.v.L }; T.pon(cx, g, { y: T.v.y + .1, u: T.v.u * 1.9, negro: 1, tinta: '#1c0812', vis: .5 * f }); } T.pon(cx, T.v, { negro: .25 * (1 - k) });
    /* la escoba, mientras barre */
    if (!T.e) { const q = OPTS.calm ? 0 : Math.sin(T.t / 420) * .12, X = T.v.x * W - T.v.u * 25, Y = T.v.y * H; cx.save(); cx.translate(X + T.v.u * 8, Y - T.v.u * 52); cx.rotate(.34 + q); box(-1, -T.v.u * 26, 3, T.v.u * 74, '#6c4a30'); box(0, -T.v.u * 26, 1, T.v.u * 74, '#a07850'); box(-T.v.u * 6, T.v.u * 46, T.v.u * 13, T.v.u * 11, '#8c6a34'); for (let i = -5; i < 7; i += 2) box(i * T.v.u, T.v.u * 47, 1, T.v.u * 10, '#c8a058'); cx.restore(); if (!OPTS.calm && Math.random() < .25) Parts.add({ x: X - 4, y: Y - 2, vx: -12 - Math.random() * 12, vy: -3 - Math.random() * 6, d: 1400, r: ['#b0a4a0', '#8c8080', '#686060', '#484244', '#2c282c'], s: 1 }); }
    T.pon(cx, T.h, { negro: .66 });
  }
};
const tormenta = {
  bg: 'primera', noche: '#7484b4', ms: 900, ini(T) { const w = armaDe(TR.vhorr2); T.v = T.actor(TRUENO[0], [w, null], { x: View.portrait ? .6 : .6, y: arriba(), u: talla(1.16) }); T.h = portador(T, { x: .2 }); T.f = 0; T.z = 1200; },
  al(T) { T.f = 1; sfx('rayo'); }, mueve(T, dt) { T.f = Math.max(0, T.f - dt / 420); if (!OPTS.calm && (T.z -= dt) < 0) { T.z = 1500 + Math.random() * 1900; T.f = .7; T.s = Math.random() * 99 | 0; sfx('lejos'); } },
  pinta(T, cx, W, H) {
    T.luz(cx, '#58b8ff', T.v.x, T.v.y - .3, .75, .5 + T.f * .4); if (T.f > .15) { const R = mulberry((T.s || 3) + 1), tx = T.v.x * W; for (const [g, c] of [[4, '#3878e0'], [2, '#a8dcff'], [1, '#ffffff']]) { const Q = mulberry((T.s || 3) + 1); let x = tx + (Q() - .5) * W * .3, y = 0; cx.globalAlpha = T.f; while (y < T.v.y * H - 60) { const a = x + (Q() - .5) * 26 + (tx - x) * .18, b = y + 9 + Q() * 10, n = Math.ceil(b - y); for (let i = 0; i < n; i++) box(Math.round(x + (a - x) * i / n - g / 2), Math.round(y + i), g, 1, c); x = a; y = b; } } cx.globalAlpha = 1; void R; }
    T.pon(cx, T.v, { negro: .3 * (1 - T.f) }); T.pon(cx, T.h, { negro: .68 }); if (T.f > .5) { cx.globalAlpha = (T.f - .5) * .5; box(0, 0, W, H, '#dff2ff'); cx.globalAlpha = 1; }
  }
};
/* ---------- El final, en láminas ---------- */
const arrullo = {
  bg: 'primera', noche: '#c0a4b4', ms: 2200, ini(T) { T.w = { ...mkWeapon('espada', 'luz', 90, { iv: 1 }), st: 0 }; T.v = T.actor({ ...VHORR[1], dor: 1 }, null, { x: View.portrait ? .62 : .6, y: arriba(), u: talla(1.1), p: P_.rodilla }); T.h = T.actor(G.look, null, { s: 0, x: View.portrait ? .26 : .33, y: arriba() + .01, u: talla(.98), p: P_.rodilla }); },
  pinta(T, cx, W, H) {
    const k = T.e >= 1 ? T.e > 1 ? 1 : T.k : 0, q = T.e > 1 ? T.k : 0, mx = (T.v.x + T.h.x) / 2, my = T.v.y; T.luz(cx, '#ff9848', T.v.x, my - .1, .5, .4 * (1 - q)); T.rayo(cx, '#fff4d8', mx, my, .26, k * (1 - q * .75)); T.luz(cx, '#fff0c0', mx, my - .04, .3, .35 + .6 * k); T.pon(cx, T.h, { negro: .2 }); T.pon(cx, T.v, { negro: .22 + .4 * q });
    const s = Math.round(H * .24), im = weaponSprite(T.w, 64); cx.save(); cx.translate(mx * W, my * H - 3); cx.rotate(Math.PI / 4); cx.drawImage(im, -s / 2, -s / 2, s, s); cx.restore(); box(Math.round(mx * W - s * .34), Math.round(my * H - 3), Math.round(s * .68), 5, '#6c4c34'); box(Math.round(mx * W - s * .34), Math.round(my * H - 3), Math.round(s * .68), 1, '#a87c50');
    if (T.e && !OPTS.calm && Math.random() < .3 + .4 * (1 - q)) Parts.add({ x: mx * W + (Math.random() - .5) * 46, y: my * H - 6, vx: 3 - Math.random() * 6, vy: -12 - Math.random() * 18, d: 3200, r: TYPES.luz.r, s: 1 });
  }
};
/* alguien duerme o despierta en su rincón de Zaah */
const rincon = (bg, look, w, o = {}) => ({
  bg, noche: o.noche || '#4c5488', ms: 1400, ini(T) { T.a = T.actor({ ...look, dor: o.ojos ? undefined : 1 }, w ? [{ ...mkWeapon(w[0], w[1], 60, { iv: 1 }), st: 1 }, null] : null, { x: .5, y: arriba(), u: talla(o.u || 1.12), p: o.p ?? P_.rodilla }); },
  pinta(T, cx, W, H) { T.luz(cx, o.luz || '#ffb860', .5, arriba() - .06, .55, .6); if (o.mas) o.mas(T, cx, W, H); T.pon(cx, T.a, { negro: .12 }); if (!OPTS.calm && Math.random() < .12) Parts.add({ x: W * (.3 + Math.random() * .4), y: arriba() * H, vx: 3 - Math.random() * 6, vy: -8 - Math.random() * 10, d: 3600, r: TYPES.luz.r, s: 1 }); }
});
/* el letrero de la posada y los catorce de la mina */
const catorce = (T, cx, W, H) => { const k = clamp(T.t / 2600, 0, 1); for (let i = 0; i < 14; i++) { if (k * 15 < i) break; const x = W * (.1 + .8 * hash2(i, 3)), y = H * (arriba() - .12 - .26 * hash2(i, 7)); if ((T.t + i * 700) % 3900 < 120) continue; box(Math.round(x), Math.round(y), 2, 2, '#ffe8b0'); box(Math.round(x + 5), Math.round(y), 2, 2, '#ffe8b0'); } };
const cenaTodos = {
  bg: 'portada', suelo: .8, noche: '#5c6498', ms: 1500, ini(T) {
    const g = [enCena('tomas') && TR.tomas.look, CARAS.silvana, CARAS.nerea, CARAS.vera, enCena('brasa') && TR.brasa.look, enCena('kael') && KAEL, CARAS.ignar, CARAS.tarek, TR.jimena.look, CARAS.aurelio].filter(Boolean).map(l => l.skin === PIELES ? { ...l, skin: 2, cab: undefined, cue: undefined, jor: 0, alto: 0 } : { ...l, jor: 0 }); T.g = g.map((l, i) => T.actor(l, null, { s: i < 5 ? 0 : 1, x: .5 + (i - (g.length - 1) / 2) * (View.portrait ? .088 : .092), y: arriba() - .02 + (i % 2) * .05, u: talla(View.portrait ? .5 : .62), i })); T.h = portador(T, { W: [null, null], x: .5, y: arriba() + .2, u: talla(.98) });
  },
  pinta(T, cx, W, H) { T.luz(cx, '#ffb050', .5, arriba() - .1, .8, .7); T.luz(cx, '#ffe0a0', .5, arriba(), .5, .4); for (const n of [0, 1]) for (const a of T.g) if (a.i % 2 === n) T.pon(cx, a, { negro: .12 }); T.pon(cx, T.h, { negro: .5 }); if (!OPTS.calm && Math.random() < .4) Parts.add({ x: Math.random() * W, y: H * .9, vx: 5 - Math.random() * 10, vy: -16 - Math.random() * 26, d: 3600, r: TYPES.fuego.r, s: 1 }); }
};

/* ---------- Dónde entran ---------- */
const entradaDe = { vhorr: (W, tr) => cine(barrendero, [() => wait(500), [tx(tr.a)[0], tx(tr.a)[1]], 1, [tx(tr.a)[2]], 2, [tx(tr.a)[3]]]), vhorr2: (W, tr) => cine(tormenta, [() => wait(600), tx(tr.a).slice(0, 2), 1, tx(tr.a).slice(2)]) };
const entrada = (W, e, tr) => (music(tr.musica || 'maestro'), 0) || entradaDe[e.t] ? entradaDe[e.t](W, tr) : cine(frente(W, tr), [() => wait(350), [].concat(tx(tr.a))], tr.n);
const conEntrada = (e, tr) => !!(tr.orbe || entradaDe[e.t]) && !G.flags['r_' + e.t];
const caeEnGrande = tr => !!tr.boss && tr.lado === 'corr';
const cineCaida = (W, tr) => cine(caida(W, tr), [() => wait(700), 1, () => wait(500), [].concat(tr.cae || `${tr.n} suelta sus armas y cae dormid${tr.ella ? 'a' : 'o'}. Respira, pero no despierta.`)]);
