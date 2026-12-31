/* ============================================================
   MÓDULO 11 · ESCENA DE COMBATE: presenta los eventos del motor
   ============================================================ */
const effLabel = (b, u, m, t) => {
  if (!m.p) return m.fx.st && t && immuneTo(t.w, m.fx.st[0]) ? ['Inmune', '#a8a8a8'] : ['Apoyo', '#a8d8ff'];
  const x = typeMult(m.t, t.w.t) * (m.c === 'fis' ? famMult(u.w.f, t.w.f) : 1);
  return x >= 1.45 ? ['Súper eficaz', '#8cf078'] : x > 1.05 ? ['Ventaja', '#c8f088'] : x < .6 ? ['Muy débil', '#ff8870'] : x < .95 ? ['Poco eficaz', '#ffb070'] : ['Normal', '#f0f0f0'];
};
/* Fondo de combate por zona, en pixel fino */
/* dónde pisa el rival: por encima de los paneles del jugador */
const pisoRival = SH => Math.round(Math.min(SH * .62, SH - 56));
function battleBg(id, W0, H0) {
  return Tiles.fino(`bbg_${id}_${W0}_${H0}`, W0, H0, P => {
    const W = P.w, H = P.h, hz = Math.round(H * .4), Q = PAL[id] || PAL.pradera, G = Q.g, D = Q.d, K = Q.rock, R = mulberry(id.length * 77 + 5);
    const sky = { pradera: ['#2c3448', '#4c5468', '#80747c', '#d09c6c'], bosque: ['#101c20', '#1c302e', '#3c5448', '#8c9c78'], volcan: ['#180e18', '#40181e', '#8c3424', '#e88038'], ruinas: ['#28344c', '#4c5c78', '#8090a4', '#ccd0d0'], bastion: ['#1c1828', '#40304c', '#7c5060', '#dc9468'], santuario: ['#0c1030', '#141c48', '#1c2c60', '#2c4480'] }[id] || ['#2c3448', '#4c5468', '#80747c', '#d09c6c'];
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cie = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 3, a = Math.min(2, Math.floor(t)); return mix(sky[a], sky[a + 1], t - a); });
    P.area(0, 0, W, hz + 4, (x, y) => cie[Math.min(12, Math.floor(y / hz * 12 + B[(x & 3) + (y & 3) * 4] / 16))]);
    const nube = (x, y, k, C) => { for (const [a, b, r] of [[-26, 5, 12], [-12, -3, 16], [8, -7, 19], [26, 2, 14], [2, 6, 18]]) P.bola(x + a * k, y + b * k, r * k, r * k * .62, C, { tex: .12, rough: .05, line: null, cel: 5 }); };
    const loma = (b, a, T, f, s) => { for (let x = -8; x < W + 10; x += 9) { const h = b + Math.sin(x / f + s) * a + Math.sin(x / f * 2.7 + s) * a * .35; P.bola(x, hz - h + 8, 11 + R() * 4, 10 + R() * 5, T, { s: x & 15, line: T[4], tex: .45 }); P.rect(x - 9, hz - h + 12, 20, h, T[3]); } };
    if (id === 'pradera') { const N = ['#c0988c', '#8c7880', '#645c70', '#484860', '#343850']; nube(W * .2, 34, 1, N); nube(W * .56, 22, .7, N); nube(W * .9, 44, 1.1, N); P.area(0, hz - 60, W, 60, (x, y) => { const h = 34 + Math.sin(x / 70) * 14 + vn(x / 14, 3) * 9; return hz - y > h ? 0 : vn(x / 9, y / 6) > .55 ? '#4c5464' : '#424a5c'; }); loma(16, 6, ['#78785c', '#5c644c', '#465040', '#343e38', '#262e30'], 40, 1); loma(4, 3, Q.tree, 26, 3); }
    if (id === 'bosque') for (let l = 0; l < 3; l++) { for (let x = -10; x < W + 20; x += [22, 34, 52][l]) { const w = [6, 11, 18][l], X = x + R() * 14 | 0, C = [['#48604f', '#3a5044'], ['#26382f', '#1c2b27'], ['#392c26', '#231c1c']][l]; P.area(X, 0, w, hz + 2, (i, j) => i === X || i === X + w - 1 ? mix(C[1], '#0c1c1c', .4) : rn(i, j >> 3) > .7 ? mix(C[1], '#0c1c1c', .3) : i < X + w * .5 ? C[0] : C[1]); if (l === 2) P.area(X - 5, hz - 8, w + 10, 10, (i, j) => Math.abs(i - X - w / 2) < w / 2 + (j - hz + 8) * .5 ? C[1] : 0); } for (let x = 0; x < W; x += 19) P.bola(x + R() * 10, R() * 16 - 2 + (2 - l) * 13, 17, 13, l === 2 ? Q.tree : Q.tree.map(v => mix(v, '#4c6858', .5 - l * .22)), { s: x & 7 }); }
    if (id === 'volcan') { const cx = W * .5; P.area(0, 8, W, hz, (x, y) => { const h = y - 14, w = 20 + h * 1.55 + vn(y / 5, 2) * 6, d = x - cx; if (h < 0 || Math.abs(d) > w) return 0; const v = vn(x / 7, y / 9); return Math.abs(d - Math.sin(y / 7) * 5) < 3 + (h > 40 ? -1 : 0) && h < 62 ? (rn(x, y) > .5 ? '#ffd860' : '#f88030') : d < -w * .3 ? (v > .5 ? '#7c4048' : '#64303c') : d < w * .35 ? (v > .55 ? '#64303c' : '#502634') : '#381a2a'; }); nube(cx - 10, 10, 1.1, ['#a87078', '#805060', '#603c50', '#482c40', '#382038']); loma(8, 5, ['#8c5450', '#704044', '#563038', '#40242e', '#301824'], 22, 2); for (let i = 0; i < 60; i++) P.set(R() * W, R() * hz, i & 1 ? '#ffc060' : '#ff8840'); }
    if (id === 'ruinas') { P.area(0, 0, W, hz + 2, (x, y) => { const h = 36 + Math.abs((x * .9 % 104) - 52) * 1.05 + vn(x / 7, 9) * 10, q = hz - y; if (q > h) return 0; const e = h - q; return e < 12 + vn(x / 3, 5) * 12 ? (((x * .9) % 104) < 52 ? '#d4d8dc' : '#98a4b4') : ((x * .9) % 104) < 52 ? (vn(x / 8, y / 6) > .5 ? '#6c7c94' : '#5c6c84') : '#465468'; }); for (const [f, h] of [[.1, 62], [.4, 44], [.86, 70]]) { const x = W * f | 0; P.area(x, hz - h, 18, h, (i, j) => { const q = i - x; return q === 0 || q === 17 ? K[4] : q % 5 === 4 ? K[3] : q < 5 ? K[0] : q < 12 ? K[1] : K[2]; }); P.rect(x - 4, hz - h - 6, 26, 8, K[4]); P.rect(x - 3, hz - h - 5, 24, 3, K[0]); P.rect(x - 3, hz - h - 2, 24, 3, K[2]); } loma(2, 2, Q.tree, 30, 1); }
    if (id === 'bastion') { nube(W * .3, 26, .9, ['#dca080', '#a87470', '#785464', '#543c54', '#382c44']); P.area(0, hz - 58, W, 60, (x, y) => { const j = y - hz + 58; if (j < 12) return x % 30 < 17 ? (j === 0 ? K[0] : j === 11 ? K[2] : laja(x, y, 14, 9, K, 2)) : 0; const o = (j >> 3) & 1, q = (x + o * 9) % 18; return j === 12 ? K[4] : (j & 7) === 7 || q === 17 ? K[4] : (j & 7) === 0 ? K[1] : rn((x + o * 9) / 18 | 0, j >> 3) > .7 ? K[1] : K[2]; }); for (let x = 44; x < W; x += 148) { P.rect(x - 1, hz - 48, 28, 44, TINTA); P.area(x, hz - 47, 26, 42, (i, j) => { const q = i - x; return j > hz - 12 && Math.abs(q - 13) < (j - hz + 12) * 1.6 ? 0 : q < 3 || q > 22 ? '#f0c048' : q < 8 ? '#d0485c' : q > 18 ? '#802038' : '#ac3048'; }); P.bola(x + 13, hz - 28, 7, 7, ['#fff4b0', '#f8d060', '#d89c38', '#9c6424', '#6c3c1c'], { tex: .1, rough: .2, lob: 4 }); } }
    if (id === 'santuario') for (let x = 20; x < W; x += 104) { P.area(x, 0, 26, hz + 2, (i, j) => { const q = i - x; return q === 0 || q === 25 ? K[4] : q % 6 === 5 ? K[3] : q < 7 ? K[1] : q < 16 ? K[2] : K[3]; }); P.rect(x - 4, hz - 9, 34, 11, K[4]); P.rect(x - 3, hz - 8, 32, 3, K[0]); P.bola(x + 58, hz * .55, 9, 14, ['#ffffff', '#b4f8ff', '#68d8f0', '#3c98c8', '#28487c'], { tex: .3, rough: .2, lob: 3 }); }
    /* suelo con perspectiva: manchas cada vez más anchas hacia el frente */
    const n1 = id === 'santuario' ? 1 : 0; P.area(0, hz, W, H - hz, (x, y) => { const t = (y - hz) / (H - hz), k = .3 + t, X = (x - W / 2) / k + 900, v = vn(X / 60, (y - hz) / (12 * k) + 8) * .65 + vn(X / 12, y / (4 * k)) * .25 + rn(x, y) * .1; return y < hz + 2 ? G[4] : v > .68 ? G[1 - n1] : v > .4 ? G[2 - n1] : v > .3 ? G[3 - n1] : id === 'santuario' ? G[3] : v < .24 ? D[2] : G[3]; });
    const mata = (x, y, k) => { if (id === 'santuario') return P.rect(x, y, 5 * k, 1, G[3]); if (id === 'ruinas') { P.line(x, y, x + 5 * k, y, G[3]); return; } for (let i = 0; i < 5; i++) { const h = (3 + R() * 4) * k; for (let j = 0; j < h; j++) P.set(x + i * 2 * k * .8 + (i - 2) * j * .16, y - j, j > h * .75 ? G[0] : j > h * .35 ? G[1] : G[3]); } P.rect(x, y + 1, 8 * k, 1, G[4]); };
    for (let i = 0; i < 90; i++) { const t = R(), y = hz + 8 + t * (H - hz - 10); mata(R() * W, y, .6 + t); }
    const plat = (x, y, r) => { const ry = r * .27; P.area(x - r - 4, y - ry - 4, r * 2 + 8, ry * 2 + 16, (i, j) => { const a = (i - x) / r, b = (j - y) / ry, e = vn(i / 6, j / 4) * .09, d = Math.hypot(a, b) + e, d2 = Math.hypot(a, (j - 9 - y) / ry) + e; if (d < 1) { const v = vn(i / 16, j / 6) * .7 + rn(i, j) * .3; return d > .95 ? G[1] : d > .9 && id !== 'ruinas' ? G[2] : id === 'ruinas' || id === 'santuario' ? (v > .6 ? K[0] : v > .3 ? K[1] : K[2]) : id === 'bastion' ? laja(i, j, 22, 9, D, 2) : v > .66 ? D[0] : v > .34 ? D[1] : D[2]; } return d2 < 1 ? vn(i / 7, j / 3) > .55 ? D[3] : D[4] : d2 < 1.05 ? G[4] : 0; }); if (id !== 'santuario') for (let i = 0; i < 22; i++) { const a = R() * 6.28; mata(x + Math.cos(a) * r * .97 - 4, y + Math.sin(a) * ry * .97 + 2, .8); } };
    plat(W * .74, pisoRival(H / 2) * 2 - 4, W * .22); plat(W * .27, H * .985, W * .27);
    const N = NOCHE[id] || NOCHE.pradera, luz = rgb({ pradera: '#e0a878', bosque: '#a8b890', volcan: '#e87038', ruinas: '#b8c8d8', bastion: '#e09870', santuario: '#6c88d8' }[id] || '#d8a878'), f = (h, k) => rgb(h)[k] / 255; for (let y = 0; y < H; y++) { const m = mix(mix(N[1], '#404070', .12), mix(N[0], '#ffffff', .3), clamp(y / H * 2 - .35 + (y & 1) * .02, 0, 1)), a = f(m, 0), b = f(m, 1), d = f(m, 2); const bru = Math.exp(-(((y - hz) / (H * .07)) ** 2)) * .34, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let x = 0; x < W; x++) {
      /* menos color, bruma al ras del horizonte, haces de luz desde atrás del rival y orillas en sombra; en escalones con trama */
      const i = y * W + x, c = P.d[i], r0 = (c & 255) * a, g0 = (c >> 8 & 255) * b, b0 = (c >> 16 & 255) * d, g = r0 * .3 + g0 * .59 + b0 * .11, tr = B4[(x & 3) + (y & 3) * 4] / 16, dx = (x - W * .74) / W, dy = (y - hz * .7) / H, ds = Math.hypot(dx * 1.1, dy * 1.5), an = Math.atan2(dy + .5, dx), haz = Math.max(0, Math.sin(an * 23) + Math.sin(an * 11 + 2)) * .5 * clamp(1 - ds * 1.5, 0, 1), vi = Math.floor(clamp(1.16 - Math.hypot((x - W * .54) / W * 1.25, (y - H * .5) / H * 1.1) ** 2 * 1.9, .3, 1) * 14 + tr) / 14, lz = Math.floor((bru * (.5 + vn(x / 40, y / 9) * .9) + haz * .2 + Math.max(0, .3 - ds) * .7) * 16 + tr) / 16, f1 = (v, k) => clamp((g + (v - g) * .8) * vi * (1 - lz * .5) + luz[k] * lz * .8, 0, 255); P.d[i] = (0xff000000 | f1(b0, 2) << 16 | f1(g0, 1) << 8 | f1(r0, 0)) >>> 0; } }
  });
}

