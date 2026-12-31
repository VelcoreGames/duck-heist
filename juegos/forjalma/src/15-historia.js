/* ============================================================
   MÓDULO 15 · HISTORIA: título, creación, diálogos y final
   ============================================================ */
/* Letras grandes a partir de la fuente bitmap, con degradado metálico y contorno */
function bigText(s, k, ramp, line = '#241018') {
  return Tiles.get(`big${s}${k}${ramp[0]}`, (textW(s) + 4) * k, 13 * k, (c, cv) => {
    const a = mk(textW(s) + 2, 11), keep = View.cx; View.cx = a.getContext('2d'); text(s, 1, 0, '#ffffff'); View.cx = keep; const w = a.width * k, h = 11 * k, b = mk(cv.width, cv.height), x = b.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a, k, 0, w, h); x.globalCompositeOperation = 'source-in';
    for (let y = 0; y < h; y++) { const t = y / h * (ramp.length - 1), i = Math.floor(t); x.fillStyle = ramp[Math.min(ramp.length - 1, i + ((y & 1) && t - i > .6 ? 1 : 0))]; } x.fillStyle = '#fff'; x.fillRect(0, 0, b.width, b.height); x.globalCompositeOperation = 'source-atop'; for (let y = 0; y < h; y++) { const t = clamp((y - 2 * k) / (7 * k), 0, .999) * ramp.length; x.fillStyle = ramp[Math.floor(t)]; x.fillRect(0, y, b.width, 1); }
    const sil = silhouette(b, line); c.imageSmoothingEnabled = false; for (let dy = -2; dy <= 4; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 5) c.drawImage(sil, dx, dy + 2); const hi = silhouette(b, '#ffffff'); c.drawImage(hi, -1, 1); c.drawImage(b, 0, 2);
  });
}
/* Escenario de la primera fragua: cielo en brasas, montañas y yunque ritual */
function forgeSky(cx, W, H, gy) {
  cx.drawImage(Tiles.hd(`sky${W}_${H}_${gy}`, W, H, c => {
    c.scale(.5, .5); W *= 2; H *= 2; gy *= 2;
    const S = ['#1c1030', '#3c1840', '#6c2448', '#a83c40', '#e06838', '#f8a850', '#ffdc88'], hz = Math.round(gy * .86); for (let y = 0; y < hz; y++) { const t = y / hz * (S.length - 1), i = Math.floor(t), f = t - i; for (let x = 0; x < W; x++) px(c, x, y, 1, 1, S[Math.min(S.length - 1, i + ((f - .5) * 1.7 + .5 > ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(x & 3) + (y & 3) * 4] + .5) / 16 ? 1 : 0))]); }
    const R = mulberry(7); for (let i = 0; i < 130; i++) { const y = R() * hz * .5; px(c, R() * W | 0, y | 0, 1, 1, R() > .7 ? '#ffffff' : '#e0a8c0'); }
    const ridge = (base, amp, col, lit, s) => { for (let x = 0; x < W; x++) { const h = base + (Math.sin(x / 46 + s) * .5 + Math.sin(x / 18 + s * 2) * .22 + Math.abs(Math.sin(x / 82 + s * 3)) * .9 + vn(x / 5, s) * .25) * amp * 2; px(c, x, hz - h, 1, h + 80, col); px(c, x, hz - h, 1, 3, lit); for (let q = 6; q < h; q += 3) if (vn(x / 6, q / 9 + s * 5) > .66) px(c, x, hz - h + q, 1, 2, mix(col, lit, .3)); } }; ridge(32, 20, '#5c2448', '#a84858', 1); ridge(12, 13, '#3c1838', '#703048', 4);
    for (let i = 0; i < 8; i++) { const x = (i * 53 + 17) % W, y = hz - 5 - (i % 3) * 3; px(c, x, y, 2, 2, '#ffd060'); px(c, x + 4, y + 1, 1, 1, '#ff9040'); }
    for (let x = 0; x < W; x++) { const t = Math.round(Math.sin(x / 62) * 6 + Math.pow((x - W / 2) / (W / 2), 2) * 18 + vn(x / 4, 1) * 4), y = gy - 18 + t; px(c, x, y, 1, H - y, '#281428'); px(c, x, y, 1, 1, '#c85c48'); px(c, x, y + 1, 1, 2, '#602840'); } for (let i = 0; i < W * 2.4; i++) { const x = R() * W | 0, y = gy + R() * (H - gy) | 0; px(c, x, y, 3, 1, i & 1 ? '#3c1c34' : '#1c0e20'); }
  }), 0, 0);
}
class TitleScene {
  constructor() { this.t = 0; this.wt = 0; this.pickW(); this.mk(); }
  mk() { this.txt = Store.get(SAVE_KEY); this.save = readSave(this.txt); const it = [{ n: 'Nueva Partida', f: 'new' }, { n: 'Opciones', f: 'opt' }]; if (this.save) it.unshift({ n: 'Continuar', f: 'cont' }); this.list = new List({ items: it, cancel: false, onPick: i => this.pick(i.f), render: (i, x, y, w, h, sel) => button(x + 1, y + 1, w - 2, h - 4, i.n, sel, { c: i.f === 'cont' ? '#3c8c54' : i.f === 'new' ? '#c04c30' : '#6c6078' }) }); }
  enter() { music('titulo'); fadeIn(700); Nueva.look(); Nube.sync(); }
  chip(s, x, y, c, fn) { const w = textW(s) + 14; button(x, y, w, 15, s, false, { c }); zone(x - 4, y - 5, w + 8, 25, () => { if (!this.lock) { sfx('ok'); fn(); } }); return w; }
  pickW() { const e = pick(TYPE_IDS), b = Math.random() < .3 ? pick(Object.keys(BRANCH)) : null, t = [e]; if (b) { const [p, q] = BRANCH[b].t; t.push(e === p ? q : p); } this.w = { f: this.w ? FAM_IDS[(FAM_IDS.indexOf(this.w.f) + 5) % 12] : 'mandoble', t: this.w ? t : ['fuego'], st: 2, br: this.w ? b : null }; }
  async pick(f) {
    if (this.lock) return; if (f === 'opt') { await run(new OptionsScene()); return this.mk(); } if (f === 'new' && this.save && await choose('Ya hay una partida guardada. Al empezar otra se reemplazará cuando guardes. ¿Empezar de cero?', ['Volver', 'Empezar de cero']) !== 1) return; this.lock = true; sfx('evo'); if (f === 'cont' && Nube.busy) await Promise.race([Nube.busy, wait(4000)]); if (f === 'cont' && Nube.clash && !this.asked) { this.lock = false; return; } await fadeOut(500); this.done(f);
  }
  key(a) { this.list.key(a); }
  update(dt) { this.t += dt; if (!this.lock && top_() === this) { if (Nube.clash && !this.asked) { this.asked = true; Nube.settle().then(() => this.mk()); } else if (this.t > 900 && Nueva.app && !Nueva.asked) Nueva.pide(); else if (this.t > 900 && App.pide) { App.pide = false; App.install(); } else if (this.txt !== Store.get(SAVE_KEY)) this.mk(); } Parts.update(dt); this.wt += dt; if (this.wt > 3400) { this.wt = 0; this.pickW(); this.fl = 1; Parts.burst(this.w.t[0], this.wx, this.wy, 26, 1.5); if (this.w.t[1]) Parts.burst(this.w.t[1], this.wx, this.wy, 16, 1.5); } if (this.fl > 0) this.fl -= dt / 260; if (Math.random() < .3) Parts.add({ x: Math.random() * View.W, y: View.H + 3, vx: 6 - Math.random() * 12, vy: -24 - Math.random() * 34, d: 3600, r: TYPES.fuego.r, s: 1 }); if (Math.random() < .22) Parts.aura(pick(this.w.t), this.wx, this.wy, 44); }
  draw(cx) {
    const W = View.W, H = View.H, por = View.portrait, gy = Math.round(H * (por ? .69 : .84)); forgeSky(cx, W, H, gy); const k = W >= 300 && H > 200 || W >= 340 && H >= 190 ? 5 : 4, L1 = bigText('FORJALMA', k, ['#ffffff', '#fff4c0', '#ffd860', '#f8a030', '#e06028', '#b83830']), lx = Math.round((W - L1.width) / 2), ly = por ? Math.round(H * .07) : 5;
    const X = this.wx = por ? W / 2 : Math.round(W * .3), Y = this.wy = por ? Math.round(H * .46) : Math.round(H * .62), sz = por ? 112 : 88, c = TYPES[this.w.t[0]].r[2], c2 = TYPES[this.w.t[1] || this.w.t[0]].r[1]; grueso(cx, cx => { for (let i = 0; i < 9; i++) { const a = i * .698 + this.t / 2600; cx.fillStyle = i & 1 ? c : c2; for (const q of [70, 130, 460]) { cx.globalAlpha = .07; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); cx.lineTo(X + Math.cos(a + .32) * q, Y + Math.sin(a + .32) * q); cx.fill(); } } });
    shadow(cx, X, gy + 9, 32, 5, .4); cx.drawImage(ritualAnvil(), Math.round(X - 32), gy - 22); let im = weaponSprite(this.w, sz, this.t % 2600 < 130); if (this.fl > 0) im = silhouette(im, '#ffffff'); cx.drawImage(im, Math.round(X - sz / 2), Math.round(Y - sz / 2 + Math.sin(this.t / 520) * 3)); Parts.draw(cx);
    cx.drawImage(L1, lx, ly); const s = 'Crónicas del Acero Vivo', sw = textW(s) + 22, sy = ly + 13 * k - 1; box((W - sw) / 2, sy, sw, 13, '#481c30'); box((W - sw) / 2, sy, sw, 1, '#f0b050'); box((W - sw) / 2, sy + 12, sw, 1, '#f0b050'); textC(s, W / 2, sy + 1, '#ffe8b0', '#28101c');
    const n = this.list.items.length, rh = View.touch ? 27 : 23, bw = por ? Math.min(170, W - 40) : 126, bx = por ? (W - bw) / 2 : Math.round(W * .74 - bw / 2), by = por ? Math.min(H - n * rh - 12, gy + 14) : Math.round(H * .64 - n * rh / 2); this.list.rh = rh; this.list.draw(bx, by, bw, rh * n);
    if (this.save) { const t = `${this.save.name} · ${fmtTime(this.save.time)} · ${this.save.emb.filter(Boolean).length} emblemas`; textC(t, bx + bw / 2, Math.min(H - 12, by + n * rh + 1), '#ffe0b0', '#28101c'); }
    /* Accesos chicos de la esquina; si hay versión nueva, ese aviso ocupa su lugar */
    const cy = por ? 4 : H - 19, u = Nube.session(); textR(NUMERO, W - 6, 5, '#ffe0b0', '#28101c'); if (Nueva.app) return void this.chip(`Actualiza la app: ${Nueva.app.nombre}`, 5, cy, '#3c8c54', () => Nueva.pide()); if (Nueva.v) return void this.chip(Nueva.dice, 5, cy, '#3c8c54', () => Nueva.go()); let x = 5;
    if (App.can) x += this.chip('Instalar', x, cy, '#4c6c94', () => App.install()) + 6; if (WEB) this.chip(u ? fit(u.username || 'Cuenta', por || W > 330 ? 80 : 48) : 'Cuenta', x, cy, '#5c4c80', async () => { await Nube.menu(); this.mk(); });
  }
}
const ritualAnvil = () => Tiles.hd('ritual', 64, 34, c => { const R = new RasterF(64, 34); R.grp(32, 33, 90, 1); R.strip(0, 6, 0, 17, 17, (u, d) => u > 4 ? '#7c5868' : d < -8 ? '#5c3c50' : '#442c40'); R.strip(6, 14, 0, u => 10 - (u - 6) * .3, u => 10 - (u - 6) * .3, (u, d) => d < -4 ? '#8c6878' : '#58384c'); R.strip(14, 24, 0, u => 15 + (u - 14) * .7, 17, (u, d) => u > 22 ? '#ffe0b0' : u > 20 ? '#c890a0' : d < -6 ? '#9c7488' : '#684458'); R.poly([[23.6, -20], [19, -30], [15, -16]], '#c890a0'); R.strip(9, 11, 0, 3, 3, '#ffb040'); R.outline('#1c0c18'); c.drawImage(R.canvas(), 0, 0); });

