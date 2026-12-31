/* ============================================================
   MÓDULO 11 · ESCENA DE COMBATE: presenta los eventos del motor
   ============================================================ */
const effLabel = (b, u, m, t) => {
  if (!m.p) return m.fx.st && t && immuneTo(t.w, m.fx.st[0]) ? ['Inmune', '#a8a8a8'] : ['Apoyo', '#a8d8ff'];
  const x = typeMult(m.t, t.w.t) * (m.c === 'fis' ? famMult(u.w.f, t.w.f) : 1);
  return x >= 1.45 ? ['Súper eficaz', '#8cf078'] : x > 1.05 ? ['Ventaja', '#c8f088'] : x < .6 ? ['Muy débil', '#ff8870'] : x < .95 ? ['Poco eficaz', '#ffb070'] : ['Normal', '#f0f0f0'];
};
/* Fondo de combate por zona */
function battleBg(id, W, H) {
  return Tiles.get(`bbg_${id}_${W}_${H}`, W, H, c => {
    const hz = Math.round(H * .38), S = {
      pradera: [['#68b8f8', '#90d0fc', '#b8e8fc', '#e0f8f0'], ['#a8e888', '#90dc78', '#7ccc68'], '#5cb858'], bosque: [['#184838', '#28604a', '#3c7c58', '#589c68'], ['#7cc870', '#68b464', '#54a058'], '#3c8848'],
      volcan: [['#38182c', '#6c2430', '#b04030', '#f08840'], ['#8c6058', '#785048', '#64403c'], '#4c2c34'], ruinas: [['#304878', '#4c70a8', '#80a8d4', '#c8e4f4'], ['#f0f8ff', '#dcecfa', '#c4daf0'], '#a4c0e0'],
      bastion: [['#40305c', '#685088', '#a87ca0', '#f0b8a0'], ['#d8d0d4', '#c4bcc4', '#b0a8b4'], '#8c849c'], santuario: [['#0c1030', '#141c48', '#1c2c60', '#2c4480'], ['#6470a0', '#545e8c', '#444c78'], '#343a64']
    }[id] || null, [sky, gr, dk] = S; const n = 12;
    for (let i = 0; i < n; i++) { const t = i / (n - 1) * (sky.length - 1), a = Math.floor(t); px(c, 0, Math.floor(hz * i / n), W, Math.ceil(hz / n) + 1, mix(sky[a], sky[Math.min(a + 1, sky.length - 1)], t - a)); }
    const R = mulberry(id.length * 77 + 5);
    if (id === 'pradera') { for (let i = 0; i < 5; i++) { const x = R() * W, y = R() * hz * .5 + 4; for (const [dx, dy, w] of [[0, 3, 26], [5, 0, 14], [-4, 6, 34]]) px(c, x + dx, y + dy, w, 3, '#ffffff'); } for (let x = 0; x < W; x += 4) { const h = Math.round((9 + Math.sin(x / 26) * 6 + Math.sin(x / 9) * 1.5) / 2) * 2; px(c, x, hz - h, 4, h, '#78c890'); const g = Math.round((4 + Math.sin(x / 15 + 2) * 3) / 2) * 2; px(c, x, hz - g, 4, g, '#5cb070'); } }
    if (id === 'bosque') for (let l = 0; l < 2; l++) for (let x = -8; x < W; x += l ? 17 : 11) { const w = l ? 7 : 4, X = x + R() * 5 | 0; px(c, X, 0, w, hz, l ? '#1c3c34' : '#2c5848'); px(c, X, 0, 1, hz, l ? '#34604c' : '#447860'); for (let k = 0; k < 5; k++) px(c, X - 7 + R() * 14, R() * hz * .4, 9, 5, l ? '#1c5038' : '#387850'); }
    if (id === 'volcan') { const cx = W * .5; for (let y = 0; y < hz - 5; y++) { const w = 9 + y * 1.5; px(c, cx - w, y + 5, w * 2, 1, '#4c2434'); px(c, cx + w * .3, y + 5, w * .7, 1, '#341828'); if (y < 26) px(c, cx - 3 + Math.sin(y / 3) * 3, y + 5, 3, 1, y & 2 ? '#ffd050' : '#f87830'); } px(c, cx - 9, 3, 18, 3, '#ffb040'); for (let i = 0; i < 22; i++) px(c, R() * W, R() * hz, 1, 1, '#ffb050'); }
    if (id === 'ruinas') { for (let x = 0; x < W; x++) { const h = 16 + Math.abs((x * 1.1 % 46) - 23) * .9; px(c, x, hz - h, 1, h, '#8cb0d8'); px(c, x, hz - h, 1, 4, '#ffffff'); } for (const x of [W * .12, W * .4, W * .87]) { px(c, x, hz - 28, 8, 28, '#6c8cb8'); px(c, x, hz - 28, 2, 28, '#b8d4ec'); px(c, x - 2, hz - 30, 12, 3, '#d8ecf8'); } for (let i = 0; i < 26; i++) px(c, R() * W, R() * hz, 1, 1, '#ffffff'); }
    if (id === 'bastion') { px(c, 0, hz - 26, W, 26, '#54486c'); for (let x = 0; x < W; x += 14) px(c, x, hz - 32, 8, 7, '#54486c'); for (let x = 0; x < W; x += 9) for (let y = 0; y < 4; y++) px(c, x + (y & 1) * 4, hz - 24 + y * 6, 1, 5, '#443a5c'); for (let x = 22; x < W; x += 74) { px(c, x, hz - 24, 12, 20, '#b03048'); px(c, x, hz - 24, 12, 2, '#f0c850'); px(c, x + 4, hz - 17, 4, 7, '#f0c850'); } }
    if (id === 'santuario') for (let x = 10; x < W; x += 52) { px(c, x, 0, 12, hz, '#2c3868'); px(c, x, 0, 3, hz, '#4c60a0'); px(c, x + 20, hz * .3, 5, 5, '#68e8f8'); px(c, x + 21, hz * .3 + 1, 3, 3, '#ffffff'); }
    px(c, 0, hz, W, 1, dk); let y = hz + 1, i = 0; while (y < H) { const h = 2 + i; px(c, 0, y, W, h, gr[i % 2 ? 1 : 0]); y += h; i++; if (i > 5) px(c, 0, y, W, 1, gr[2]); }
    for (let k = 0; k < 40; k++) { const X = R() * W | 0, Y = hz + 6 + R() * (H - hz - 6) | 0; px(c, X, Y, 3, 1, gr[2]); px(c, X + 1, Y - 1, 1, 1, gr[2]); }
    this_plat(c, W * .74, H * .5, W * .21, gr, dk); this_plat(c, W * .26, H * .985, W * .25, gr, dk);
    c.globalCompositeOperation = 'multiply'; for (let y = 0; y < H; y += 4) px(c, 0, y, W, 4, mix(mix(NOCHE[id][1], '#181838', .3), mix(NOCHE[id][0], '#ffffff', .2), clamp(y / H * 2.2 - .5, 0, 1)));
  });
}
function this_plat(c, x, y, r, gr, dk) { const ry = Math.round(r * .13) * 2; x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; for (let j = -ry; j < ry; j += 2) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - ((j + 1) / ry) ** 2)) / 4) * 4; if (w) px(c, x - w, y + j, w * 2, 2, j > ry * .7 ? dk : j < -ry * .8 ? mix(gr[2], '#ffffff', .55) : mix(gr[2], '#ffffff', (j & 7) < 4 ? .26 : .16)); } }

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
      const k = p.t / p.d, c = p.c || p.r[Math.min(4, Math.floor(k * 4.4))], x = par(p.x), y = par(p.y), s = Math.max(2, par(p.s * (1 - k * .6))); cx.fillStyle = c;
      if (p.k === 'star') { const n = k < .5 ? 2 : 1; cx.fillRect(x - n * 2 + 2, y, n * 4 - 2, 2); cx.fillRect(x, y - n * 2 + 2, 2, n * 4 - 2); } else if (p.k === 'leaf') { cx.fillRect(x, y, 4, 2); cx.fillRect(x + 2, y + 2, 2, 2); } else if (p.k === 'dash') cx.fillRect(x, y, 4 + s * 2, 2); else if (p.k === 'zap') { cx.fillRect(x, y, 2, 4); cx.fillRect(x + 2, y + 4, 2, 4); } else cx.fillRect(x, y, s, s);
    }
  }
};