/* Sistema de partículas elementales */
const Parts = {
  l: [], add(o) { if (this.l.length < 420) this.l.push({ vx: 0, vy: 0, g: 0, t: 0, d: 400, s: 2, ...o }); },
  burst(t, x, y, n = 16, k = 1) {
    const R = TYPES[t].r, r = () => Math.random(); for (let i = 0; i < n; i++) {
      const a = r() * 6.28, v = (20 + r() * 60) * k, o = { x: x + (r() - .5) * 12, y: y + (r() - .5) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 260 + r() * 340, r: R, s: 1 + (r() * 3 | 0), k: 'q' };
      if (t === 'fuego') { o.vy = -30 - r() * 70; o.vx *= .5; o.s++; } if (t === 'agua') { o.g = 190; o.vy -= 50; } if (t === 'natura') { o.k = 'leaf'; o.vx *= .8; o.sw = 1; o.d += 200; } if (t === 'rayo') { o.k = 'zap'; o.d = 140 + r() * 160; } if (t === 'hielo') { o.k = r() > .5 ? 'star' : 'q'; o.g = 60; }
      if (t === 'tierra') { o.g = 260; o.vy = -60 - r() * 70; o.s = 2 + (r() * 3 | 0); } if (t === 'viento') { o.k = 'dash'; o.vx = (r() > .5 ? 1 : -1) * (60 + r() * 90); o.vy *= .4; } if (t === 'luz') { o.k = 'star'; o.vy -= 20; } if (t === 'sombra') { o.x = x + Math.cos(a) * 26; o.y = y + Math.sin(a) * 26; o.vx = -Math.cos(a) * 60; o.vy = -Math.sin(a) * 60; o.s = 3; } if (t === 'forja') { o.k = 'dash'; o.g = 120; }
      this.add(o);
    }
  },
  aura(t, x, y, r) { const R = TYPES[t].r, q = Math.random; const o = { x: x + (q() - .5) * r * 1.5, y: y + (q() - .5) * r * 1.4, r: R, d: 500 + q() * 500, s: 1, k: 'q' }; if (t === 'fuego' || t === 'luz' || t === 'forja') o.vy = -14 - q() * 14; if (t === 'agua' || t === 'tierra') o.vy = 14; if (t === 'natura') { o.k = 'leaf'; o.vy = 9; o.sw = 1; } if (t === 'hielo') { o.k = q() > .6 ? 'star' : 'q'; o.vy = 8; } if (t === 'viento') { o.k = 'dash'; o.vx = 30; } if (t === 'rayo') { o.k = 'zap'; o.d = 120; } if (t === 'luz') o.k = 'star'; if (t === 'sombra') { o.vy = -10; o.s = 2; } this.add(o); },
  update(dt) { const s = dt / 1000; for (const p of this.l) { p.t += dt; p.vy += p.g * s; p.x += p.vx * s + (p.sw ? Math.sin(p.t / 90) * .4 : 0); p.y += p.vy * s; } this.l = this.l.filter(p => p.t < p.d); },
  draw(cx) {
    for (const p of this.l) {
      const k = p.t / p.d, c = p.c || p.r[Math.min(4, Math.floor(k * 4.4))], x = Math.round(p.x), y = Math.round(p.y), s = Math.max(1, Math.round(p.s * (1 - k * .6))); cx.fillStyle = c;
      if (p.k === 'star') { const n = k < .5 ? 2 : 1; cx.fillRect(x - n, y, n * 2 + 1, 1); cx.fillRect(x, y - n, 1, n * 2 + 1); } else if (p.k === 'leaf') { cx.fillRect(x, y, 3, 1); cx.fillRect(x + 1, y + 1, 2, 1); } else if (p.k === 'dash') cx.fillRect(x, y, 3 + s * 2, 1); else if (p.k === 'zap') { cx.fillRect(x, y, 2, 1); cx.fillRect(x + 1, y + 1, 1, 2); cx.fillRect(x + 1, y + 3, 2, 1); } else cx.fillRect(x, y, s, s);
    }
  }
};