/* Telón para la introducción */
class CurtainScene {
  constructor() { this.t = 0; this.k = 0; } update(dt) { this.t += dt; }
  draw(cx) { const W = View.W, H = View.H, t = Clock.t, gy = Math.round(H * .62); forgeSky(cx, W, H, gy); cx.globalAlpha = .35; box(0, 0, W, H, '#180c20'); cx.globalAlpha = 1; if (this.k === 1) return cx.drawImage(bigPerson({ skin: 3, style: 3, hair: 3, tunic: 4 }, 'front', 96, [{ f: 'mazo', t: ['forja'], st: 0 }]), W / 2 - 48, gy - 80); [['espada', 'fuego'], ['lanza', 'natura'], ['escudo', 'hielo'], ['guadana', 'sombra'], ['arco', 'rayo']].forEach(([f, e], i) => { const a = t / 2600 + i * 1.257, z = Math.sin(a), im = weaponSprite({ f, t: [e], st: 1 }, 56); cx.globalAlpha = .65 + z * .3; cx.drawImage(z > -.2 ? im : silhouette(im, TYPES[e].r[3]), Math.round(W / 2 + Math.cos(a) * W * .32 - 28), Math.round(gy * .55 + z * 16 - 28)); }); cx.globalAlpha = 1; }
}