class BattleScene {
  constructor(o) {
    this.o = o; const n = o.n; Parts.l = [];
    this.b = new Battle({ n, wild: !o.tr, mine: G.arsenal, foe: o.foe, foeName: o.tr?.n, ai: o.tr ? o.tr.ai ?? 1 : 0, heals: o.tr?.heals || 0, bag: G.bag });
    this.slots = [Array(n).fill(null), Array(n).fill(null)]; this.disp = new Map(); this.msg = ''; this.typed = 0; this.mode = 'msg'; this.shake = 0; this.fx = []; this.pops = []; this.hero = { x: 1, a: 1 }; this.foeT = { x: 1 }; this.slide = 1; this.pt = 0;
    this.b.team.flat().forEach(u => this.disp.set(u, { hp: u.w.hp, mx: maxHp(u.w), lv: u.w.lv, xp: xpRatio(u.w), sta: u.w.sta, ox: 0, oy: 0, vis: 1, sc: 1, fl: 0, blink: Math.random() * 4000 }));
  }
  d(u) { return this.disp.get(u); }
  w(ms) { return wait(ms / (G.opts.fast ? 1.8 : 1)); }
  tw(ms, f) { return tween(ms / (G.opts.fast ? 1.6 : 1), f); }
  get SH() { return View.portrait ? Math.round(View.H * .58) : View.H - (View.touch ? 60 : 54); }
  /* Pantallas bajas con seis armas: los paneles se juntan para no tapar a nadie */
  get tight() { return this.b.n === 3 && !View.portrait && this.SH < 140; }
  get myTop() { const n = this.b.n; return n === 1 ? this.SH - 47 : this.tight ? this.SH - n * 25 - 1 : this.SH - n * 26 - 3; }
  pos(s, k) {
    const W = View.W, H = this.SH, n = this.b.n, big = clamp(Math.round(H * .52), 60, 88); const size = n === 1 ? (s ? big - 4 : big + 6) : n === 2 ? 54 : s && this.tight ? clamp(this.myTop - 9, 36, 46) : 46;
    const cx = s ? W * .74 : W * .26, sp = n === 2 ? Math.min(29, W * .1) : Math.min(41, W * .15), i = n === 1 ? 0 : n === 2 ? k * 2 - 1 : [0, -1, 1][k];
    const front = n > 1 && k === 0; const fy = (s ? n > 1 && !View.portrait ? Math.min(H * .5, this.myTop - 3) : H * .5 : H * .985) + (n === 1 ? 4 : front ? 5 : -2); return { x: cx + (s ? i : -i) * sp * (n === 2 ? (s ? -1 : -1) : 1), y: fy, size };
  }
  center(u) { const k = this.slots[u.s].indexOf(u), p = this.pos(u.s, Math.max(0, k)); return { x: p.x, y: p.y - p.size * .5, size: p.size }; }