/* luz de fondo con trama fina, para que no se vea el borde */
const resplandor = (col, r) => Tiles.get('resp' + col + r, r * 4, r * 4, c => { const im = c.createImageData(r * 4, r * 4), [a, b, d] = rgb(col), n = r * 2; for (let y = 0; y < n * 2; y++) for (let x = 0; x < n * 2; x++) { const q = Math.max(0, 1 - Math.hypot(x - n, y - n) / n) ** 1.7 * 150 + (rn(x, y) - .5) * 10, i = (y * n * 2 + x) * 4; im.data.set([a, b, d, q < 5 ? 0 : q], i); } c.putImageData(im, 0, 0); c.canvas.hd = 1; });

class BattleScene {
  constructor(o) {
    this.o = o; const n = o.n; Parts.l = [];
    this.b = new Battle({ n, wild: !o.tr, mine: G.arsenal, foe: o.foe, foeName: o.tr?.n, ai: o.tr ? o.tr.ai ?? 1 : 0, heals: o.tr?.heals || 0, bag: G.bag });
    this.slots = [Array(n).fill(null), Array(n).fill(null)]; this.disp = new Map(); this.msg = ''; this.typed = 0; this.mode = 'msg'; this.shake = 0; this.fx = []; this.pops = []; this.slide = 1; this.pt = this.pt2 = 0; this.telon = 0; this.modo = [null, null];
    /* quien pelea: el Portador a la izquierda; enfrente, otro Portador o un Errante (armadura vacía que las armas mueven) */
    this.L = [new Luchador(G.look, 0), new Luchador(o.tr ? o.tr.look : { skin: 0, style: 7, hair: 1, tunic: 7, err: o.foe[0].t[0] }, 1)]; this.L.forEach((l, s) => l.prepara(this.donde(s).u));
    this.b.team.flat().forEach(u => this.disp.set(u, { hp: u.w.hp, mx: maxHp(u.w), lv: u.w.lv, xp: xpRatio(u.w), sta: u.w.sta, ox: 0, oy: 0, vis: 1, sc: 1, fl: 0, blink: Math.random() * 4000 }));
  }
  d(u) { return this.disp.get(u); }
  w(ms) { return wait(ms / (G.opts.fast ? 1.8 : 1)); }
  tw(ms, f) { return tween(ms / (G.opts.fast ? 1.6 : 1), f); }
  get SH() { return View.portrait ? Math.round(View.H * .58) : View.H - (View.touch ? 60 : 54); }
  get myTop() { return this.SH - 55; }
  /* pies y escala de cada peleador (u = píxeles por unidad; 100 unidades = estatura) */
  donde(s) { const W = View.W, H = this.SH, y = pisoRival(H), u = clamp((y - 3) / 108, .5, Math.min(.98, W * .27 / 74)) * (this.o.tr && !this.o.tr.boss ? .97 : 1); return s ? { x: Math.round(W * .74), y, u } : { x: Math.round(W * .27), y: H - 3, u: Math.min(1.3, u * 1.32, Math.max(.82, (H - 50) / 100)) }; }
  /* centro del arma en la mano k; ahí caen los golpes y las marcas */
  punto(s, k) { const p = this.donde(s), w = this.slots[s][k]?.w, g = this.L[s].guardia(k, w), a = g[2] * Math.PI / 180, l = !w || w.f === 'escudo' || w.f === 'guanteletes' || w.f === 'arco' ? 4 : 20, m = s ? -1 : 1; return { x: p.x + m * (g[0] + Math.cos(a) * l) * p.u, y: p.y + (g[1] - Math.sin(a) * l) * p.u, size: 52 * p.u }; }
  center(u) { return this.punto(u.s, Math.max(0, this.slots[u.s].indexOf(u))); }