/* ---------- Creación del Portador ---------- */
class CustomizeScene {
  constructor() { const L_ = G.look; this.t = 0; this.rows = [{ n: 'Nombre', f: 'name' }, { n: 'Piel', k: 'skin', m: SKINS.length, c: i => SKINS[i][0] }, { n: 'Peinado', k: 'style', m: HSTYLES.length, v: i => HSTYLES[i] }, { n: 'Cabello', k: 'hair', m: HAIRS.length, c: i => HAIRS[i][0] }, { n: 'Túnica', k: 'tunic', m: TUNICS.length, c: i => TUNICS[i][1] }, { n: 'Capa', k: 'cape', m: TUNICS.length, c: i => TUNICS[i][1] }, { n: 'Al azar', f: 'rnd' }, { n: '¡Listo!', f: 'ok' }]; this.list = new List({ items: this.rows, cancel: true, onBack: () => this.done(false), onPick: r => this.pick(r), render: (r, x, y, w, h, sel) => this.row(r, x, y, w, h, sel) }); }
  update(dt) { this.t += dt; }
  ch(r, d) { if (!r.k) return; G.look[r.k] = (G.look[r.k] + d + r.m) % r.m; sfx('move'); }
  async pick(r) { if (r.k) return this.ch(r, 1); if (r.f === 'name') { const n = await run(new NameScene('¿Cómo te llamas?', G.name, 10)); if (n) G.name = n; } if (r.f === 'rnd') for (const q of this.rows) if (q.k) G.look[q.k] = ri(0, q.m - 1); if (r.f === 'ok') { if (await choose(`¿${G.name}, Portador de Zaah?`, ['¡Sí!', 'Cambiar algo']) === 0) this.done(true); } }
  key(a) { if (a === 'left' || a === 'right') return this.ch(this.rows[this.list.cur], a === 'left' ? -1 : 1); this.list.key(a); }
  row(r, x, y, w, h, sel) {
    const ty = y + (h - 11) / 2; if (r.f === 'ok' || r.f === 'rnd') return button(x + 2, y + 1, w - 4, h - 3, r.n, sel, { c: r.f === 'ok' ? '#3c8c54' : '#8868b8' }); if (sel) { box(x, y, w, h - 1, '#40301e'); } text(r.n, x + (w < 140 ? 1 : 8), ty); if (r.f === 'name') { textR(G.name, x + w - 10, ty, '#a05020', SH_D); return; }
    const ax = x + w - 88, v = G.look[r.k]; if (w < 140) box(ax, y, 88, h - 1, sel ? '#40301e' : '#15131a'); text('◄', ax + 2, ty, '#d84830'); textR('►', x + w - 6, ty, '#d84830'); if (r.v) textC(r.v(v), ax + 44, ty, '#a05020', SH_D); else { const n = r.m, s = Math.floor(66 / n); for (let i = 0; i < n; i++) { const X = ax + 11 + i * s + (66 - n * s) / 2, on = i === v; box(X, y + h / 2 - (on ? 5 : 3), s - 1, on ? 9 : 5, '#30202c'); box(X + 1, y + h / 2 - (on ? 4 : 2), s - 3, on ? 7 : 3, r.c(i)); } } zone(ax - 4, y, 44, h, () => { this.list.cur = this.rows.indexOf(r); this.ch(r, -1); }, () => this.list.cur = this.rows.indexOf(r)); zone(ax + 44, y, 44, h, () => { this.list.cur = this.rows.indexOf(r); this.ch(r, 1); }, () => this.list.cur = this.rows.indexOf(r));
  }
  draw(cx) {
    const W = View.W, H = View.H, por = View.portrait, T = TUNICS[G.look.tunic]; menuBg('Crea a tu Portador', '#80404c'); backBtn(this); const nar = !por && W < 300, pw = por ? W - 12 : nar ? 82 : 126, ph = por ? Math.min(132, H - 190) : H - 24, x = 6, y = 20; win(x, y, pw, ph); for (let i = 0; i < ph - 12; i += 6) box(x + 6, y + 6 + i, pw - 12, Math.min(6, ph - 12 - i), mix(mix(T[1], '#4c4854', .5), mix(T[2], '#0c0a12', .5), i / ph)); const s = Math.min(nar ? 84 : 112, ph - 14), fx = por ? x + pw * .36 : x + pw / 2; shadow(cx, fx, y + ph - 14, 26, 5); cx.drawImage(bigPerson(G.look, Math.floor(this.t / 3200) % 4 === 3 ? 'back' : 'front', s), Math.round(fx - s / 2), Math.round(y + ph - 12 - s));
    const d = ['down', 'left', 'up', 'right'][Math.floor(this.t / 900) % 4], fr = [0, 1, 0, 2][Math.floor(this.t / 150) % 4], q = charSprite(G.look, d, fr); if (por) { const zx = Math.round(x + pw * .74), zy = y + ph - 12; shadow(cx, zx + 16, zy - 2, 12, 3); cx.drawImage(q, zx - 4, zy - 54, 40, 56); } else { const zx = x + pw - 32, zy = y + 12; shadow(cx, zx + 10, zy + 26, 6, 2); cx.drawImage(q, zx, zy); }
    const lx = por ? 6 : pw + 10, ly = por ? y + ph + 3 : 20, lw = W - lx - 6, lh = H - ly - 4; win(lx, ly, lw, lh); const rh = Math.min(26, Math.floor((lh - 12) / 8)); this.list.rh = rh; this.list.draw(lx + 6, ly + 6, lw - 12, rh * 8);
  }
}