  /* ---------- flujo principal ---------- */
  async main() {
    const { o, b } = this, tr = o.tr; music(tr ? (tr.boss ? 'maestro' : 'batalla') : 'batalla'); fadeIn(200);
    await this.tw(700, t => this.slide = 1 - t);
    if (tr) { await this.say(`¡${tr.n} te desafía!`); await this.tw(300, t => this.foeT.x = 1 - t); this.foeT.off = true; for (let k = 0; k < b.n; k++) if (b.act[1][k]) await this.deploy(b.act[1][k], 1, k); }
    else { for (let k = 0; k < b.n; k++) if (b.act[1][k]) { this.slots[1][k] = b.act[1][k]; this.d(b.act[1][k]).sc = 1; } for (const u of b.field(1)) seeDex(u.w, 1); sfx('encounter'); await this.say(b.field(1).length > 1 ? '¡Un par de armas salvajes emerge del suelo!' : `¡${b.nm(b.act[1][0])} emerge entre chispas!`); }
    for (const u of b.team[1]) if (tr) seeDex(u.w, 1);
    const mine = b.field(0); await this.say(`¡Adelante, ${mine.map(u => wName(u.w)).join(' y ').replace(/ y (?=.* y )/g, ', ')}!`, 200);
    this.tw(300, t => this.hero.x = b.n > 1 ? 1 - t : 1 - t * .42); for (let k = 0; k < b.n; k++) if (b.act[0][k]) await this.deploy(b.act[0][k], 0, k);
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
      music('victoria');
      if (tr) { this.foeT.off = false; await this.tw(300, t => this.foeT.x = t); await this.say(tr.b, 900); const g = tr.gold; G.gold += g; sfx('coin'); await this.say(`¡Ganaste ${g} de oro!`); }
      else if (b.beaten.length) for (const w of b.beaten) { const d = dropsFor(w); G.gold += d.gold; for (const id in d.items) addItem(id, d.items[id]); const l = Object.keys(d.items).map(id => `${ITEMS[id].n}${d.items[id] > 1 ? ' ×' + d.items[id] : ''}`); await this.say(l.length ? `Entre las esquirlas hallaste ${l.join(' y ')}, y ${d.gold} de oro.` : `Recogiste ${d.gold} de oro.`); }
      for (const w of b.captured) { seeDex(w, 2); G.count.caught++; await this.say(`¡${wName(w)} ahora te reconoce como Portador!`); await ofreceNombre(w); const to = giveWeapon(w); if (to === 'box') await this.say('Tu cinturón está lleno. Fue enviada al Baúl de la Herrería.'); }
    }
    if (res === 'lose') { await this.say('¡Todas tus armas están desgastadas!', 700); }
    await fadeOut(260); this.done(res);
    for (const w of G.arsenal) if (w.hp > 0 && canEvolve(w) && res !== 'flee') await run(new EvolveScene(w));
    return res;
  }
  async deploy(u, s, k) { const p = this.pos(s, k), D = this.d(u); this.slots[s][k] = u; D.sc = 0; D.vis = 1; D.oy = 0; sfx('burst'); Parts.burst(u.w.t[0], p.x, p.y - p.size / 2, 18, 1.2); D.fl = 260; await this.tw(220, t => D.sc = t); await this.w(80); }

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
        case 'miss': { sfx('miss'); await this.tw(200, t => D.ox = Math.sin(t * Math.PI) * (e.u.s ? 16 : -16)); D.ox = 0; break; }
        case 'block': { sfx('block'); const c = this.center(e.u); this.fx.push({ k: 'shield', x: c.x, y: c.y, r: c.size * .55, t: 0, d: 380 }); await this.w(260); break; }
        case 'hp': { if (e.heal) { sfx('heal'); const c = this.center(e.u); for (let k = 0; k < 14; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size, y: c.y + c.size * .4, vy: -40 - Math.random() * 40, d: 600, c: k & 1 ? '#a0ffb0' : '#ffffff', k: 'star' }); if (e.heal > 1) this.pop(e.u, '+' + e.heal, '#90f890'); } else { D.fl = 200; sfx('weak'); this.pop(e.u, e.dm, '#ffffff'); } await this.hpTo(D, e.hp); break; }
        case 'boost': { sfx(e.up ? 'buff' : 'debuff'); const c = this.center(e.u); for (let k = 0; k < 16; k++) Parts.add({ x: c.x + (Math.random() - .5) * c.size * .9, y: c.y + (e.up ? 1 : -1) * c.size * .4, vy: (e.up ? -1 : 1) * (40 + Math.random() * 40), d: 480, s: 3, c: e.up ? '#ff9060' : '#6090ff' }); await this.w(240); break; }
        case 'sta': { if (e.sta) { sfx('sta'); const c = this.center(e.u), t = { quemadura: 'fuego', toxina: 'natura', paralisis: 'rayo', escarcha: 'hielo', fractura: 'tierra', maldicion: 'sombra' }[e.sta]; Parts.burst(t, c.x, c.y, 14, .7); } D.sta = e.pulse ? D.sta : e.sta; await this.w(e.pulse ? 160 : 240); break; }
        case 'faint': { sfx('faint'); if (!e.s) buzz(140, .8); await this.tw(420, t => { D.oy = t * 26; D.vis = 1 - t; }); this.slots[e.s][e.sl] = null; break; }
        case 'out': { sfx('back'); await this.tw(220, t => D.sc = 1 - t); this.slots[e.s][e.sl] = null; break; }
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
  async animMove({ u, m, tg }) {
    const D = this.d(u), from = this.center(u), dir = u.s ? -1 : 1, foes = tg.filter(t => t.s !== u.s);
    if (m.c === 'est' && !foes.length) { sfx(m.t === 'forja' ? 'buff' : m.t); for (const t of tg) { const c = this.center(t); Parts.burst(m.t, c.x, c.y, 18, .8); } await this.tw(260, t => D.oy = -Math.sin(t * Math.PI) * 8); D.oy = 0; return; }
    if (m.c === 'fis' && !m.fx.far) {
      await this.tw(110, t => { D.ox = -dir * 7 * t; }); await this.tw(90, t => { D.ox = dir * (-7 + 30 * t); D.oy = u.s ? 9 * t : -9 * t; });
      const heavy = PESADO.includes(u.w.f) || u.w.f === 'escudo' || u.w.f === 'guanteletes'; for (const t of foes) { const c = this.center(t); this.fx.push({ k: heavy ? 'impact' : u.w.f === 'lanza' ? 'thrust' : 'slash', x: c.x, y: c.y, r: c.size * .6, t: 0, d: 260, R: TYPES[m.t === 'forja' ? u.w.t[0] : m.t].r, dir }); if (m.t !== 'forja') Parts.burst(m.t, c.x, c.y, 16); }
      sfx(m.t); if (m.p >= 100) this.shake = 260; this.tw(200, t => { D.ox = dir * 23 * (1 - t); D.oy = (u.s ? 9 : -9) * (1 - t); }).then(() => { D.ox = D.oy = 0; }); await this.w(110); return;
    }
    // a distancia: carga y proyectiles
    for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; Parts.add({ x: from.x + Math.cos(a) * 30, y: from.y + Math.sin(a) * 30, vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90, d: 300, r: TYPES[m.t].r, s: 2 }); }
    await this.tw(240, t => D.oy = -5 * Math.sin(t * Math.PI)); D.oy = 0; sfx(m.t);
    await Promise.all(foes.map(t => { const c = this.center(t), arrow = m.fx.far; const f = { k: arrow ? 'arrow' : 'orb', x: from.x, y: from.y, r: m.p >= 100 ? 9 : 6, t: 0, d: 9999, R: TYPES[m.t === 'forja' && arrow ? u.w.t[0] : m.t].r, dir }; this.fx.push(f); return this.tw(arrow ? 200 : 300, q => { f.x = lerp(from.x, c.x, q); f.y = lerp(from.y, c.y, q) - Math.sin(q * Math.PI) * (arrow ? 6 : 16); if (!arrow) Parts.add({ x: f.x, y: f.y, r: TYPES[m.t].r, d: 260, s: 3, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20 }); }).then(() => { f.d = 0; Parts.burst(m.t, c.x, c.y, m.p >= 100 ? 34 : 20, m.p >= 100 ? 1.5 : 1); }); }));
    if (m.p >= 100) { this.shake = 320; this.flash = { c: TYPES[m.t].r[1], t: 180 }; tween(180, t => { if (this.flash) this.flash.t = 180 * (1 - t); }).then(() => this.flash = null); }
  }
  async animHit(e, more) {
    const D = this.d(e.u); if (!e.u.s) buzz(e.crit || e.eff > 1 ? 60 : 25, e.crit ? .9 : .4); sfx(e.eff > 1 ? 'super' : e.eff < 1 ? 'weak' : 'hit'); if (e.crit) { sfx('crit'); this.shake = 200; } if (e.eff > 1) this.shake = Math.max(this.shake, 180);
    D.fl = 280; this.pop(e.u, e.dm, e.crit ? '#ffe060' : e.eff > 1 ? '#ff9868' : e.eff < 1 ? '#c0c8d0' : '#ffffff'); if (e.crit || e.eff > 1) { const c = this.center(e.u); Parts.burst('forja', c.x, c.y, 10, 1.3); }
    this.tw(180, t => D.ox = Math.sin(t * 18) * 4 * (1 - t)).then(() => D.ox = 0); if (more) { this.hpTo(D, e.hp); await this.w(170); } else { await this.hpTo(D, e.hp); await this.w(90); }
  }
  async animSeal(e) {
    const D = this.d(e.u), c = this.center(e.u), a = this.pos(0, 0), f = { k: 'seal', id: e.id, x: a.x, y: a.y - 30, t: 0, d: 1e9, rot: 0 }; this.fx.push(f); sfx('throw'); const gy = c.y + c.size * .42;
    await this.tw(420, t => { f.x = lerp(a.x, c.x, t); f.y = lerp(a.y - 30, c.y, t) - Math.sin(t * Math.PI) * 34; f.rot = t * 12; }); f.rot = 0; sfx('burst'); D.fl = 300; Parts.burst('luz', c.x, c.y, 16); await this.tw(300, t => D.sc = 1 - t); await this.tw(260, t => f.y = lerp(c.y, gy, t * t)); sfx('bump'); await this.w(260);
    for (let i = 0; i < Math.max(e.ok ? 3 : 0, e.sh); i++) { sfx('shake'); await this.tw(260, t => { f.x = c.x + Math.sin(t * Math.PI * 2) * 4; f.rot = Math.sin(t * Math.PI * 2); }); await this.w(300); }
    if (e.ok) { sfx('catch'); f.ok = true; for (let i = 0; i < 12; i++) Parts.add({ x: f.x, y: f.y, vx: Math.cos(i * .52) * 60, vy: Math.sin(i * .52) * 60 - 20, d: 700, c: '#ffe880', k: 'star' }); await this.w(900); this.slots[1][this.slots[1].indexOf(e.u)] = null; f.d = 0; f.t = 1; }
    else { sfx('burst'); f.d = 0; f.t = 1; Parts.burst(e.u.w.t[0], c.x, c.y, 22); await this.tw(200, t => D.sc = t); }
  }

  /* ---------- dibujo ---------- */
  drawUnit(cx, u, s, k) {
    const D = this.d(u), p = this.pos(s, k); if (D.vis <= 0 || D.sc <= 0) return; const bob = Math.sin(Clock.t / 420 + k * 1.7 + s) * 1.6, shut = D.blink % 4200 < 130; let im = weaponSprite(u.w, p.size, shut);
    const sl = this.slide * (s ? 1 : -1) * View.W * .6; shadow(cx, p.x + D.ox + sl, p.y - 3, p.size * .3 * D.sc, 4, .3 * D.vis);
    const x = par(p.x - p.size / 2 + D.ox + sl), y = par(p.y - p.size - 4 + bob + D.oy); if (D.fl > 0 && !OPTS.calm && Math.floor(D.fl / 45) & 1) im = silhouette(im, '#ffffff'); cx.save(); cx.globalAlpha = clamp(D.vis, 0, 1);
    if (D.sc < 1) { cx.translate(Math.round(x + p.size / 2), Math.round(y + p.size)); cx.scale((s ? -1 : 1) * D.sc, D.sc); cx.drawImage(silhouette(im, '#ffffff'), -p.size / 2, -p.size); } else drawFlip(cx, im, x, y, !!s); cx.restore();
  }
  panel(cx, u, x, y, w, h, s) {
    const D = this.d(u), n = this.b.n, sel = this.actor === u && this.mode !== 'msg', hot = this.tgt && this.tgt.side === s && this.slots[s][this.tgt.c[this.tgt.i]] === u; x = Math.round(x + this.slide * (s ? -1 : 1) * 140); y = Math.round(y);
    const fr = hot ? '#e84830' : sel ? '#e8a020' : '#38445c'; box(x + 1, y + 1, w, h, 'rgba(16,20,36,.35)'); box(x + 1, y, w - 2, h, fr); box(x, y + 1, w, h - 2, fr); box(x + 1, y + 1, w - 2, h - 2, '#f8f6e4'); box(x + 1, y + h - 3, w - 2, 2, '#d8d2b0'); box(s ? x + 1 : x + w - 4, y + 1, 3, h - 2, TYPES[u.w.t[0]].c); if (u.w.t[1]) box(s ? x + 1 : x + w - 4, y + h / 2, 3, h / 2 - 1, TYPES[u.w.t[1]].c);
    const ix = x + (s ? 7 : 5), iw = w - 13, nv = 'Nv' + D.lv, vg = n > 1 && this.slots[s][0] === u; text(fit(wName(u.w), iw - textW(nv) - 4 - (vg ? 7 : 0)), ix + (vg ? 7 : 0), y + 1); if (vg) text('★', ix, y + 1, '#c88010', null); textR(nv, ix + iw, y + 1, '#505868', SH_D); const r = D.hp / D.mx;
    if (n === 1) {
      hpBar(ix + (D.sta ? 23 : 0), y + 15, iw - (D.sta ? 23 : 0), r); if (D.sta) staTag(D.sta, ix, y + 13);
      if (s) { typeTag(u.w.t[0], ix, y + 22); if (u.w.t[1]) typeTag(u.w.t[1], ix + 38, y + 22); if (G.dex[u.w.f + '_' + u.w.t[0]] === 2) textR('♥', ix + iw, y + 21, '#d84848'); } else { typeTag(u.w.t[0], ix, y + 22, 34); if (u.w.t[1]) { typeTag(u.w.t[1], ix + 35, y + 22, 34); } textR(`${Math.ceil(D.hp)}/${D.mx}`, ix + iw, y + 21); xpBar(ix, y + h - 6, iw, D.xp); }
    } else { const nw = s ? 0 : textW(`${Math.ceil(D.hp)}`) + 4; hpBar(ix + (D.sta ? 23 : 0), y + 15, iw - (D.sta ? 23 : 0) - nw, r, false); if (D.sta) staTag(D.sta, ix, y + 12); if (!s) { textR(String(Math.ceil(D.hp)), ix + iw, y + 10); xpBar(ix, y + h - 5, iw, D.xp); } }
  }
  drawFx(cx) {
    const box = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(par(x), par(y), Math.max(2, par(w)), Math.max(2, par(h))); };
    for (const f of this.fx) {
      const t = clamp(f.t / f.d, 0, 1), R = f.R || [], x = f.x, y = f.y;
      if (f.k === 'slash') { for (let i = 0; i < 26; i++) { const q = i / 25, a = clamp((t * 1.8 - q) * 3, 0, 1) * clamp((1.5 - t * 1.5 - (1 - q) * .3) * 2, 0, 1); if (a <= 0) continue; const X = x + (q - .5) * f.r * 2 * f.dir, Y = y - (q - .5) * f.r * 1.7 - Math.sin(q * Math.PI) * 9, th = Math.sin(q * Math.PI) * 6 * a; box(X, Y - th / 2, 3, th, R[1]); box(X, Y - th / 5, 3, Math.max(1, th / 2.5), '#ffffff'); } }
      if (f.k === 'impact') { const r = f.r * (.4 + t * .8); for (let i = 0; i < 8; i++) { const a = i * .785 + .3; for (let k = 0; k < 7; k++) { const q = r * (.35 + k * .1); box(x + Math.cos(a) * q, y + Math.sin(a) * q * .8, 3 - (k >> 1) + (t < .5 ? 1 : 0), 3 - (k >> 1) + (t < .5 ? 1 : 0), k < 3 ? '#ffffff' : R[1]); } } if (t < .4) { const q = par(r * .3); box(x - q, y - q / 2, q * 2, q, '#ffffff'); box(x - q / 2, y - q, q, q * 2, '#ffffff'); } }
      if (f.k === 'thrust') for (let i = -1; i < 2; i++) { const q = clamp(t * 2 - Math.abs(i) * .2, 0, 1), l = f.r * 1.6 * q * (1 - t * .5); for (let k = 0; k < l; k += 2) box(x + (k - f.r * .8) * f.dir, y - (k - f.r * .8) * .6 + i * 8, 3, i ? 1 : 3, k > l * .6 ? '#ffffff' : R[1]); }
      if (f.k === 'orb') { const s = f.r + Math.sin(f.t / 30); for (const [k, c] of [[1.5, R[3]], [1.15, R[2]], [.8, R[1]], [.45, '#ffffff']]) { const q = Math.round(s * k); for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); box(x - w, y + j, w * 2, 1, c); } } }
      if (f.k === 'arrow') { for (let k = 0; k < 16; k++) box(x - k * f.dir, y + k * .5, 2, 1, k < 3 ? R[1] : k > 12 ? R[2] : '#e8d0a0'); box(x - 1, y - 1, 4, 3, '#ffffff'); }
      if (f.k === 'shield') { grueso(cx, cx => { cx.strokeStyle = t < .5 ? '#ffffff' : '#90c8ff'; cx.lineWidth = 4; cx.beginPath(); for (let i = 0; i <= 6; i++) cx.lineTo(Math.round(x + Math.cos(i * 1.047 + .52) * f.r * (1 + t * .2)), Math.round(y + Math.sin(i * 1.047 + .52) * f.r * (1 + t * .2))); cx.globalAlpha = 1 - t; cx.stroke(); cx.globalAlpha = 1; }); }
      if (f.k === 'seal') { const im = itemIcon(f.id); cx.save(); cx.translate(Math.round(x), Math.round(y)); cx.rotate(Math.round((f.rot || 0) * 2) / 2 * .4); cx.drawImage(im, -8, -8); cx.restore(); }
    }
    for (const p of this.pops) { const t = p.t / 900, y = p.y - Math.sin(Math.min(1, t * 2) * 1.57) * 16; if (t > .8 && Math.floor(p.t / 40) & 1) continue; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) textC(p.s, p.x + a, y + b, '#28202c'); textC(p.s, p.x, y, p.c); }
  }
  draw(cx) {
    const W = View.W, SH = this.SH, b = this.b, n = b.n, PH = View.H - SH; cx.save(); if (this.shake > 0 && !OPTS.calm) cx.translate(Math.round(Math.sin(this.shake / 14) * 3), Math.round(Math.cos(this.shake / 11) * 2));
    cx.drawImage(battleBg(this.o.bg, W, SH), 0, 0);
    if (this.o.tr && !(this.foeT.off && this.foeT.x <= 0)) { const im = bigPerson(this.o.tr.look, 'front', 64), x = W * .74 - 32 + (1 - this.foeT.x) * W * .4 + this.slide * W * .6; shadow(cx, x + 32, SH * .5 - 1, 22, 5); cx.drawImage(im, Math.round(x), Math.round(SH * .5 - 64)); }
    const ord = n === 3 ? [1, 2, 0] : n === 2 ? [1, 0] : [0]; for (const k of ord) if (this.slots[1][k]) this.drawUnit(cx, this.slots[1][k], 1, k);
    if (this.hero.x > 0) { const im = bigPerson(G.look, 'back', 72); cx.drawImage(im, Math.round(W * .26 - 36 - (1 - this.hero.x) * W * .42 - this.slide * W * .6), SH - 70); }
    for (const k of ord) if (this.slots[0][k]) this.drawUnit(cx, this.slots[0][k], 0, k);
    Parts.draw(cx); this.drawFx(cx);
    const pw = n === 1 ? Math.min(128, W * .5) : Math.min(116, W * .45); let py = this.tight ? 2 : 4; for (let k = 0; k < n; k++) { const u = this.slots[1][k]; if (u) { const h = n === 1 ? 36 : 21; this.panel(cx, u, 4, py, pw, h, 1); if (this.tgt?.side === 1) { const kk = k; zone(4, py, pw, h, () => this.tapT(kk)); } } py += this.tight ? 22 : 23; }
    const ph = n === 1 ? 42 : 25; let qy = this.myTop; for (let k = 0; k < n; k++) { const u = this.slots[0][k]; if (u) { this.panel(cx, u, W - pw - 4, qy, pw, ph, 0); if (this.tgt?.side === 0) { const kk = k; zone(W - pw - 4, qy, pw, ph, () => this.tapT(kk)); } } qy += this.tight ? ph : ph + 1; }
    if (this.flash && !OPTS.calm) { cx.globalAlpha = this.flash.t / 260; box(0, 0, W, SH, this.flash.c); cx.globalAlpha = 1; } cx.restore();
    if (this.tgt) for (const k of this.tgt.c) { const p = this.pos(this.tgt.side, k); zone(p.x - p.size / 2, p.y - p.size, p.size, p.size, () => this.tapT(k), () => this.tgt && (this.tgt.i = this.tgt.c.indexOf(k))); if (this.tgt.c[this.tgt.i] === k) textC('▼', p.x, p.y - p.size - 12 + Math.sin(Clock.t / 120) * 2, '#f04830', '#ffffff'); }
    this.drawBottom(0, SH, W, PH); if (this.lvl) this.drawLvl(W, SH);
  }
  tapT(k) { const T = this.tgt; if (!T) return; T.i = T.c.indexOf(k); sfx('ok'); T.res(k); }
  drawBottom(x, y, w, h) {
    win(x, y, w, h, 'noche'); const L = '#f8f8f0', S = '#16222c', tall = h > 80, back = (X, Y, W, H) => { button(X, Y, W, H, 'Volver', false, { c: '#5c6878' }); zone(X, Y, W, H, () => this.key('b')); };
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
    if (this.mode === 'target' && this.tgt) { const T = this.tgt, tu = this.b.act[T.side][T.c[T.i]]; text(T.m ? `${T.m.n}: elige objetivo` : 'Elige qué arma domar', 12, y + 8, L, S); text(b_nm(tu), 12, y + 22, '#f0d890', S); if (T.m && T.side) { const e = effLabel(this.b, T.u, T.m, tu); text(e[0], 12, y + 35, e[1], S); if (this.b.behind(tu) && T.m.c === 'fis' && !T.m.fx.noLine) text('Cubierta por la vanguardia', 80, y + 35, '#ffb070', S); } back(w - 60, y + 6, 52, tall ? 22 : 18); }
  }
  drawLvl(W, SH) { const { up, w } = this.lvl, x = W - 122, y = SH - 104; win(x, y, 118, 100); textC(fit(wName(w), 104), x + 59, y + 6); STAT_K.forEach((k, i) => { text(STAT_N[k], x + 9, y + 19 + i * 12); textR('+' + (up.now[i] - up.old[i]), x + 82, y + 19 + i * 12, '#d85030', SH_D); textR(up.now[i], x + 109, y + 19 + i * 12); }); }
}
const b_nm = u => `${wName(u.w)} Nv${u.w.lv}`;
const pickR = a => a[Math.floor(Math.random() * a.length)];