  /* ---------- flujo principal ---------- */
  async main() {
    const { o, b } = this, tr = o.tr; music(tr ? (tr.boss ? 'maestro' : 'batalla') : 'batalla'); fadeIn(200);
    const F = this.L[1], H = this.L[0], p = this.donde(1);
    if (tr) {
      await this.tw(620, t => this.slide = (1 - t) ** 2); sfx('alert'); this.telon = .001; await this.tw(260, t => this.telon = Math.max(.001, t)); await this.w(tr.boss ? 1100 : 640); await this.tw(200, t => this.telon = 1 - t); this.telon = 0;
      await this.say(`¡${tr.n} te desafía!`); for (let k = 0; k < b.n; k++) if (b.act[1][k]) await this.deploy(b.act[1][k], 1, k); for (const u of b.team[1]) seeDex(u.w, 1);
    } else {
      F.vis = 0; await this.tw(420, t => this.slide = (1 - t) ** 2); sfx('encounter'); const t0 = o.foe[0].t[0]; for (let i = 0; i < 3; i++) Parts.burst(t0, p.x + (i - 1) * 18, p.y - 4, 12, 1); await this.tw(520, t => { F.vis = t; F.oy = (1 - t) ** 2 * 26; }); F.oy = 0;
      await this.say(o.dark ? '¡Un Errante mayor se levanta entre la hierba oscura!' : '¡Un Errante se levanta! Las armas salvajes mueven su armadura.', 300); for (let k = 0; k < b.n; k++) if (b.act[1][k]) await this.deploy(b.act[1][k], 1, k); for (const u of b.field(1)) seeDex(u.w, 1);
    }
    const mine = b.field(0); await this.say(`¡Adelante, ${mine.map(u => wName(u.w)).join(' y ')}!`, 200); for (let k = 0; k < b.n; k++) if (b.act[0][k]) await this.deploy(b.act[0][k], 0, k);
    while (!b.over) {
      const acts = await this.askAll(); this.mode = 'msg'; this.msg = '';
      await this.play(b.turn(acts));
      if (!b.over) for (const k of b.needs()) { const i = await run(new ArsenalScene({ mode: 'swap', battle: this, force: true, ban: this.banned() })); b.sendIn(0, k, b.team[0][i]); await this.play(b.flush()); }
    }
    return this.finish();
  }
  banned(extra = []) { return this.b.team[0].filter(u => this.b.onField(u)).map(u => u.i).concat(extra); }
  async finish() {
    const { b, o } = this, tr = o.tr; let res = b.over;
    if (res === 'win') {
      music('victoria'); const F = this.L[1];
      if (tr) { await this.tw(420, t => F.cae = t); await this.say(tr.b, 900); const g = tr.gold; G.gold += g; sfx('coin'); await this.say(`¡Ganaste ${g} de oro!`); }
      else { const p = this.donde(1); for (let i = 0; i < 4; i++) Parts.burst('sombra', p.x + (Math.random() - .5) * 30, p.y - 20 - i * 18 * p.u, 10, .8); await this.tw(560, t => { F.vis = 1 - t; F.oy = -t * 14; }); }
      if (!tr && b.beaten.length) for (const w of b.beaten) { const d = dropsFor(w); G.gold += d.gold; for (const id in d.items) addItem(id, d.items[id]); const l = Object.keys(d.items).map(id => `${ITEMS[id].n}${d.items[id] > 1 ? ' ×' + d.items[id] : ''}`); await this.say(l.length ? `Entre las esquirlas hallaste ${l.join(' y ')}, y ${d.gold} de oro.` : `Recogiste ${d.gold} de oro.`); }
      for (const w of b.captured) { seeDex(w, 2); G.count.caught++; await this.say(`¡${wName(w)} ahora te reconoce como Portador!`); await ofreceNombre(w); const to = giveWeapon(w); if (to === 'box') await this.say('Tu cinturón está lleno. Fue enviada al Baúl de la Herrería.'); }
    }
    if (res === 'lose') { await this.tw(420, t => this.L[0].cae = t); await this.say('¡Todas tus armas están desgastadas!', 700); }
    await fadeOut(260); this.done(res);
    for (const w of G.arsenal) if (w.hp > 0 && canEvolve(w) && res !== 'flee') await run(new EvolveScene(w));
    return res;
  }
  /* saca el arma de la espalda y la pone en la mano */
  async deploy(u, s, k) {
    const D = this.d(u), L = this.L[s]; this.slots[s][k] = u; Object.assign(D, { sc: 0, vis: 1, oy: 0, ox: 0, gira: 0, fl: 260 }); Object.assign(L.h[k], { x: k ? -2 : -14, y: -26, a: 70 }); const c = this.punto(s, k); sfx('burst'); Parts.burst(u.w.t[0], c.x, c.y, 18, 1.2);
    await Promise.all([this.tw(200, t => D.sc = t), L.mueve(k, {}, 260, t => 1 - (1 - t) ** 3)]); const e = this.b.estilo(s); if (e && e !== this.modo[s]) { this.modo[s] = e; if (!s) sfx('buff'); } await this.w(60);
  }

  /* ---------- órdenes ---------- */
  async askAll() {
    const b = this.b, acts = Array(b.n).fill(null), sl = b.act[0].map((u, k) => u && b.ok(u) ? k : -1).filter(k => k >= 0); let i = 0;
    while (i < sl.length) {
      const k = sl[i], used = acts.filter(a => a?.type === 'swap').map(a => a.to); const a = await this.ask(b.act[0][k], k, i > 0, used);
      if (a === 'back') { i--; acts[sl[i]] = null; continue; } acts[k] = a; if (a.type === 'run') { for (const j of sl) if (j !== k) acts[j] = null; break; } i++;
    }
    this.actor = null; return acts;
  }
  pickList(mode, items, render, cols = 2, cancel = true, cur = 0) { return new Promise(res => { this.mode = mode; this.list = new List({ items, cols, render, cancel, cur, onPick: (it, i) => { this.list = null; res(i); }, onBack: () => { this.list = null; res(-1); } }); }); }
  async ask(u, k, canBack, used) {
    const b = this.b; this.actor = u; this.cmdCur = this.cmdCur || 0;
    for (; ;) {
      const cmd = await this.pickList('cmd', [{ n: 'Luchar', c: '#c44840' }, { n: 'Arsenal', c: '#3c8c54' }, { n: 'Mochila', c: '#b8842c' }, { n: 'Huir', c: '#4870b0' }], (it, x, y, w, h, sel) => button(x + 1, y + 1, w - 3, h - 3, it.n, sel, { c: it.c }), 2, canBack, 0);
      if (cmd === -1) return 'back';
      if (cmd === 0) {
        if (b.noPP(u)) return { type: 'move', mi: -1, tg: 0 };
        for (; ;) {
          u.lastM = await this.pickList('moves', u.w.mv.map(m => ({ m: MOVES[m.id], pp: m.pp, off: m.pp <= 0, why: 'Sin usos. Repara o usa Aceite de Éter.' })), (it, x, y, w, h, sel) => { button(x + 1, y + 1, w - 3, h - 3, it.m.n, sel, { c: TYPES[it.m.t].c, off: it.off }); }, 2, true, Math.max(0, u.lastM || 0));
          if (u.lastM === -1) break; const mi = u.lastM, m = MOVES[u.w.mv[mi].id], f = m.fx;
          if (f.all || (!m.p && !f.st && !f.rst && !f.heal)) return { type: 'move', mi, tg: 0 };
          const side = f.heal ? 0 : 1, c = b.act[side].map((t, i) => b.ok(t) ? i : -1).filter(i => i >= 0); let t = c[0];
          if (c.length > 1) { t = await this.pickTarget(side, c, u, m); if (t === -1) continue; }
          return f.heal ? { type: 'move', mi, al: t } : { type: 'move', mi, tg: t };
        }
      }
      if (cmd === 1) { const i = await run(new ArsenalScene({ mode: 'swap', battle: this, ban: this.banned(used) })); if (i >= 0) return { type: 'swap', to: i }; }
      if (cmd === 2) {
        const id = await run(new BagScene({ battle: true })); if (!id) continue; const it = ITEMS[id];
        if (it.cat === 'sello') { if (!b.wild) { this.mode = 'msg'; await this.say('¡No puedes domar el arma de otro Portador!'); continue; } const c = b.act[1].map((t, i) => b.ok(t) ? i : -1).filter(i => i >= 0); const t = c.length > 1 ? await this.pickTarget(1, c, u, null) : c[0]; if (t === -1) continue; return { type: 'item', id, tg: t }; }
        const i = await run(new ArsenalScene({ mode: 'pick', title: `Usar ${it.n} en...` })); if (i >= 0) return { type: 'item', id, to: i };
      }
      if (cmd === 3) { if (!b.wild) { sfx('deny'); this.mode = 'msg'; await this.say('¡No puedes huir de un duelo!'); continue; } return { type: 'run' }; }
    }
  }
  pickTarget(side, c, u, m) { return new Promise(res => { this.mode = 'target'; this.tgt = { side, c, i: 0, u, m, res: v => { this.tgt = null; res(v); } }; }); }