/* ---------- Elección del arma inicial en dos pasos ---------- */
const STARTERS = [['espada', 'Estadísticas equilibradas: responde bien en cualquier duelo.'], ['katana', 'Alta velocidad y crítico. Frágil ante impactos pesados.'], ['hacha', 'Alto ataque y ruptura de defensas. Golpea después.']];
class StarterScene {
  constructor() { this.s = 0; this.i = 0; this.e = 0; this.t = 0; this.fl = 0; this.els = TYPE_IDS.slice(1); }
  get w() { return { f: STARTERS[this.i][0], t: [this.s ? this.els[this.e] : 'forja'], st: 0 }; }
  update(dt) { this.t += dt; Parts.update(dt); if (this.fl > 0) this.fl -= dt / 400; if (this.s && this.cx0 && Math.random() < .3) Parts.aura(this.els[this.e], this.cx0, this.cy0, 40); }
  sel(v) { if (this.s ? v === this.e : v === this.i) return; if (this.s) this.e = v; else this.i = v; sfx('move'); }
  key(a) { if (this.lock) return; if (a === 'a') return this.go(); if (a === 'b') { if (this.s) { this.s = 0; sfx('back'); } return; } const d = DIRS[a]; if (!d) return; if (!this.s) { if (d[0]) this.sel((this.i + d[0] + 3) % 3); return; } const x = (this.e % 3 + d[0] + 3) % 3, y = (Math.floor(this.e / 3) + d[1] + 3) % 3; this.sel(y * 3 + x); }
  async go() {
    if (!this.s) { sfx('ok'); if (await choose(`¿Despertar la ${FAM[this.w.f].st[0]}?`.replace('la Hacha', 'el Hacha'), ['Sí, esta es', 'Ver las otras']) === 0) { sfx('forja'); this.s = 1; } return; }
    const el = this.els[this.e]; sfx('ok'); if (await choose(`¿Infundir ${TYPES[el].n} en tu ${FAM[this.w.f].st[0]}?`, ['Infundir', 'Elegir otro']) !== 0) return; this.lock = true; sfx(el); music('evolucion'); await tween(900, () => { Parts.aura(el, this.cx0, this.cy0, 70); Parts.aura(el, this.cx0, this.cy0, 50); }); this.fl = 1; sfx('evo'); Parts.burst(el, this.cx0, this.cy0, 50, 2.4); await wait(900);
    const w = mkWeapon(this.w.f, el, 5, { iv: 14 }); await say(`¡Tu ${wName(w)} despertó con alma de ${TYPES[el].n}!`); await ofreceNombre(w); await fadeOut(350); this.done(w);
  }
  draw(cx) {
    const W = View.W, H = View.H, por = View.portrait; menuBg(this.s ? 'Paso B: infusión elemental' : 'Paso A: arma base', '#94482c');
    if (!this.s) {
      const cw = Math.floor((W - 12) / 3), ih = por ? 104 : 74, ch = Math.min(por ? 230 : 200, H - 24 - ih), y = 20; const sz = Math.min(64, ch - 26), my = Math.min(ch * .42, 5 + sz / 2); STARTERS.forEach(([f], i) => { const x = 6 + i * cw, on = i === this.i, w = { f, t: ['forja'], st: 0 }; win(x, y, cw - 2, ch, on ? 'papel' : 'noche'); const X = x + cw / 2 - 1, Y = y + my + (on ? Math.sin(this.t / 260) * 3 : 0); if (on) { grueso(cx, cx => { cx.fillStyle = 'rgba(248,200,80,.35)'; cx.beginPath(); cx.arc(X, y + my, Math.min(30, sz * .47), 0, 7); cx.fill(); }); } shadow(cx, X, y + my + sz / 2, 18, 4, .3); cx.drawImage(weaponSprite(w, sz, on && this.t % 2600 < 130), Math.round(X - sz / 2), Math.round(Y - sz / 2)); wrap(FAM[f].st[0], cw - 12).forEach((l, j) => textC(l, X, y + ch - (ch < 100 ? 19 : 28) + j * 11, on ? INK : '#ffffff', on ? SH_D : SH_L)); zone(x, y, cw - 2, ch, () => { if (this.i === i) this.go(); else this.sel(i); }); });
      const f = STARTERS[this.i][0], yy = y + ch + 2, bh = H - yy - 3; win(5, yy, W - 10, bh); wrap(STARTERS[this.i][1], W - 32).slice(0, 2).forEach((l, i) => text(l, 14, yy + 6 + i * 12)); if (por) text(`Clase: ${FAM[f].cls}`, 14, yy + 36, '#a05828', SH_D); STAT_K.forEach((k, i) => { const x = 14 + (i % 3) * ((W - 28) / 3), y = yy + (por ? 60 : 32) + Math.floor(i / 3) * 14, bw = (W - 28) / 3 - 37; text(['PS', 'Atq', 'Def', 'Éter', 'Res', 'Vel'][i], x, y, '#686860'); box(x + 27, y + 4, bw, 5, '#0e0c12'); box(x + 27, y + 4, bw * FAM[f].b[i] / 85, 5, ['#58b858', '#e06848', '#e0a030', '#7068d8', '#50a8c8', '#d868a8'][i]); }); return;
    }
    const el = this.els[this.e], T = TYPES[el], pw = por ? W - 12 : W < 300 ? 82 : 112, ph = por ? 104 : H - 24 - (W < 300 ? 67 : 54), x = 6, y = 20; win(x, y, pw, ph, 'noche'); box(x + 6, y + 6, pw - 12, ph - 12, mix(T.r[3], '#141020', .45)); const X = this.cx0 = x + pw / 2, Y = this.cy0 = y + ph / 2; grueso(cx, cx => { for (let i = 0; i < 8; i++) { const a = i * .785 + this.t / 1800; cx.fillStyle = T.r[2]; cx.globalAlpha = .2; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(a) * 48, Y + Math.sin(a) * 40); cx.lineTo(X + Math.cos(a + .36) * 48, Y + Math.sin(a + .36) * 40); cx.fill(); } }); const sz = Math.min(88, ph - 10, pw - 10); let im = weaponSprite(this.w, sz, this.t % 2600 < 130); if (this.fl > .3) im = silhouette(im, '#ffffff'); cx.drawImage(im, Math.round(X - sz / 2), Math.round(Y - sz / 2 + Math.sin(this.t / 320) * 3)); Parts.draw(cx);
    const gx = por ? 6 : pw + 9, gy = por ? y + ph + 2 : 20, gw = Math.floor((W - gx - 6) / 3), tl = wrap(TYPE_INFO[el], W - 30), two = por || W < 300, dh = two ? 65 : 52, gh = Math.floor((H - gy - dh - 5) / 3); this.els.forEach((t, i) => { const bx = gx + (i % 3) * gw, by = gy + Math.floor(i / 3) * gh; button(bx + 1, by + 1, gw - 2, gh - 3, TYPES[t].n, i === this.e, { c: TYPES[t].c }); zone(bx, by, gw, gh, () => { if (this.e === i) this.go(); else this.sel(i); }); });
    const dy = H - dh - 3; win(5, dy, W - 10, dh); tl.slice(0, two ? 2 : 1).forEach((l, i) => text(l, 14, dy + 5 + i * 12)); const q = two ? 13 : 0; const n = f => TYPE_IDS.filter(f).map(t => TYPES[t].n).join(', '); text(fit('Fuerte: ' + n(t => typeMult(el, [t]) > 1), W - 30), 14, dy + 18 + q, '#2c7c40', SH_D); text(fit('Débil: ' + n(t => typeMult(t, [el]) > 1), W - 30), 14, dy + 31 + q, '#a83c2c', SH_D);
  }
}
/* Se pelea con un arma por mano: Brasa da la que falta (también a partidas viejas con una sola) */
async function segundaArma() {
  const a = G.arsenal[0], f = a && a.f === 'escudo' ? 'espada' : 'escudo', w = mkWeapon(f, 'forja', clamp(a ? a.lv : 5, 5, 20), { iv: 14 });
  await say([`Toma: ${wName(w)}. Ahora tú decides cómo pelear: con una sola arma o con una en cada mano.`, 'Con una pegas y aguantas más. Con dos tienes más técnicas y ataques combinados, pero también más debilidades.', 'Lo eliges en tu Arsenal. Dos armas del mismo elemento resuenan; si son distintas, crean una sinergia.'], 'Brasa'); giveWeapon(w); seeDex(w, 2); sfx('item');
}
async function newGame() {
  G = newState(); const st = new CurtainScene(); run(st); await fadeIn(500);
  await say(['En Zaah, el acero respira.', 'Hace mil años, la primera fragua dio alma a las armas. Desde entonces brotan de la hierba, de la lava y del hielo, buscando una mano digna.', 'Quien aprende a escucharlas se llama Portador. Hoy, la fragua de Aldea Yunque espera a Aldebaran.']);
  await fadeOut(250); const ok = run(new CustomizeScene()); fadeIn(250); if (!await ok) { await fadeOut(200); st.done(); return false; } st.k = 1;
  await say([`${G.name}, ¿eh? Yo soy Brasa, la herrera. Llegas justo a tiempo.`, 'Tengo tres armas dormidas en Forja Pura. Elige una y dale un alma elemental. Será tu primera compañera.'], 'Brasa'); await fadeOut(250); const p = run(new StarterScene()); music('ruinas'); fadeIn(250); const w = await p; giveWeapon(w); seeDex(w, 2); music('aldea'); await fadeIn(200); await segundaArma(); st.done(); return true;
}