  /* ---------- mensajes ---------- */
  say(t, hold = 560) { this.mode = 'msg'; this.msg = t; this.typed = 0; return new Promise(r => this.msgP = { r, hold: hold / (G.opts.fast ? 2 : 1), t: 0 }); }
  key(a) {
    if (this.list) return this.list.key(a);
    if (this.tgt) { const T = this.tgt; if (a === 'a') { sfx('ok'); T.res(T.c[T.i]); } else if (a === 'b') { sfx('back'); T.res(-1); } else if (a in DIRS) { sfx('move'); const fwd = a === 'right' || a === 'down'; T.i = (T.i + (fwd ? 1 : T.c.length - 1)) % T.c.length; } return; }
    if (this.msgP && (a === 'a' || a === 'b')) { if (this.typed < this.msg.length) this.typed = this.msg.length; else this.msgP.t = 1e9; }
  }
  tap() { this.key('a'); }
  update(dt) {
    Parts.update(dt); if (this.shake > 0) this.shake -= dt; this.pops = this.pops.filter(p => (p.t += dt) < 900); this.fx = this.fx.filter(f => (f.t += dt) < f.d);
    this.L.forEach((l, s) => l.update(dt, this.slots[s].map(u => u && u.w)));
    /* brasas del ambiente */
    if ((this.pt2 += dt) > 170 && !OPTS.calm) { this.pt2 = 0; const v = { volcan: '#ff9848', ruinas: '#e8f4ff', santuario: '#90f0ff', bosque: '#b8f078', bastion: '#ffc890' }[this.o.bg] || '#ffe0a0', nieve = this.o.bg === 'ruinas'; Parts.add({ x: Math.random() * View.W, y: nieve ? 0 : this.SH * (.45 + Math.random() * .5), vx: (Math.random() - .5) * 16, vy: nieve ? 26 : -12 - Math.random() * 14, d: 2200, s: 2, c: v, sw: 1, k: 'q' }); }
    for (const [, D] of this.disp) { if (D.fl > 0) D.fl -= dt; D.blink += dt; }
    if (this.msgP) { if (this.typed < this.msg.length) this.typed += dt / (G.opts.fast ? 9 : 17); else if ((this.msgP.t += dt) > this.msgP.hold) { const r = this.msgP.r; this.msgP = null; r(); } }
    if ((this.pt += dt) > 110) { this.pt = 0; const l = this.slots.flat().filter(u => u && this.d(u).sc > .9 && this.d(u).vis > .5); if (l.length) { const u = pickR(l), c = this.center(u); Parts.aura(pickR(u.w.t), c.x, c.y, c.size); } }
  }

  /* ---------- reproducción de eventos ---------- */
  async play(evs) {
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i], D = e.u ? this.d(e.u) : null;
      switch (e.k) {
        case 'msg': await this.say(e.text); break;
        case 'sfx': sfx(e.s); break;
        case 'move': await this.animMove(e); break;
        case 'hit': await this.animHit(e, evs[i + 1]?.k === 'hit'); break;
        case 'miss': { sfx('miss'); const L = this.L[e.u.s]; await this.tw(240, t => { L.sx = Math.sin(t * Math.PI) * (e.u.s ? 20 : -20); }); L.sx = 0; this.pop(e.u, 'Esquivó', '#d8e8ff'); break; }
        case 'block': { sfx('block'); const c = this.center(e.u), sl = this.slots[e.u.s].indexOf(e.u), L = this.L[e.u.s]; if (sl >= 0) L.mueve(sl, { x: sl ? 14 : -6, y: -8 }, 90).then(() => L.mueve(sl, {}, 220)); this.fx.push({ k: 'shield', x: c.x, y: c.y, r: c.size * .55, t: 0, d: 380 }); await this.w(260); break; }
        case 'hp': { if (e.heal) { sfx('heal'); const c = this.center(e.u); for (let k = 0; k < 14; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size, y: c.y + c.size * .4, vy: -40 - Math.random() * 40, d: 600, c: k & 1 ? '#a0ffb0' : '#ffffff', k: 'star' }); if (e.heal > 1) this.pop(e.u, '+' + e.heal, '#90f890'); } else { D.fl = 200; sfx('weak'); this.pop(e.u, e.dm, '#ffffff'); } await this.hpTo(D, e.hp); break; }
        case 'boost': { sfx(e.up ? 'buff' : 'debuff'); const c = this.center(e.u); for (let k = 0; k < 16; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size * .9, y: c.y + (e.up ? 1 : -1) * c.size * .4, vy: (e.up ? -1 : 1) * (40 + Math.random() * 40), d: 480, s: 3, c: e.up ? '#ff9060' : '#6090ff' }); await this.w(240); break; }
        case 'sta': { if (e.sta) { sfx('sta'); const c = this.center(e.u), t = { quemadura: 'fuego', toxina: 'natura', paralisis: 'rayo', escarcha: 'hielo', fractura: 'tierra', maldicion: 'sombra' }[e.sta]; Parts.burst(t, c.x, c.y, 14, .7); } D.sta = e.pulse ? D.sta : e.sta; await this.w(e.pulse ? 160 : 240); break; }
        case 'faint': { sfx('faint'); if (!e.s) buzz(140, .8); const c = this.center(e.u), L = this.L[e.s]; L.mueve(e.sl, { x: -8, y: 10, a: 20 }, 160); for (let q = 0; q < 14; q++) Parts.add({ x: c.x, y: c.y, vx: (Math.random() - .5) * 150, vy: -50 - Math.random() * 90, g: 320, d: 620, s: 3, r: TYPES[e.u.w.t[0]].r }); await this.tw(460, t => { D.ox = (e.s ? 14 : -14) * t; D.oy = -Math.sin(t * 2.2) * 20 + t * t * 46; D.gira = t * 300; D.vis = 1 - t ** 3; }); this.slots[e.s][e.sl] = null; this.modo[e.s] = null; L.mueve(e.sl, {}, 240); break; }
        case 'out': { sfx('back'); const L = this.L[e.s]; L.mueve(e.sl, { x: e.sl ? -2 : -14, y: -26, a: 70 }, 200); await this.tw(220, t => D.sc = 1 - t); this.slots[e.s][e.sl] = null; this.modo[e.s] = null; break; }
        case 'in': { D.hp = e.u.w.hp; D.mx = maxHp(e.u.w); D.sta = e.u.w.sta; if (e.s) seeDex(e.u.w, 1); await this.deploy(e.u, e.s, e.sl); break; }
        case 'xp': { if (this.slots[0].includes(e.u)) { sfx('xp'); const a = e.ups ? 1 : e.to; await this.tw(360, t => D.xp = lerp(e.from, a, t)); if (e.ups) D.xp = 0; } else D.xp = e.to; D.xpTo = e.to; break; }
        case 'lvl': { sfx('lvl'); D.lv = e.up.lv; D.mx = e.up.now[0]; D.hp = Math.min(D.mx, D.hp + e.up.now[0] - e.up.old[0]); D.xp = D.xpTo ?? 0; if (this.slots[0].includes(e.u)) { const c = this.center(e.u); Parts.burst('luz', c.x, c.y, 24); this.lvl = { up: e.up, w: e.u.w }; await this.say(`¡${wName(e.u.w)} alcanzó el nivel ${e.up.lv}!`, 1100); this.lvl = null; if (evs[i + 1]?.k === 'msg') i++; } break; }
        case 'learn': await learnMove(e.w, e.id, t => this.say(t)); break;
        case 'seal': await this.animSeal(e); break;
      }
    }
  }
  hpTo(D, hp) { const a = D.hp; return this.tw(clamp(Math.abs(a - hp) / D.mx * 900, 140, 620), t => D.hp = lerp(a, hp, t)).then(() => D.hp = hp); }
  pop(u, t, c) { const p = this.center(u); this.pops.push({ x: p.x, y: p.y - 8, s: String(t), c, t: 0 }); }
  /* Cada oficio pega a su manera. Gestos de la mano: carga y remate; el ángulo del remate es absoluto */
  async animMove({ u, m, tg }) {
    const L = this.L[u.s], i = Math.max(0, this.slots[u.s].indexOf(u)), g = L.guardia(i, u.w), cl = claseArma(u.w.f), foes = tg.filter(t => t.s !== u.s), dir = u.s ? -1 : 1, me = this.donde(u.s), ot = this.donde(1 - u.s), a = v => v - g[2], dentro = i ? 0 : 30, mv = (to, ms, f) => L.mueve(i, to, ms, f), sua = t => 1 - (1 - t) ** 3; if (L.rec) await L.rec;
    const vuelve = ms => { L.rec = Promise.all([mv({}, ms, sua), this.tw(ms, t => { L.ox = lerp(L.ox, 0, t); L.oy = lerp(L.oy, 0, t); })]).then(() => { L.ox = L.oy = 0; L.rec = null; }); };
    if (m.c === 'est' && !foes.length) { sfx(m.t === 'forja' ? 'buff' : m.t); mv({ x: -4, y: -24, a: a(90) }, 200, sua); await this.w(170); for (const t of tg) { const c = this.center(t); Parts.burst(m.t, c.x, c.y, 18, .8); } await this.w(260); vuelve(200); return; }
    if (m.c === 'fis' && !m.fx.far) {
      const fin = -20, G_ = { tajo: [{ x: -14, y: -24, a: a(128) }, { x: 12 + dentro, y: 6, a: a(fin) }, 130, 85], mazazo: [{ x: -16, y: -34, a: a(142) }, { x: 10 + dentro, y: 12, a: a(fin - 14) }, 220, 95], estocada: [{ x: -22, y: -4, a: a(2) }, { x: 14 + dentro, y: -6, a: a(2) }, 150, 70], golpe: [{ x: -20, y: 2, a: u.w.f === 'escudo' ? 0 : a(30) }, { x: 16 + dentro, y: -6, a: u.w.f === 'escudo' ? 0 : a(4) }, 130, 70], conjuro: [{ x: -10, y: -26, a: a(120) }, { x: 10 + dentro, y: 0, a: a(fin + 20) }, 160, 90], tiro: [{ x: -14, y: -14, a: 60 }, { x: 14 + dentro, y: 0, a: a(fin + 14) }, 130, 85] }[cl], [car, rem, tc, tr] = G_;
      const DX = (ot.x - me.x) - dir * 58 * me.u, DY = u.s ? 16 : (ot.y - me.y) * .55; mv(car, tc, sua); await this.tw(tc, t => { L.ox = -dir * 6 * t; }); sfx('throw'); for (let q = 0; q < 8; q++) Parts.add({ x: me.x + (Math.random() - .5) * 26, y: Math.min(me.y, this.SH - 4), vx: -dir * (20 + Math.random() * 50), vy: -10 - Math.random() * 24, d: 380, s: 4, c: q & 1 ? '#b8a890' : '#80705c' });
      await this.tw(cl === 'mazazo' ? 170 : 120, t => { const q = t * t; L.ox = lerp(-dir * 6, DX, q); L.oy = DY * q - Math.sin(t * Math.PI) * (cl === 'mazazo' ? 26 : 8); }); L.golpe = i; const R = TYPES[m.t === 'forja' ? u.w.t[0] : m.t].r;
      await mv(rem, tr, t => t * t); const marca = (q, esp) => { for (const t of foes) { const c = this.center(t); this.fx.push({ k: cl === 'mazazo' || cl === 'golpe' ? 'impact' : cl === 'estocada' ? 'thrust' : 'slash', x: c.x, y: c.y, r: c.size * q, t: 0, d: 280, R, dir: esp ? -dir : dir }); if (m.t !== 'forja') Parts.burst(m.t, c.x, c.y, 16); else Parts.burst('forja', c.x, c.y, 8, 1.1); } }; marca(.85); sfx(m.t); if (m.p >= 100 || cl === 'mazazo') this.shake = m.p >= 100 ? 280 : 140;
      /* con las dos manos listas, la otra remata en cruz los golpes fuertes o la danza de filos */
      const j = 1 - i, otra = this.slots[u.s][j], es = this.b.estilo(u.s); if (otra && es && (m.p >= 80 || es === ESTILOS['filo+filo'])) { const g2 = L.guardia(j, otra.w); L.golpe = j; await L.mueve(j, { x: 8 + (j ? 0 : 30), y: j ? -4 : 4, a: fin + 26 - g2[2] }, 90, t => t * t); marca(.7, true); L.mueve(j, {}, 260, sua); }
      await this.w(m.p >= 100 ? 130 : 80); L.golpe = -1; vuelve(240); return;
    }
    /* a distancia: apunta con el arco o alza el arma, junta fuerza y dispara */
    const tiro = m.fx.far, from = this.center(u); mv(tiro ? { x: 6 + dentro, y: -10, a: a(6) } : { x: -2, y: -30, a: a(86) }, 200, sua); if (tiro && u.w.f === 'arco' && !this.slots[u.s][1 - i]) L.mueve(1 - i, { x: 24, y: -8 }, 200, sua);
    for (let q = 0; q < 16; q++) { const v = Math.random() * 6.28; Parts.add({ x: from.x + Math.cos(v) * 34, y: from.y - 14 * me.u + Math.sin(v) * 34, vx: -Math.cos(v) * 100, vy: -Math.sin(v) * 100, d: 320, r: TYPES[m.t].r, s: 2 }); }
    await this.w(290); L.golpe = i; mv(tiro ? { x: -4, y: -8, a: a(14) } : { x: 10 + dentro, y: -8, a: a(6) }, 90); this.tw(110, t => { L.ox = (tiro ? -5 : 7) * dir * t; }); sfx(m.t);
    await Promise.all(foes.map(t => { const c = this.center(t), f = { k: tiro ? 'arrow' : 'orb', x: from.x, y: from.y, r: m.p >= 100 ? 10 : 7, t: 0, d: 9999, R: TYPES[m.t === 'forja' && tiro ? u.w.t[0] : m.t].r, dir }; this.fx.push(f); return this.tw(tiro ? 200 : 300, q => { f.x = lerp(from.x, c.x, q); f.y = lerp(from.y, c.y, q) - Math.sin(q * Math.PI) * (tiro ? 6 : 16); if (!tiro) Parts.add({ x: f.x, y: f.y, r: TYPES[m.t].r, d: 260, s: 3, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20 }); }).then(() => { f.d = 0; Parts.burst(m.t, c.x, c.y, m.p >= 100 ? 34 : 20, m.p >= 100 ? 1.5 : 1); }); }));
    L.golpe = -1; if (tiro) L.mueve(1 - i, {}, 200); vuelve(220); if (m.p >= 100) { this.shake = 320; this.flash = { c: TYPES[m.t].r[1], t: 180 }; tween(180, t => { if (this.flash) this.flash.t = 180 * (1 - t); }).then(() => this.flash = null); }
  }
  async animHit(e, more) {
    const D = this.d(e.u); if (!e.u.s) buzz(e.crit || e.eff > 1 ? 60 : 25, e.crit ? .9 : .4); sfx(e.eff > 1 ? 'super' : e.eff < 1 ? 'weak' : 'hit'); if (e.crit) { sfx('crit'); this.shake = 200; } if (e.eff > 1) this.shake = Math.max(this.shake, 180);
    D.fl = 280; this.pop(e.u, e.dm, e.crit ? '#ffe060' : e.eff > 1 ? '#ff9868' : e.eff < 1 ? '#c0c8d0' : '#ffffff'); if (e.crit || e.eff > 1) { const c = this.center(e.u); Parts.burst('forja', c.x, c.y, 10, 1.3); }
    /* el arma recibe y el cuerpo se dobla; en un crítico todo se congela un instante */
    const L = this.L[e.u.s], k = this.slots[e.u.s].indexOf(e.u), em = e.u.s ? 1 : -1, fz = e.crit || e.eff > 1 ? 12 : 7; if (e.crit) await this.w(70); if (k >= 0 && !L.rec) L.mueve(k, { x: -9, y: 4, a: 26 }, 60).then(() => L.mueve(k, {}, 240));
    this.tw(260, t => { L.sx = em * fz * Math.sin(t * Math.PI) + Math.sin(t * 26) * 2 * (1 - t); }).then(() => L.sx = 0); if (more) { this.hpTo(D, e.hp); await this.w(170); } else { await this.hpTo(D, e.hp); await this.w(90); }
  }
  async animSeal(e) {
    const D = this.d(e.u), c = this.center(e.u), H0 = this.L[0]; H0.mueve(0, { x: 4, y: -26, a: 40 }, 160).then(() => H0.mueve(0, {}, 260)); const a = this.donde(0), f = { k: 'seal', id: e.id, x: a.x, y: a.y - 80 * a.u, t: 0, d: 1e9, rot: 0 }; this.fx.push(f); sfx('throw'); const gy = this.donde(1).y - 2;
    await this.tw(420, t => { f.x = lerp(a.x, c.x, t); f.y = lerp(a.y - 80 * a.u, c.y, t) - Math.sin(t * Math.PI) * 34; f.rot = t * 12; }); f.rot = 0; sfx('burst'); D.fl = 300; Parts.burst('luz', c.x, c.y, 16); await this.tw(300, t => D.sc = 1 - t); await this.tw(260, t => f.y = lerp(c.y, gy, t * t)); sfx('bump'); await this.w(260);
    for (let i = 0; i < Math.max(e.ok ? 3 : 0, e.sh); i++) { sfx('shake'); await this.tw(260, t => { f.x = c.x + Math.sin(t * Math.PI * 2) * 4; f.rot = Math.sin(t * Math.PI * 2); }); await this.w(300); }
    if (e.ok) { sfx('catch'); f.ok = true; for (let i = 0; i < 12; i++) Parts.add({ x: f.x, y: f.y, vx: Math.cos(i * .52) * 60, vy: Math.sin(i * .52) * 60 - 20, d: 700, c: '#ffe880', k: 'star' }); await this.w(900); this.slots[1][this.slots[1].indexOf(e.u)] = null; f.d = 0; f.t = 1; }
    else { sfx('burst'); f.d = 0; f.t = 1; Parts.burst(e.u.w.t[0], c.x, c.y, 22); await this.tw(200, t => D.sc = t); }
  }

  /* ---------- dibujo ---------- */
  peleador(cx, s) {
    const L = this.L[s], p = this.donde(s), sl = this.slide * (s ? 1 : -1) * View.W * .6, U = this.slots[s]; shadow(cx, p.x + L.ox + L.sx + sl, Math.min(p.y - 1, this.SH - 3) + L.oy, 30 * p.u, 6 * p.u, .34 * L.vis);
    L.dibuja(cx, p.x + sl, p.y, p.u, U.map(u => u && u.w), U.map(u => u && this.d(u)));
  }
  /* presentación del duelo: franjas de cine y nombre del rival */
  drawTelon(cx, W, H) {
    const t = this.telon, tr = this.o.tr, h = Math.round(H * .07 * t), y = Math.round(H * .66), C = TUNICS[tr.look.tunic]; box(0, 0, W, h, '#08060e'); box(0, H - h, W, h, '#08060e'); const x = Math.round((1 - t) * -W);
    for (let j = 0; j < 30; j++) box(x + (j >> 1) - 10, y + j, W + 20, 1, j < 2 || j > 27 ? '#f0c858' : mix(C[2], '#0c0814', .45 + j / 90)); cx.save(); cx.translate(x + W / 2, y + 5); cx.scale(2, 2); textC(fit(tr.n, W / 2 - 8), 0, -2, '#fff6dc', '#180c18'); cx.restore(); if (tr.boss) textC('Gran duelo', x + W / 2, y - 14, '#ffd870', '#180c18');
  }
  panel(cx, u, x, y, w, h, s) {
    const D = this.d(u), sel = this.actor === u && this.mode !== 'msg', hot = this.tgt && this.tgt.side === s && this.slots[s][this.tgt.c[this.tgt.i]] === u; x = Math.round(x + this.slide * (s ? -1 : 1) * 140); y = Math.round(y);
    const fr = hot ? '#c83c28' : sel ? '#d8a850' : '#5e4a34'; box(x + 1, y + 1, w, h, 'rgba(16,20,36,.35)'); box(x + 1, y, w - 2, h, fr); box(x, y + 1, w, h - 2, fr); box(x + 1, y + 1, w - 2, h - 2, '#1a171f'); box(x + 1, y + h - 3, w - 2, 2, '#120f16'); box(s ? x + 1 : x + w - 4, y + 1, 3, h - 2, TYPES[u.w.t[0]].c); if (u.w.t[1]) box(s ? x + 1 : x + w - 4, y + h / 2, 3, h / 2 - 1, TYPES[u.w.t[1]].c);
    const ix = x + (s ? 7 : 5), iw = w - 13, nv = 'Nv' + D.lv, mano = this.slots[s][0] === u ? 'D' : 'I'; box(ix - 1, y + 3, 8, 9, '#5e4a34'); textC(mano, ix + 3, y + 1, '#ffe8a8', null); text(fit(wName(u.w), iw - textW(nv) - 14), ix + 10, y + 1); textR(nv, ix + iw, y + 1, '#b09c7c', SH_D); const r = D.hp / D.mx;
    const nw = s ? 0 : textW(`${Math.ceil(D.hp)}`) + 4; hpBar(ix + (D.sta ? 23 : 0), y + 15, iw - (D.sta ? 23 : 0) - nw, r, false); if (D.sta) staTag(D.sta, ix, y + 12); if (!s) { textR(String(Math.ceil(D.hp)), ix + iw, y + 10); xpBar(ix, y + h - 5, iw, D.xp); }
  }
  drawFx(cx) {
    for (const f of this.fx) {
      const t = clamp(f.t / f.d, 0, 1), R = f.R || [], x = f.x, y = f.y;
      /* media luna: filo blanco, cuerpo del color del elemento y estela */
      if (f.k === 'slash') { const rr = f.r * 1.25, cxx = x - f.dir * rr * .62, cy = y + rr * .5; for (let i = 0; i < 64; i++) { const q = i / 63, a = clamp((t * 2.6 - q) * 5, 0, 1) * clamp((q - (t * 2.2 - 1.2)) * 5, 0, 1); if (a <= 0) continue; const an = -1.75 + q * 2.1, g = Math.sin(q * Math.PI) ** .8 * 13 * a, dx = Math.cos(an) * f.dir, dy = Math.sin(an); for (let k = 0; k < g; k += 1.2) { const u = k / g; box(par(cxx + dx * (rr - k)), par(cy + dy * (rr - k)), 1.5, 1.5, u < .28 ? '#ffffff' : u < .55 ? R[0] : u < .8 ? R[1] : R[2]); } } }
      if (f.k === 'impact') { const r = f.r * (.4 + t * .8); for (let i = 0; i < 8; i++) { const a = i * .785 + .3; for (let k = 0; k < 7; k++) { const q = r * (.35 + k * .1); box(x + Math.cos(a) * q, y + Math.sin(a) * q * .8, 3 - (k >> 1) + (t < .5 ? 1 : 0), 3 - (k >> 1) + (t < .5 ? 1 : 0), k < 3 ? '#ffffff' : R[1]); } } if (t < .4) { cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(x, y, r * .32, 0, 7); cx.fill(); } }
      if (f.k === 'thrust') for (let i = -1; i < 2; i++) { const q = clamp(t * 2 - Math.abs(i) * .2, 0, 1), l = f.r * 1.6 * q * (1 - t * .5); for (let k = 0; k < l; k += 2) box(x + (k - f.r * .8) * f.dir, y - (k - f.r * .8) * .6 + i * 8, 3, i ? 1 : 3, k > l * .6 ? '#ffffff' : R[1]); }
      if (f.k === 'orb') { const s = f.r + Math.sin(f.t / 30); for (const [k, c] of [[1.5, R[3]], [1.15, R[2]], [.8, R[1]], [.45, '#ffffff']]) { const q = Math.round(s * k); for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); box(x - w, y + j, w * 2, 1, c); } } }
      if (f.k === 'arrow') { for (let k = 0; k < 16; k++) box(x - k * f.dir, y + k * .5, 2, 1, k < 3 ? R[1] : k > 12 ? R[2] : '#e8d0a0'); box(x - 1, y - 1, 4, 3, '#ffffff'); }
      if (f.k === 'shield') { cx.strokeStyle = t < .5 ? '#ffffff' : '#90c8ff'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i <= 6; i++) cx.lineTo(Math.round(x + Math.cos(i * 1.047 + .52) * f.r * (1 + t * .2)), Math.round(y + Math.sin(i * 1.047 + .52) * f.r * (1 + t * .2))); cx.globalAlpha = 1 - t; cx.stroke(); cx.globalAlpha = 1; }
      if (f.k === 'seal') { const im = itemIcon(f.id); cx.save(); cx.translate(Math.round(x), Math.round(y)); cx.rotate(Math.round((f.rot || 0) * 2) / 2 * .4); cx.drawImage(im, -8, -8); cx.restore(); }
    }
    for (const p of this.pops) { const t = p.t / 900, y = p.y - Math.sin(Math.min(1, t * 2) * 1.57) * 16; if (t > .8 && Math.floor(p.t / 40) & 1) continue; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) textC(p.s, p.x + a, y + b, '#28202c'); textC(p.s, p.x, y, p.c); }
  }
  draw(cx) {
    const W = View.W, SH = this.SH, b = this.b, n = b.n, PH = View.H - SH; cx.save(); if (this.shake > 0 && !OPTS.calm) cx.translate(Math.round(Math.sin(this.shake / 14) * 3), Math.round(Math.cos(this.shake / 11) * 2));
    cx.drawImage(battleBg(this.o.bg, W, SH), 0, 0);
    const p1 = this.donde(1), hc = TYPES[this.slots[1][0]?.w.t[0] || this.o.foe[0].t[0]].r[2]; if (!OPTS.calm) { const im = resplandor(hc, Math.round(92 * p1.u)); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (.5 + Math.sin(Clock.t / 500) * .08) * this.L[1].vis * (1 - this.slide); cx.drawImage(im, Math.round(p1.x - im.width / 4), Math.round(p1.y - 58 * p1.u - im.height / 4)); cx.restore(); }
    this.peleador(cx, 1); this.peleador(cx, 0);
    Parts.draw(cx); this.drawFx(cx);
    const pw = Math.min(116, W * .45); let py = 4; for (let k = 0; k < n; k++) { const u = this.slots[1][k]; if (u) { const h = 21; this.panel(cx, u, 4, py, pw, h, 1); if (this.tgt?.side === 1) { const kk = k; zone(4, py, pw, h, () => this.tapT(kk)); } } py += 23; }
    const ph = 25; let qy = this.myTop; for (let k = 0; k < n; k++) { const u = this.slots[0][k]; if (u) { this.panel(cx, u, W - pw - 4, qy, pw, ph, 0); if (this.tgt?.side === 0) { const kk = k; zone(W - pw - 4, qy, pw, ph, () => this.tapT(kk)); } } qy += ph + 1; }
    const e0 = b.estilo(0), e1 = b.estilo(1), ea = 1 - this.slide; if (ea > .9) { if (e1 && SH > 140 && this.slots[1][0] && this.slots[1][1]) text(e1.n, 6, 50, '#ffc0a8', '#1c1018'); if (e0 && this.slots[0][0] && this.slots[0][1]) textR(e0.n, W - 6, this.myTop - 13, '#ffe8a0', '#1c1018'); }
    if (this.flash && !OPTS.calm) { cx.globalAlpha = this.flash.t / 260; box(0, 0, W, SH, this.flash.c); cx.globalAlpha = 1; } cx.restore();
    if (this.tgt) for (const k of this.tgt.c) { const p = this.punto(this.tgt.side, k); zone(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, () => this.tapT(k), () => this.tgt && (this.tgt.i = this.tgt.c.indexOf(k))); if (this.tgt.c[this.tgt.i] === k) textC('▼', p.x, p.y - p.size / 2 - 12 + Math.sin(Clock.t / 120) * 2, '#f04830', '#ffffff'); }
    this.drawBottom(0, SH, W, PH); if (this.telon > 0) this.drawTelon(cx, W, View.H); if (this.lvl) this.drawLvl(W, SH);
  }
  tapT(k) { const T = this.tgt; if (!T) return; T.i = T.c.indexOf(k); sfx('ok'); T.res(k); }
  drawBottom(x, y, w, h) {
    win(x, y, w, h, 'noche'); const L = '#f8f8f0', S = '#16222c', tall = h > 80, back = (X, Y, W, H) => { button(X, Y, W, H, 'Volver', false, { c: '#5c6470' }); zone(X, Y, W, H, () => this.key('b')); };
    if (this.mode === 'msg') { let k = Math.floor(this.typed); wrap(this.msg, w - 24).slice(0, 5).forEach((l, i) => { text(l, 12, y + 9 + i * 14, L, S, Math.max(0, k)); k -= l.length + 1; }); return; }
    const u = this.actor;
    if (this.mode === 'cmd' && this.list) {
      const q = `¿Qué hará ${wName(u.w)}?`; if (tall) { text(fit(q, w - 20), 12, y + 7, L, S); this.list.rh = Math.floor((h - 30) / 2); this.list.draw(6, y + 21, w - 12, h - 28); }
      else { const bw = Math.min(170, Math.floor(w * .56)); wrap(q, w - bw - 22).slice(0, 3).forEach((l, i) => text(l, 11, y + 8 + i * 13, L, S)); this.list.rh = Math.floor((h - 10) / 2); this.list.draw(w - bw - 4, y + 5, bw, h - 10); }
    }
    if (this.mode === 'moves' && this.list) {
      const it = this.list.items[this.list.cur], m = it.m, t = this.b.field(1), ef = t.length ? effLabel(this.b, u, m, t[0]) : ['', L], info = (X, Y, W) => { typeTag(m.t, X, Y + 1, 36); text(CAT_N[m.c], X + 40, Y, L, S); };
      if (tall) { info(10, y + 7); text(`Usos ${it.pp}/${m.pp}`, 90, y + 7, L, S); if (t.length === 1) textR(ef[0], w - 10, y + 7, ef[1], S); const d = fit(describeMove(m), w - 24); text(d, 11, y + 20, '#b8d0dc', S); this.list.rh = Math.floor((h - 58) / 2); this.list.draw(6, y + 33, w - 12, h - 58 + 2); back(w - 58, y + h - 22, 50, 16); text(m.p ? `Potencia ${m.p}${m.fx.hits ? ' por golpe' : ''}` : 'Técnica de apoyo', 11, y + h - 19, '#f0d890', S); }
      else { const bw = w - 98; this.list.rh = Math.floor((h - 10) / 2); this.list.draw(5, y + 5, bw, h - 10); const X = bw + 8; info(X, y + 6); text(`${it.pp}/${m.pp}`, X, y + 19, it.pp ? L : '#ff8870', S); text(m.p ? `Pot ${m.p}` : '', X + 40, y + 19, '#f0d890', S); if (t.length === 1 || !m.p) text(ef[0], X, y + 32, ef[1], S); else if (m.fx.all) text('Barrido', X, y + 32, '#a8d8ff', S); }
    }
    if (this.mode === 'target' && this.tgt) { const T = this.tgt, tu = this.b.act[T.side][T.c[T.i]]; text(T.m ? `${T.m.n}: elige objetivo` : 'Elige qué arma domar', 12, y + 8, L, S); text(b_nm(tu), 12, y + 22, '#f0d890', S); if (T.m && T.side) { const e = effLabel(this.b, T.u, T.m, tu); text(e[0], 12, y + 35, e[1], S); if (this.b.behind(tu) && T.m.c === 'fis' && !T.m.fx.noLine) text('La cubre la otra mano', 80, y + 35, '#ffb070', S); } back(w - 60, y + 6, 52, tall ? 22 : 18); }
  }
  drawLvl(W, SH) { const { up, w } = this.lvl, x = W - 122, y = SH - 104; win(x, y, 118, 100); textC(fit(wName(w), 104), x + 59, y + 6); STAT_K.forEach((k, i) => { text(STAT_N[k], x + 9, y + 19 + i * 12); textR('+' + (up.now[i] - up.old[i]), x + 82, y + 19 + i * 12, '#d85030', SH_D); textR(up.now[i], x + 109, y + 19 + i * 12); }); }
}
const b_nm = u => `${wName(u.w)} Nv${u.w.lv}`;
const pickR = a => a[Math.floor(Math.random() * a.length)];