/* ---------- Diálogos ---------- */
const TALK = {
  async brasa(W) {
    const F = G.flags, B = 'Brasa'; if (!F.brasa) { F.brasa = 1; await say([`¡Mírala! ${wName(G.arsenal[0])} ya se siente a gusto en tu mano.`, 'Toma estos Sellos de Ánima y Kits. Debilita al Errante y lánzale un Sello a una de sus armas para domarla.', 'Este Yunque te cura gratis, y desde aquí puedes forjar armas con tres metales y un núcleo. El Baúl azul guarda todo lo que no quepa en tu cinturón de cinco.', 'Tres Maestros de Forja custodian los Emblemas de Zaah: Silvana en el Bosque, Ignar en el Volcán y Aurelio en el Bastión. ¡Que el acero te escuche!'], B); return saveGame(true); }
    if (G.arsenal.length + G.box.length < 2) { await segundaArma(); return saveGame(true); }
    if (!F.regalo && G.count.caught > 0) { F.regalo = 1; addItem('hierro', 3); addItem('nucleo_viento'); sfx('item'); return say(['¡Ya domaste tu primera arma! Te ganaste esto: Hierro ×3 y un Núcleo de Viento.', 'Examina el Yunque y elige "Forjar un arma". Tú decides el chasis.'], B); }
    if (!F.zaahita && emblems() >= 2) { F.zaahita = 1; addItem('zaahita'); sfx('item'); await say(['Con dos emblemas ya puedo confiarte esto: Zaahita, el mineral de dos caras. Solo encontré una en toda mi vida.', 'Junta dos armas del mismo tipo, de distinto elemento y en su forma final. En el Yunque elige «Fusionar dos armas»: nacerá una sola, con los dos elementos y más fuerte que cualquiera.', 'Un arma así no admite otra a su lado: se empuña sola. Y las dos que la forman no vuelven, piénsalo bien.'], B); return saveGame(true); }
    return say(F.fin ? 'Gran Portador... y yo te conocí sin saber por dónde se agarra un hacha.' : emblems() === 2 ? ['Dos emblemas. Aurelio cambia de armas al perder vida: mira qué empuña y cambia tú también.'] : emblems() === 1 ? 'Ignar lleva dos armas: un ataque de barrido le pega más fuerte. Y cúbrete cuando junte Ímpetu.' : 'Las armas evolucionan al nivel 10 y al 22. Con una Piedra también pueden cambiar de rama y ganar un segundo tipo.', B);
  },
  async tienda() { await say('¡Bienvenido a la Tienda del Sello! Mira con calma.'.replace('Bienvenido', 'Te doy la bienvenida'), 'Tendera'); await run(new ShopScene(shopStock())); saveGame(true); },
  async mercader() { await say('Viajo con la forja a cuestas. ¿Compras o vendes?', 'Mercader'); await run(new ShopScene(shopStock())); saveGame(true); },
  async nina() { return say(G.flags.fin ? '¡Yo te vi salir de la aldea con una sola arma! ¡Y ahora mira!' : emblems() ? '¿Es un emblema de verdad? ¡Brilla más que mi cuchara!' : pick(['¡En la hierba hay Errantes! Son armaduras vacías que las armas mueven solas.', 'Mi hermano dice que las Dagas atacan dos veces. ¡Yo quiero unas!']), 'Mila'); },
  async viejo() { return say(pick([['Filo Rápido vence a Impacto Pesado. Impacto Pesado quiebra Astas y Escudos. Astas y Escudos frenan al Filo Rápido. Con eso ganas medio combate.'], ['Un arma con estado alterado se deja domar más fácil. La Escarcha y la Parálisis son las mejores.'], ['Detrás de cada roca agrietada hay algo que alguien no quiso compartir.']]), 'Viejo Tomás'); },
  async guardia() { return say(G.flags.t_m1 ? 'Venciste a Silvana... El paso del este de la Pradera ya es tuyo.' : 'Al norte está la Pradera del Filo. Si te hieren, vuelve al yunque: curarte es gratis.', 'Guardia'); },
  async abuela() { if (!G.flags.abuela) { G.flags.abuela = 1; addItem('kit', 3); addItem('pano', 1); sfx('item'); return say(['¿Te vas a los caminos? Llévate esto: Kit de Afilado ×3 y un Paño Purificador.', 'Y si te cansas, tu cama siempre está hecha. Descansar te devuelve toda la vida.'], 'Abuela'); } return say('Come algo antes de salir. Las armas no comen, pero tú sí.', 'Abuela'); },
  async cronista() {
    const n = dexCount(2), P = [[5, { sello_t: 3 }], [15, { piedra_solar: 1 }], [30, { piedra_astral: 1, drusa: 1 }], [60, { drusa: 5 }], [120, { sello_m: 10, drusa: 10 }]], k = G.flags.cron || 0; if (k < P.length && n >= P[k][0]) { G.flags.cron = k + 1; for (const id in P[k][1]) addItem(id, P[k][1][id]); sfx('item'); return say([`¡${n} formas en tu Códice! La historia te lo agradece.`, `Recibiste ${Object.keys(P[k][1]).map(id => `${ITEMS[id].n} ×${P[k][1][id]}`).join(' y ')}.`], 'Cronista Elio'); }
    return say(k < P.length ? [`Doce familias por diez elementos: ciento veinte formas. Llevas ${n}.`, `Cuando llegues a ${P[k][0]}, ven a verme. Pago bien la buena información.`] : 'Las ciento veinte formas... Mi libro está completo gracias a ti.', 'Cronista Elio');
  },
  async guardia_volcan(W, e, ok) { return say(ok ? G.flags[e.id] ? 'Cuidado con las piedras sueltas. Y con la lava.' : '¡El Emblema de la Hoja! Silvana no lo regala. Adelante, el Paso Volcánico es tuyo.' : 'Alto. Más allá está el Paso Volcánico. Sin el Emblema de la Hoja te derretirías. Lo entrega la Maestra Silvana, en el Bosque Esmeralda, al oeste.', 'Guardia del Paso'); },
  async guardia_ruinas(W, e, ok) { return say(ok ? G.flags[e.id] ? 'Abrígate. El hielo no perdona.' : 'Hoja y Brasa, dos emblemas. Puedes subir a las Ruinas Heladas.' : 'Las Ruinas Heladas están al norte. Solo dejo pasar a quien traiga dos Emblemas de Forja. Aunque... si pudieras congelar el agua, yo no te vería pasar.', 'Guardia del Norte'); }
};
function objective() {
  const F = G.flags, [a, b, c] = G.emb; if (F.fin) return 'Completa el Códice, busca las reliquias y pide la revancha a los tres Maestros.';
  if (!F.brasa) return 'Habla con Brasa, la herrera.'; if (!F.anvil_pradera && !a) return 'Sal de la aldea por el norte y explora la Pradera del Filo. Doma armas en la hierba alta.';
  if (!a) return 'Ve al oeste, al Bosque Esmeralda, y vence a la Maestra Silvana.'; if (!b) return 'El guardia al este de la Pradera te dejará pasar. Vence al Maestro Ignar en el Paso Volcánico.';
  return 'Sube por el norte del Bosque a las Ruinas Heladas, cruza al Bastión y vence al Gran Maestro Aurelio.';
}

/* ---------- Final ---------- */
class CreditsScene {
  constructor() { this.t = 0; this.lines = ['FORJALMA', 'Crónicas del Acero Vivo', '', `${G.name} recibió el Emblema del Ánima`, 'y Zaah volvió a escuchar al acero.', '', '— Tu viaje —', `Tiempo: ${fmtTime(G.time)}`, `Pasos: ${G.steps}`, `Combates ganados: ${G.count.won}`, `Armas domadas: ${G.count.caught}`, `Armas forjadas: ${G.count.forged}`, `Evoluciones: ${G.count.evo}`, `Códice: ${dexCount(2)} de 120`, '', '— Tu arsenal —', ...G.arsenal.map(w => `${wName(w)}, Nv ${w.lv}`), '', '— Maestros de Forja —', 'Silvana, la Segadora', 'Ignar, el Fundidor', 'Aurelio, Gran Maestro', '', 'Un trono sin rival se oxida.', 'Los tres Maestros esperan la revancha.', '', '', 'Gracias por jugar']; }
  enter() { music('titulo'); fadeIn(800); } get end() { return this.lines.length * 16 + 30; }
  update(dt) { this.t += dt * (Input.held.a ? 4 : 1); if (this.t * .018 > this.end + 60) this.finish(); }
  finish() { if (this.f) return; this.f = 1; fadeOut(700).then(() => this.done()); }
  key(a) { if (a === 'b' || a === 'menu') this.finish(); } tap() { this.t += 1200; }
  draw(cx) { const W = View.W, H = View.H, gy = Math.round(H * .8); forgeSky(cx, W, H, gy); G.arsenal.forEach((w, i) => { const n = G.arsenal.length, x = W / 2 + (i - (n - 1) / 2) * Math.min(56, (W - 20) / n); shadow(cx, x, gy + 12, 14, 3, .4); cx.drawImage(weaponSprite(w, 48, (Clock.t + i * 500) % 3000 < 120), Math.round(x - 24), Math.round(gy - 40 + Math.sin(Clock.t / 420 + i) * 3)); }); cx.globalAlpha = .45; box(0, 0, W, gy - 44, '#180c20'); cx.globalAlpha = 1; const y0 = H * .7 - Math.min(this.t * .018, this.end + 60); cx.save(); cx.beginPath(); cx.rect(0, 6, W, gy - 54); cx.clip(); this.lines.forEach((l, i) => { const y = y0 + i * 16; if (y > -12 && y < H) textC(l, W / 2, Math.round(y), i === 0 || l[0] === '—' ? GOLD : '#ffffff', '#28101c'); }); cx.restore(); textR(View.touch ? 'Toca para avanzar' : 'B: saltar', W - 6, H - 13, '#e0a890', '#28101c'); }
}
async function ending(W) { G.flags.fin = 1; await say(['El trono se apaga. Las hojas de los muros giran, una por una, hacia ti.', 'Zaah tiene un nuevo Gran Portador.']); if (G.flags.t_k5) await say([`¡Lo lograste, ${G.name}! Antares no dejó de brillar en toda la pelea.`, 'Cuando se te quite el cansancio, búscanos en Aldea Yunque.'], 'Kael'); await fadeOut(900); G.arsenal.forEach(repair); saveGame(true); await run(new CreditsScene()); worldMusic(); await fadeIn(500); await say('Los caminos siguen abiertos: quedan reliquias, formas del Códice y tres revanchas.'); }

/* ---------- Bucle de partida ---------- */
async function playWorld() { const w = new WorldScene(), p = run(w); w.load(G.map, G.x, G.y, G.dir); if (w.solid(w.p.x, w.p.y)) w.goAnvil('aldea'); worldMusic(); fadeIn(400); if (!G.flags.hola) { G.flags.hola = 1; await wait(500); await w.event(async () => { await say(View.touch ? 'Camina con la cruceta o toca el lugar al que quieras ir. A es para hablar, mantén B para correr y en MENÚ está tu equipo. En menús y combates, toca directo la pantalla.' : 'Camina con las flechas o WASD, habla con Z o Enter, corre con Shift y abre el menú con X o Esc. También puedes hacer clic en el lugar al que quieras ir.'); }); } return p; }
async function gameFlow(resume) {
  if (resume) { G = resume; Store.mine = Store.get(SAVE_KEY); await playWorld(); }
  for (; ;) { const r = await run(new TitleScene()); if (r === 'new') { if (!await newGame()) continue; } else { const s = readSave(); if (!s) continue; G = s; Store.mine = Store.get(SAVE_KEY); } await playWorld(); }
}
