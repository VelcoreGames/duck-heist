/* ============================================================
   MÓDULO 12 · DIÁLOGOS, MENÚS E INVENTARIO
   ============================================================ */
class DialogScene {
  constructor(text_, o = {}) { this.overlay = true; this.o = o; this.src = text_; this.page = 0; this.n = 0; this.build(); }
  build() { this.bw = Math.min(View.W - 8, 312); this.per = 3; const l = wrap(this.src, this.bw - 26); this.pages = []; for (let i = 0; i < l.length; i += this.per) this.pages.push(l.slice(i, i + this.per)); this.pw = View.W; this.page = Math.min(this.page, this.pages.length - 1); }
  get len() { return this.pages[this.page].reduce((s, l) => s + l.length, 0); }
  update(dt) { if (this.pw !== View.W) this.build(); const a = this.n; if (this.n < this.len) { this.n += dt / (Input.held.a || Input.held.b ? 7 : 20); if (Math.floor(this.n / 3) !== Math.floor(a / 3)) sfx('text'); } else if (this.o.opts && this.page === this.pages.length - 1 && !this.list) { this.list = new List({ items: this.o.opts.map(n => ({ n })), cur: 0, cancel: this.o.cancel !== false, onPick: (_, i) => this.done(i), onBack: () => this.done(-1) }); } }
  key(a) { if (this.list) return this.list.key(a); if (a !== 'a' && a !== 'b') return; if (this.n < this.len) { this.n = this.len; return; } if (this.page < this.pages.length - 1) { this.page++; this.n = 0; sfx('move'); } else if (!this.o.opts) { sfx('move'); this.done(); } }
  tap() { if (!this.list) this.key('a'); }
  draw() {
    const w = this.bw, h = 54, x = Math.round((View.W - w) / 2), y = View.H - h - 4; win(x, y, w, h, 'solida'); let k = Math.floor(this.n); this.pages[this.page].forEach((l, i) => { text(l, x + 12, y + 7 + i * 13, INK, SH_D, Math.max(0, k)); k -= l.length; });
    if (this.o.who) { const nw = textW(this.o.who) + 16; button(x + 8, y - 11, nw, 15, this.o.who, false, { c: '#8c5c34' }); }
    if (this.n >= this.len && !this.o.opts) text('▼', x + w - 15, y + h - 15 + (Math.sin(Clock.t / 140) > 0 ? 1 : 0), '#d84830', SH_D);
    if (this.list) { const it = this.list.items, rh = rowH(), vis = Math.min(it.length, Math.floor((y - 20) / rh)), ow = Math.max(...it.map(i => textW(i.n))) + 32, oh = vis * rh + 12, ox = x + w - ow, oy = y - oh - 2; win(ox, oy, ow, oh, 'solida'); this.list.draw(ox + 6, oy + 6, ow - 12, vis * rh); }
  }
}
const say = async (t, who) => { for (const s of [].concat(t)) await run(new DialogScene(s, { who })); };
const choose = (t, opts, o = {}) => run(new DialogScene(t, { opts, ...o }));
const Toast = { l: [], add(t) { const o = this.l.find(o => o.t === t); if (o) o.a = Math.min(o.a, 200); else this.l.push({ t, a: 0 }); }, draw(dt) { this.l = this.l.filter(o => (o.a += dt) < 2200); this.l.slice(-2).forEach((o, i) => { const s = fit(o.t, View.W - 26), w = textW(s) + 18, k = Math.min(1, o.a / 160, (2200 - o.a) / 160), y = 4 + i * 20 - (1 - k) * 24; win((View.W - w) / 2, y, w, 19, 'aviso'); textC(s, View.W / 2, y + 4, '#ffffff', SH_L); }); } };

/* Fondo de los menús: la gran fragua (arte/fondos.glsl, ESC 24), oscurecida y teñida según la pantalla */
function menuBg(title, hue = '#4c5c78', ic = null) {
  const o = View.ox, W = View.cv.width / View.k, H = View.H, cx = View.cx, w2 = Math.round(W * 2), h2 = H * 2, px_ = Math.round(w2 * .58), py = Math.round(h2 * .62), f = Fondos.pon('menu', w2, h2, px_, py, 489, 276); hue = mix(hue, '#1a1620', .5); cx.save(); cx.translate(-o, 0);
  if (f) { cx.drawImage(f, 0, 0); if (!calmo()) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .13 + Math.sin(Clock.t / 170) * .03 + Math.sin(Clock.t / 73) * .025; cx.drawImage(resplandor('#f07020', 60), px_ / 2 - 75, py / 2 - 75, 150, 150); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; } } else box(0, 0, W, H, '#141016');
  cx.globalAlpha = .46; box(0, 0, W, H, mix(hue, '#07060a', .62)); cx.globalAlpha = 1;
  if (!calmo()) for (let i = 0; i < 16; i++) { const v = .00006 + (i % 5) * .000018, q = (Clock.t * v + i * .618) % 1, x = (i * 137.5 % W) + Math.sin(Clock.t / 900 + i) * 8; cx.globalAlpha = .8 * (1 - q); cx.fillStyle = i % 3 ? '#f08030' : '#ffd070'; cx.fillRect(Math.round(x * 2) / 2, Math.round((H - q * H) * 2) / 2, i % 4 ? .5 : 1, i % 4 ? .5 : 1); } cx.globalAlpha = 1;
  cabeza(title, hue, ic, W); cx.restore(); text(title, ic ? 27 : 9, 2, '#fff4dc', '#07060a'); if (ic) icono(ic, 7, 0, 16);
}
/* cabecera: viga de hierro con filo de bronce */
function cabeza(title, hue, ic, W) {
  W = Math.ceil(W); View.cx.drawImage(placa(`cab${W}${hue}`, W, 19, (P, w, h) => P.area(0, 0, w, h, (i, j) => { if (j > 33) return j < 36 ? alfa('#000000', .5 - (j - 34) * .2) : 0; if (j > 32) return '#07060a'; if (j > 29) return j === 30 ? '#f0c880' : j === 31 ? '#a8743c' : '#54341e'; if (j === 29) return '#07060a'; const q = j / 30 + (((i & 1) + (j & 1) * 2) / 4 - .4) * .16 + (rn(i >> 1, j) - .5) * .16; return j === 0 ? mix(hue, '#ffffff', .2) : mix(mix(hue, '#ffffff', .04), '#08070c', clamp(.35 + Math.round(q * 6) / 12, 0, 1)); })), 0, 0);
}
const backBtn = sc => { const w = 46; button(View.W - w - 4, 1, w, 13, 'Volver', false, { c: '#7c5040' }); zone(View.W - w - 14, 0, w + 14, 18, () => sc.key('b')); };
/* fila de pestañas pegada a la orilla de arriba de su panel */
function pestanas(x, y, w, l, cur, fn, o = {}) { const n = l.length, tw = Math.floor(w / n); l.forEach((t, i) => { const X = x + 4 + i * Math.floor((w - 8) / n), ww = Math.floor((w - 8) / n) - 1, [s, ic] = [].concat(t); pestana(X, y, ww, 19, s, i === cur, ic, !!o.foco && i === cur); zone(x + i * tw, y - 2, tw, 21, () => { if (i !== cur) sfx('move'); fn(i); }); }); }
const mas = w => w.tp ? ` +${w.tp}` : '';                         // mejoras de la fragua
function weaponRow(w, x, y, wd, h, sel, o = {}) {
  const wide = wd > 250, cx = View.cx; x = Math.round(x); y = Math.round(y); wd = Math.round(wd); h = Math.round(h); if (sel) brasa(x, y, wd, h);
  cx.drawImage(placa(`arma${wd}x${h}${w.t.join()}${sel ? 1 : 0}${o.dim ? 1 : 0}`, wd, h, (P, W, H) => { const R = w.t.map(t => TYPES[t].r), c = R[0][3] || R[0][2], M = sel ? ['#ffe8b0', '#e8b058', '#a86c2c', '#5c3418'] : BRONCE; P.area(0, 0, W, H, (i, j) => { const e = Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j), d = Math.min(i, j, W - 1 - i, H - 1 - j); if (e < 2) return 0; if (d < 1 || e < 4) return '#07060a'; if (d === 1) return j === 1 ? M[0] : i === 1 ? M[1] : M[2]; if (d === 2) return '#0a080c'; if (i < 9) { const r = R[Math.min(R.length - 1, Math.floor((j - 2) / (H - 4) * R.length))]; return i < 4 ? r[1] : i < 7 ? r[2] : '#07060a'; }
    const q = i / W * 1.5 + (((i & 1) + (j & 1) * 2) / 4 - .4) * .16 + (rn(i >> 1, j) - .5) * .1 + j / H * .3, k = mix(c, '#17141c', clamp(.5 + Math.round(q * 6) / 12, 0, 1)); return o.dim ? mix(k, '#101014', .7) : sel ? mix(k, '#80502c', .34) : k; }); if (wide) { P.area(72, 5, 1, H - 10, () => '#08060a'); P.area(73, 5, 1, H - 10, () => '#5a4634'); } }), x, y);
  View.cx.drawImage(weaponSprite(w, 24), x + 6, Math.round(y + (h - 24) / 2 - (sel ? Math.abs(Math.sin(Clock.t / 200)) * 2 : 0))); const ix = x + 34, y1 = y + Math.floor((h - 24) / 2), bx = wide ? x + wd * .52 : ix, by = wide ? y1 + 9 : y1 + 16, bw = wide ? wd * .3 : wd - 34 - 52;
  text(fit(wName(w) + mas(w), wide ? wd * .52 - 38 : wd - 34 - 34), ix, wide ? y1 : y1 + 1, INK); if (wide) { typeTag(w.t[0], ix, y1 + 13); w.t.slice(1).forEach((t, i) => typeTag(t, ix + 38 * (i + 1), y1 + 13)); if (w.t.length < 3) text(fit(manosDe(w), bx - ix - 38 * w.t.length - 10), ix + 38 * w.t.length + 4, y1 + 12, '#b09c7c', SH_D); text('Exp', bx, by - 4, '#8c94a4', SH_D); textR('Nv' + w.lv, x + wd - 6, y1); textR('Vida ' + maxHp(w), x + wd - 6, y1 + 12, '#b09c7c', SH_D); } else { textR('Nv' + w.lv, x + wd - 6, y1 + 1); textR('Vida ' + maxHp(w), x + wd - 6, y1 + 12, '#b09c7c', SH_D); }
  if (o.mano) { box(x + 5, y + h - 14, 10, 12, '#07060a'); box(x + 6, y + h - 13, 8, 10, '#c88838'); box(x + 6, y + h - 13, 8, 1, '#ffe0a0'); textC(o.mano, x + 10, y + h - 14, '#241208', null); } xpBar(bx + (wide ? 20 : 0), by + 2, bw - (wide ? 20 : 0), xpRatio(w));
}
class ArsenalScene {
  constructor(o = {}) { this.o = { mode: 'view', ...o }; this.mk(); }
  mk() { const cur = this.list?.cur || 0; this.list = new List({ items: G.arsenal, cur, cancel: !this.o.force, render: (w, x, y, cw, h, sel, i) => weaponRow(w, x, y + 1, cw, h - 1.5 | 0, sel || this.mv === i, { dim: this.o.ban?.includes(i), mano: this.manoDe(i) }), onPick: (w, i) => this.pick(w, i), onBack: () => { if (this.mv != null) this.mv = null; else this.done(-1); } }); }
  manoDe(i) { const o = this.o; if (o.mode === 'swap') return o.d[0] === i ? o.d[1] < 0 ? '1' : ($E ? 'R' : 'D') : o.d[1] === i ? ($E ? 'L' : 'I') : ''; if (o.mode !== 'view') return ''; const [a, b] = empunadas(G.arsenal, G.manos), w = G.arsenal[i]; return w === a ? b ? ($E ? 'R' : 'D') : '1' : w === b ? ($E ? 'L' : 'I') : ''; }
  /* con una o con dos armas: cada quien elige su manera de pelear */
  cambia() {
    const a = G.arsenal[0], p = porQueSola(a); if (p) { sfx('deny'); return Toast.add(p); } if (!G.arsenal.some(w => caben(a, w))) { sfx('deny'); return Toast.add('Ninguna de tus armas la puede acompañar'); }
    G.manos = G.manos === 1 ? 2 : 1; sfx('ok'); Toast.add(G.manos === 1 ? 'Pelearás con una sola arma' : 'Pelearás con un arma en cada mano');
  }
  async pick(w, i) {
    const m = this.o.mode; if (m === 'pick') return this.done(i);
    if (this.mv != null) { const a = G.arsenal; [a[this.mv], a[i]] = [a[i], a[this.mv]]; this.mv = null; return; }
    if (m === 'swap') { const d = await this.compania(i, this.o.d); if (!d) return; if (d.join() === this.o.d.join()) return say('Ya las llevas así.'); return this.done(d); }
    const c = await choose(`¿Qué hacer con ${wName(w)}?`, ['Empuñar', 'Ver ficha', 'Mover', 'Poner nombre', 'Cancelar']); if (c === 0) { const d = await this.compania(i, empunadas(G.arsenal, G.manos).map(q => G.arsenal.indexOf(q))); if (d) this.toma(d); } if (c === 1) await run(new SheetScene(G.arsenal, i)); if (c === 2) this.mv = i; if (c === 3) await bautizar(w, 'Nuevo nombre');
  }
  /* con qué llevar el arma i: solo salen las que de verdad la pueden acompañar, primero la que ya traes en la mano. Devuelve [derecha, izquierda o -1] */
  async compania(i, d) {
    const A = G.arsenal, w = A[i], l = A.map((q, j) => j).filter(j => caben(w, A[j])).sort((a, b) => d.includes(b) - d.includes(a) || a - b), por = porQueSola(w), swap = this.o.mode === 'swap';
    for (; ;) {
      const c = await choose(`${por ? `${por}.` : l.length ? `¿Con qué llevas ${wName(w)}?` : `Ninguna de tus armas puede acompañar a ${wName(w)}.`}${swap ? ' Cambiar gasta tu turno.' : ''}`, [...l.map(j => `Con ${wName(A[j])}`), por ? 'Empuñarla' : 'Solo esta arma', 'Ver ficha', 'Cancelar']);
      if (c === l.length + 1) { await run(new SheetScene(A, i)); continue; } if (c < 0 || c > l.length) return null; const e = c < l.length ? acomoda(w, A[l[c]]).map(q => A.indexOf(q)) : [i, -1]; return e;
    }
  }
  /* fuera de combate: las que empuñas pasan al frente del cinturón */
  toma([i, j]) { const A = G.arsenal, a = A[i], b = j < 0 ? null : A[j]; if (b) G.manos = 2; else if (A.some(q => caben(a, q))) G.manos = 1; G.arsenal = [a, b, ...A].filter((q, n, l) => q && l.indexOf(q) === n); this.list.items = G.arsenal; this.list.cur = 0; sfx('ok'); Toast.add(b ? 'Pelearás con un arma en cada mano' : 'Pelearás con una sola arma'); }
  key(a) { if (this.o.mode === 'view' && this.mv == null && (a === 'left' || a === 'right')) return a === 'left' ? this.cambia() : void this.ver(); this.list.key(a); }
  draw() {
    const v = this.o.mode === 'view' && this.mv == null, W = View.W, H = View.H; menuBg(this.o.title || (this.mv != null ? 'Elige el lugar nuevo' : this.o.mode === 'swap' ? 'Cambiar de armas' : 'Arsenal'), '#4c7068', 'arsenal'); backBtn(this); const w = Math.min(W - 10, 340), x = Math.round((W - w) / 2), pie = v ? 19 : 0, rh = Math.min(38, Math.floor((H - 20 - pie) / 5)); this.list.rh = rh; this.list.draw(x, 19, w, rh * 5); if (!v) return;
    /* una o dos armas, y qué se gana con lo que llevas */
    const M = modoDe(...empunadas(G.arsenal, G.manos)), y = 20 + rh * 5, bw = Math.floor((w - 4) / 2); button(x, y, bw, 17, vaSola(G.arsenal[0]) ? DOS_MANOS.includes(G.arsenal[0].f) ? 'A dos manos' : 'Se empuña sola' : empunadas(G.arsenal, G.manos)[1] ? 'Peleas con dos' : 'Peleas con una', false, { c: '#3c6c9c' }); zone(x, y - 1, bw, 20, () => this.cambia()); button(x + bw + 4, y, bw, 17, 'Ver estrategia', false, { c: '#74589c' }); zone(x + bw + 4, y - 1, bw, 20, () => this.ver());
    if (H - y > 60) { textC(M.n, W / 2, y + 22, GOLD, SH_L); wrap(M.d, w).slice(0, 2).forEach((l, i) => textC(l, W / 2, y + 35 + i * 12, '#ffffff', SH_L)); }
  }
  ver() { return run(new EstiloScene(empunadas(G.arsenal, G.manos))); }
}
/* barra de estadística: canal hundido y metal con brillo */
const STAT_C = ['#58a058', '#cc5c40', '#d09830', '#6c64c8', '#4898b8', '#c05c98'];
function barra(x, y, w, r, c) { box(x, y, w, 5, '#07060a'); box(x + 1, y + 1, w - 2, 3, '#26222a'); const n = Math.max(1, Math.round((w - 2) * r)); box(x + 1, y + 1, n, 3, c); box(x + 1, y + 1, n, 1, mix(c, '#ffffff', .4)); box(x + 1, y + 3, n, 1, mix(c, '#000000', .35)); }
/* Ficha del arma: datos y técnicas */
class SheetScene {
  constructor(l, i = 0) { this.l = l; this.i = i; this.tab = 0; this.m = 0; }
  key(a) { const n = this.w.mv.length; if (a === 'b' || a === 'a' && !this.tab) { if (a === 'a') { this.tab = 1; sfx('ok'); return; } sfx('back'); return this.done(this.i); } if (a === 'left' || a === 'right') { this.tab ^= 1; sfx('move'); } if (a === 'up' || a === 'down') { const d = a === 'up' ? -1 : 1; sfx('move'); if (this.tab) this.m = (this.m + d + n) % n; else this.i = (this.i + d + this.l.length) % this.l.length; } }
  get w() { return this.l[this.i]; }
  draw(cx) {
    const w = this.w, W = View.W, H = View.H, por = View.portrait, T = TYPES[w.t[0]], T2 = TYPES[w.t[1] || w.t[0]]; menuBg(this.tab ? 'Técnicas' : 'Ficha del arma', mix(T.c, '#405070', .55), 'arsenal'); backBtn(this); button(W - 101, 1, 48, 13, 'Nombre', false, { c: '#3c8c54' }); zone(W - 103, 0, 52, 18, () => bautizar(w, 'Nuevo nombre'));
    const nar = !por && W < 300, lw = por ? W - 12 : nar ? 92 : 116, lh = por ? 92 : H - 24; win(6, 20, lw, lh); const sx = 6 + (por ? 8 : (lw - 72) / 2), sy = 26; nicho(sx, sy, 72, 72, mix(mix(T.r[3], T2.r[3], .5), '#1a1420', .35), '#0e0b12'); shadow(cx, sx + 36, sy + 65, 22, 4); cx.drawImage(weaponSprite(w, 64, Clock.t % 4000 < 130), sx + 4, Math.round(sy + 2 + Math.sin(Clock.t / 400) * 2));
    const tx = por ? sx + 80 : 14, ty = por ? 25 : 101, tw = por ? lw - 98 : lw - 16; text(fit(wName(w) + mas(w), tw), tx, ty); text(fit(w.nick ? especie(w) : `${FAM[w.f].n} · ${w.ley ? 'Legendaria' : w.fus > 1 ? '4 almas' : w.fus ? 'Dos almas' : `Etapa ${w.st + 1}`}`, tw), tx, ty + 12, '#b0a490', SH_D); typeTag(w.t[0], tx, ty + 26); if (w.t[1]) typeTag(w.t[1], tx + 38, ty + 26); if (w.t[2]) w.t.slice(2).forEach((t, i) => typeTag(t, tx + i * 38, ty + 39)); else text(fit(manosDe(w), tw), tx, ty + 38, '#d89860', SH_D); if (w.ley) text('★ Leyenda', tx, ty + 50, '#f0b43c', SH_D); else if (w.relic) text('★ Reliquia', tx, ty + 50, '#b07810', SH_D);
    const x = por ? 6 : lw + 10, y = por ? 116 : 20, ww = por ? W - 12 : W - lw - 16, hh = H - y - 4; win(x, y + 18, ww, hh - 18); pestanas(x, y, nar ? ww : Math.min(ww - 52, 170), ['Datos', 'Técnicas'], this.tab, i => this.tab = i); if (nar) text('Nv ' + w.lv, tx, H - 21); else textR('Nivel ' + w.lv, x + ww - 9, y + 4, GOLD, SH_D);
    if (!this.tab) { STAT_K.forEach((k, i) => { const v = baseStat(w, k), yy = y + 24 + i * 13; text(STAT_N[k], x + 10, yy); textR(v, nar ? x + ww - 10 : x + 108, yy); const bx = x + 114, bw = ww - 124; if (!nar && bw > 14) barra(bx, yy + 3, bw, Math.min(1, v / ((k === 'ps' ? 190 : 150) * Math.max(1, w.lv / 50))), STAT_C[i]); }); const yy = y + 104; if (yy + 24 < y + hh) { text(nar ? 'Próximo' : 'Siguiente nivel', x + 10, yy); textR(w.lv >= maxLv() ? 'Máximo' : `${xpFor(w.lv + 1) - w.xp} EXP`, x + ww - 10, yy); xpBar(x + 10, yy + 14, ww - 20, xpRatio(w)); const ev = w.ley ? LEY[w.ley].de : w.fus > 1 ? 'Quinta forma: nada le pega de más' : w.fus ? 'Cuarta forma: se empuña sola' : w.st < 2 ? `Evoluciona al Nv ${EVO_LV[w.st]}` : 'Etapa final · acepta Zaahita'; let ty = yy + 20; for (const [t, sep] of [[ev + (w.br || w.fus || w.ley || w.lv < 10 || w.st === 2 ? '' : ' · acepta Piedra'), 4], [w.ley ? LEY[w.ley].cuento : FAM[w.f].rol, 0]]) { const ls = wrap(t, ww - 20); if (ty + ls.length * 12 > y + hh - 2) break; ls.forEach(l => { text(l, x + 10, ty, '#b0a490', SH_D); ty += 12; }); ty += sep; } } }
    else { const rh = Math.min(20, Math.floor((hh - 72) / 4)); w.mv.forEach((m, i) => { const mv = MOVES[m.id], yy = y + 23 + i * rh; button(x + 8, yy, ww - 16, rh - 2, '', this.m === i, { c: TYPES[mv.t].c }); text(fit(mv.n, ww - 66), x + 14, yy + (rh - 13) / 2, '#ffffff', mix(TYPES[mv.t].c, '#000000', .55)); textR(`${m.pp}/${mv.pp}`, x + ww - 14, yy + (rh - 13) / 2, '#ffffff', mix(TYPES[mv.t].c, '#000000', .55)); zone(x + 8, yy, ww - 16, rh, () => { this.m = i; sfx('move'); }, () => this.m = i); }); const mv = MOVES[w.mv[this.m % w.mv.length].id]; moveInfo(mv, x + 10, y + 25 + rh * 4, ww - 20); }
  }
}
function moveInfo(m, x, y, w) { const s = [CAT_N[m.c], m.p && `Pot ${m.p}`, m.a && `Prec ${m.a}`].filter(Boolean), one = textW(s.join(' · ')) <= w - 40; typeTag(m.t, x, y + 1); text(one ? s.join(' · ') : s[0], x + 40, y); if (!one) text(s.slice(1).join(' · '), x, y + 12); const o = one ? 13 : 24; wrap(describeMove(m), w).slice(0, one ? 3 : 2).forEach((l, i) => text(l, x, y + o + i * 11, '#b8b0a8', SH_D)); }

/* ---------- Mochila ---------- */
const addItem = (id, n = 1) => { G.bag[id] = (G.bag[id] || 0) + n; };
const useUp = id => { if (--G.bag[id] <= 0) delete G.bag[id]; };
class BagScene {
  constructor(o = {}) { this.o = o; this.tab = o.battle ? BAG.bt || 0 : BAG.t || 0; this.tabs = o.battle ? BAG_TABS.slice(0, 2) : BAG_TABS; this.tab = Math.min(this.tab, this.tabs.length - 1); this.mk(); }
  mk() { const cats = this.tabs[this.tab][1], items = Object.keys(ITEMS).filter(id => G.bag[id] > 0 && cats.includes(ITEMS[id].cat) && !(this.o.battle && ITEMS[id].cat === 'uso')).map(id => ({ id, n: ITEMS[id].n })); const cur = this.list?.cur || 0; this.list = new List({ items, cur, render: (it, x, y, w, h, sel) => itemRow(it.id, x, y, w, h, sel, '×' + G.bag[it.id]), onPick: it => this.pick(it.id), onBack: () => this.done(null) }); }
  key(a) { if (a === 'left' || a === 'right') { this.setTab((this.tab + (a === 'left' ? -1 : 1) + this.tabs.length) % this.tabs.length); return; } this.list.key(a); }
  setTab(t) { this.tab = t; if (this.o.battle) BAG.bt = t; else BAG.t = t; sfx('move'); this.list = null; this.mk(); }
  async pick(id) {
    const it = ITEMS[id]; if (this.o.battle) return this.done(id);
    if (it.cat === 'sello') return say('Úsalo en combate para domar un arma salvaje debilitada.'); if (it.cat === 'metal' || it.cat === 'nucleo') return say('Llévalo a una Forja o Yunque para despertar un arma nueva.');
    if (it.repel) { if (G.repel > 0) return say('El humo anterior todavía te rodea.'); useUp(id); G.repel = it.repel; this.mk(); sfx('miss'); return say('Un humo denso te envuelve. Las armas salvajes se alejan.'); }
    if (it.revive) return say('Llévala contigo: si caes en combate, se enciende sola y te levanta con media vida.'); if (it.cure && !it.heal) return say('Úsalo en combate cuando sufras un estado alterado.');
    if (it.heal) { const mx = vidaMax(G.arsenal), hp = Math.round(mx * G.vida); if (G.vida >= 1) return say('Ya tienes toda tu vida.'); useUp(id); G.vida = Math.min(1, (hp + it.heal) / mx); this.mk(); sfx('heal'); return say(`Usaste ${it.n}. Tu vida: ${Math.round(mx * G.vida)} de ${mx}.`); }
    if (it.une) { await fusionar(); this.mk(); return; }
    const i = await run(new ArsenalScene({ mode: 'pick', title: `Usar ${it.n} en...` })); if (i < 0) return; const w = G.arsenal[i];
    if (it.branch) { if (w.ley) return say(`${wName(w)} no cambia: su historia ya está escrita.`); if (w.fus) return say(`${wName(w)} ya lleva dos elementos.`); if (w.br) return say(`${wName(w)} ya siguió otra rama evolutiva.`); if (!canBranch(w)) return say(`${wName(w)} necesita llegar al nivel 10 para absorber la piedra.`); const b = BRANCH[it.branch], t2 = w.t[0] === b.t[0] ? b.t[1] : b.t[0]; if (await choose(`${wName(w)} ganará el segundo tipo ${TYPES[t2].n} y seguirá la rama ${b.n} para siempre. ¿Usar la piedra?`, ['Sí', 'No']) !== 0) return; useUp(id); await run(new EvolveScene(w, it.branch)); this.mk(); return; }
    if (it.lvl) { if (w.lv >= maxLv()) return say(`Ya alcanzó el nivel máximo${G.plus ? '' : ', el 100. En la partida plus se llega al 300'}.`); useUp(id); this.mk(); await levelUp(w); return; }
    const r = applyCure(w, it); if (!r) return say('No tendría ningún efecto.'); useUp(id); this.mk(); sfx('heal'); await say(r);
  }
  draw() {
    menuBg(this.o.battle ? 'Mochila de combate' : 'Mochila', '#8c6c40', 'mochila'); backBtn(this); const W = Math.min(View.W - 10, 340), x = (View.W - W) / 2; pestanas(x, 20, W, this.tabs.map(t => t[0]), this.tab, i => i !== this.tab && this.setTab(i));
    const dh = 38, h = View.H - 41 - dh - 4; win(x, 38, W, h); this.list.draw(x + 6, 45, W - 12, h - 13); if (!this.list.items.length) { cx0(.35, () => icono('mochila', View.W / 2 - 12, 56)); textC('No llevas nada aquí.', View.W / 2, 84, '#a89c8c', SH_D); }; win(x, View.H - dh - 2, W, dh); const it = this.list.items[this.list.cur]; if (it) wrap(ITEMS[it.id].d, W - 20).slice(0, 2).forEach((l, i) => text(l, x + 10, View.H - dh + 3 + i * 12)); if (!this.o.battle) textR(`${G.gold} de oro`, View.W - 60, 2, GOLD, '#181c28');
  }
}
const BAG = { t: 0, bt: 0 };
/* pinta algo medio apagado */
const cx0 = (a, fn) => { View.cx.globalAlpha = a; fn(); View.cx.globalAlpha = 1; };
function itemRow(id, x, y, w, h, sel, right) { if (sel) fila(x, y, w, h); View.cx.drawImage(itemIcon(id), Math.round(x + 5), Math.round(y + (h - 16) / 2)); text(fit(ITEMS[id].n, w - 31 - textW(right)), x + 25, y + (h - 11) / 2); textR(right, x + w - 5, y + (h - 11) / 2, '#d0a460', SH_D); }
async function levelUp(w) {
  const ups = gainXp(w, xpFor(w.lv + 1) - w.xp); sfx('lvl'); for (const u of ups) { await say(`¡${wName(w)} subió al nivel ${u.lv}! Vida +${u.now[0] - u.old[0]}, Ataque +${u.now[1] - u.old[1]}, Éter +${u.now[3] - u.old[3]}.`); for (const id of u.moves) await learnMove(w, id, say); } if (canEvolve(w)) await run(new EvolveScene(w));
}
/* Aprender una quinta técnica: elegir cuál olvidar */
async function learnMove(w, id, tell) {
  if (w.mv.some(m => m.id === id)) return; if (teach(w, id)) { sfx('learn'); await tell(`¡${wName(w)} aprendió ${MOVES[id].n}!`); return; }
  for (; ;) {
    const i = await run(new LearnScene(w, id)); if (i >= 0) { const old = MOVES[w.mv[i].id].n; w.mv[i] = { id, pp: MOVES[id].pp }; sfx('learn'); await tell(`${wName(w)} olvidó ${old} y aprendió ${MOVES[id].n}.`); return; }
    if (await choose(`¿Seguro que ${wName(w)} no aprenda ${MOVES[id].n}?`, ['No aprender', 'Volver a elegir']) === 0) return;
  }
}
class LearnScene {
  constructor(w, id) { this.w = w; const items = w.mv.map((m, i) => ({ id: m.id, i })).concat({ id, i: -1, isNew: 1 }); this.list = new List({ items, cur: 4, onPick: it => this.done(it.i), onBack: () => this.done(-1), render: (it, x, y, cw, h, sel) => { const m = MOVES[it.id]; button(x + 1, y + 1, cw - 2, h - 3, '', sel, { c: TYPES[m.t].c }); const sh = mix(TYPES[m.t].c, '#000000', .55); text(fit(m.n, cw - 70), x + 8, y + (h - 13) / 2, '#ffffff', sh); textR(it.isNew ? 'NUEVA' : m.p ? 'Pot ' + m.p : 'Apoyo', x + cw - 8, y + (h - 13) / 2, it.isNew ? GOLD : '#ffffff', sh); } }); }
  key(a) { this.list.key(a); }
  draw() { menuBg(`${wName(this.w)}: elige qué olvidar`, '#6c4c80', 'codice'); const W = Math.min(View.W - 10, 320), x = (View.W - W) / 2, rh = clamp(Math.floor((View.H - 82) / 5), 17, 30); this.list.rh = rh; this.list.draw(x, 20, W, rh * 5); const y = 23 + rh * 5; win(x, y, W, 57); moveInfo(MOVES[this.list.items[this.list.cur].id], x + 10, y + 6, W - 20); }
}

/* ---------- Evolución ---------- */
class EvolveScene {
  constructor(w, br) { this.w = w; this.br = br; this.old = { f: w.f, t: w.t.slice(), st: w.st, relic: w.relic }; this.t = 0; this.ph = 0; this.msg = ''; this.rays = 0; }
  enter() { this.play(); }
  async play() {
    const w = this.w, n0 = wName(w); Parts.l = []; AudioSys.stop(); this.msg = `¿Eh? ¡${n0} está vibrando!`; await fadeIn(300); await wait(900); music('evolucion'); this.ph = 1; await tween(3600, t => { this.k = t; if (Math.random() < .5) Parts.add({ x: View.W / 2 + (Math.random() - .5) * 120, y: View.H * .7, vy: -50 - Math.random() * 60, d: 900, r: TYPES[pickR(w.t)].r, s: 2, k: 'star' }); });
    const learn = evolve(w, this.br); this.now = { f: w.f, t: w.t, st: w.st, relic: w.relic }; this.ph = 2; this.fl = 1; AudioSys.stop(); sfx('evo'); for (const t of w.t) Parts.burst(t, View.W / 2, View.H * .4, 40, 2.4); tween(700, t => this.fl = 1 - t); await wait(1000); seeDex(w, 2); G.count.evo++; music('victoria');
    const s = [`¡Felicidades! ¡${n0} evolucionó a ${w.nick ? FAM[w.f].st[w.st] : wName(w)}!`]; if (this.br) s.push(`Ahora es de tipo ${TYPES[w.t[0]].n} y ${TYPES[w.t[1]].n}.`); await say(s); for (const id of learn) await learnMove(w, id, say); if (canEvolve(w)) { this.old = this.now; this.br = null; this.ph = 0; return this.play(); } await fadeOut(250); this.done(); fadeIn(250); worldMusic();
  }
  update(dt) { this.t += dt; Parts.update(dt); }
  key() { }
  draw(cx) {
    const W = View.W, H = View.H, X = W / 2, Y = H * .4, T = TYPES[this.w.t[0]].r, T2 = TYPES[this.w.t[1] || this.w.t[0]].r; for (let y = 0; y < H; y += 4) box(0, y, W, 4, mix('#0c1024', this.ph ? T2[4] : '#1c2444', clamp(1 - Math.abs(y - Y) / H * 1.5, 0, 1) * .8));
    if (this.ph) grueso(cx, cx => { for (let i = 0; i < 12; i++) { const a = i * .5236 + this.t / 1600; cx.fillStyle = i & 1 ? T[3] : T2[4]; cx.globalAlpha = .5; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(a) * W, Y + Math.sin(a) * W); cx.lineTo(X + Math.cos(a + .2) * W, Y + Math.sin(a + .2) * W); cx.fill(); } }); const sz = View.H > 230 ? 112 : 88; let im = weaponSprite(this.old, sz), sc = 1;
    if (this.ph === 1) { const sp = OPTS.calm ? 60 : 60 + this.k * this.k * 900, alt = Math.sin(this.t * sp / 40000) > .1; const nx = { ...this.old, st: this.old.st < 2 ? this.old.st + 1 : 2 }; im = silhouette(weaponSprite(alt && this.k > .2 ? nx : this.old, sz), this.k > .06 ? '#ffffff' : T[1]); } if (this.ph === 2) im = weaponSprite(this.now, sz, this.t % 3000 < 130);
    cx.drawImage(im, Math.round(X - sz / 2), Math.round(Y - sz / 2 + Math.sin(this.t / 400) * 2)); Parts.draw(cx); if (this.fl > 0) { cx.globalAlpha = this.fl * (OPTS.calm ? .3 : 1); box(0, 0, W, H, '#ffffff'); cx.globalAlpha = 1; } if (this.ph === 0) { win(8, H - 40, W - 16, 34, 'noche'); textC(this.msg, W / 2, H - 30, '#ffffff', SH_L); }
  }
}

/* ---------- Tienda ---------- */
class QtyScene {
  constructor(id, price, max, verb) { Object.assign(this, { id, price, max, verb, n: 1, overlay: true }); }
  key(a) { const o = this.n; if (a === 'up') this.n++; if (a === 'down') this.n--; if (a === 'right') this.n = this.n + 10 > this.max && this.n < this.max ? this.max : this.n + 10; if (a === 'left') this.n = this.n > 1 && this.n <= 10 ? 1 : this.n - 10; if (this.n < 1) this.n = this.max; if (this.n > this.max) this.n = 1; if (o !== this.n) sfx('move'); if (a === 'a') { sfx('ok'); this.done(this.n); } if (a === 'b') { sfx('back'); this.done(0); } }
  draw() { const w = 176, h = 84, x = (View.W - w) / 2, y = (View.H - h) / 2; win(x, y, w, h, 'solida'); textC(fit(ITEMS[this.id].n, w - 20), x + w / 2, y + 7); const b = (X, l, k) => { button(X, y + 23, 26, 20, l, false); zone(X, y + 21, 26, 24, () => this.key(k)); }; b(x + 10, '-10', 'left'); b(x + 39, '-', 'down'); b(x + w - 65, '+', 'up'); b(x + w - 36, '+10', 'right'); textC(this.n, x + w / 2, y + 28); textC(`${this.n * this.price} de oro`, x + w / 2, y + 46, '#a06818', SH_D); button(x + 12, y + 60, 72, 17, this.verb, true, { c: '#3c8c54' }); zone(x + 12, y + 58, 72, 20, () => this.key('a')); button(x + w - 84, y + 60, 72, 17, 'Cancelar', false, { c: '#8890a0' }); zone(x + w - 84, y + 58, 72, 20, () => this.key('b')); }
}
class ShopScene {
  constructor(stock) { this.stock = stock; this.sell = false; this.mk(); }
  mk() { const cur = this.list?.cur || 0, ids = this.sell ? Object.keys(ITEMS).filter(id => G.bag[id] > 0) : this.stock; this.list = new List({ items: ids.map(id => ({ id, n: ITEMS[id].n })), cur, render: (it, x, y, w, h, sel) => itemRow(it.id, x, y, w, h, sel, String(this.price(it.id))), onPick: it => this.pick(it.id), onBack: () => this.done() }); }
  price(id) { return this.sell ? Math.floor(ITEMS[id].price / 2) : ITEMS[id].price; }
  key(a) { if (a === 'left' || a === 'right') { this.set(!this.sell); return; } this.list.key(a); }
  set(v) { if (v === this.sell) return; this.sell = v; sfx('move'); this.list = null; this.mk(); }
  async pick(id) { const p = this.price(id), max = this.sell ? G.bag[id] : Math.min(99, Math.floor(G.gold / p)); if (max < 1) { sfx('deny'); return say('No tienes oro suficiente.'); } const n = await run(new QtyScene(id, p, max, this.sell ? 'Vender' : 'Comprar')); if (!n) return; if (this.sell) { G.gold += p * n; G.bag[id] -= n; if (G.bag[id] <= 0) delete G.bag[id]; } else { G.gold -= p * n; addItem(id, n); } sfx('coin'); this.mk(); }
  draw() {
    menuBg('Mercado de acero', '#406c8c', 'mercado'); textR(`${G.gold} de oro`, View.W - 60, 2, GOLD, '#181c28'); backBtn(this); const W = Math.min(View.W - 10, 340), x = (View.W - W) / 2; pestanas(x, 20, 172, ['Comprar', 'Vender'], +this.sell, i => this.set(!!i));
    const dh = 38, h = View.H - 41 - dh - 4; win(x, 38, W, h); this.list.draw(x + 6, 45, W - 12, h - 13); win(x, View.H - dh - 2, W, dh); const it = this.list.items[this.list.cur]; if (it) { wrap(ITEMS[it.id].d, W - 20).slice(0, 2).forEach((l, i) => text(l, x + 10, View.H - dh + 3 + i * 12)); textR(`Tienes ${G.bag[it.id] || 0}`, x + W - 4, 22, '#ffffff', SH_L); } else { cx0(.35, () => icono('mercado', View.W / 2 - 12, 56)); textC('No tienes nada que vender.', View.W / 2, 84, '#a89c8c', SH_D); };
  }
}
const shopStock = () => { const e = emblems(), l = ['sello_b', 'kit', 'pano', 'aceite', 'humo', 'hierro']; if (e >= 1 || G.flags.anvil_bosque) l.splice(1, 0, 'sello_t'), l.push('kit2', 'chispa', 'acero', 'nucleo_fuego', 'nucleo_agua', 'nucleo_natura', 'nucleo_rayo', 'nucleo_viento', 'nucleo_tierra'); if (e >= 1) l.push('piedra_solar', 'piedra_abisal', 'piedra_tormenta'); if (e >= 2) l.push('sello_m', 'kit3', 'mithril', 'nucleo_hielo', 'nucleo_luz', 'nucleo_sombra', 'piedra_astral', 'piedra_umbria', 'drusa'); if (G.flags.fusion) l.push('zaahita'); const o = Object.keys(ITEMS); return l.sort((a, b) => o.indexOf(a) - o.indexOf(b)); };

/* fuego de la forja: seis cuadros de lenguas que suben */
const llamas = f => Tiles.fino('llamas' + f, 68, 27, P => P.area(0, 0, P.w, P.h, (x, y) => { const a = f / 6 * 6.2832, v = (P.h - y) / P.h, n = Math.sin(x / 7 + Math.sin(a) * .9) * .5 + Math.sin(x / 3.3 - Math.cos(a) * 1.2 + 2) * .3 + vn(x / 4 + Math.cos(a) * 1.5, y / 9 + 20 + Math.sin(a) * 1.5) * .7, o = .30 + n * .34 - Math.abs(x / P.w - .5) * .30, q = (o - v) * 3 + (((x & 1) + (y & 1) * 2) / 4 - .4) * .12; return q < 0 ? 0 : q < .22 ? '#7c1c14' : q < .48 ? '#c03c18' : q < .82 ? '#ec7424' : q < 1.2 ? '#ffb43c' : '#fff0a8'; }));
/* casilla: hueco de hierro para un arma; la elegida se enciende */
function celda(x, y, w, h, sel, c = '#332c36') { if (sel) brasa(x, y, w, h); nicho(x, y, w, h, sel ? '#8c5428' : c, sel ? '#2c1812' : '#131017'); }

/* ---------- Forja ---------- */
class ForgeScene {
  constructor() { this.s = 0; this.sel = { f: 'espada', metal: 0, el: 'forja' }; this.mk(); }
  mk() {
    const S = this.s, o = { onBack: () => { if (this.s) { this.s--; this.mk(); } else this.done(); } };
    if (S === 0) this.list = new List({ ...o, cols: View.portrait ? 4 : 4, cur: FAM_IDS.indexOf(this.sel.f), items: FAM_IDS.map(f => ({ f, n: FAM[f].n })), onMove: i => this.sel.f = FAM_IDS[i], render: (it, x, y, w, h, sel) => { celda(x + 1, y + 1, w - 2, h - 2, sel); View.cx.drawImage(weaponSprite({ f: it.f, t: [this.sel.el], st: 0 }, 24), Math.round(x + w / 2 - 12), Math.round(y + h / 2 - 12)); }, onPick: it => { this.sel.f = it.f; this.s = 1; this.mk(); } });
    if (S === 1) this.list = new List({ ...o, cur: this.sel.metal, items: METAL.map((m, i) => ({ ...m, i, n: ITEMS[m.id].n, off: (G.bag[m.id] || 0) < 3, why: `Te faltan ${3 - (G.bag[m.id] || 0)} de ${ITEMS[m.id].n}` })), onMove: i => this.sel.metal = i, render: (it, x, y, w, h, sel) => { if (sel) fila(x, y, w, h); View.cx.drawImage(itemIcon(it.id), x + 2, Math.round(y + (h - 16) / 2)); text(`${it.n} ×3`, x + 21, y + (h - 11) / 2, it.off ? '#a8a498' : INK); textR(w < 150 ? `${G.bag[it.id] || 0}/3` : `Nv ${it.lv} · tienes ${G.bag[it.id] || 0}`, x + w - 4, y + (h - 11) / 2, it.off ? '#a8a498' : '#d0a460'); }, onPick: (it, i) => { this.sel.metal = i; this.s = 2; this.mk(); } });
    if (S === 2) { const els = TYPE_IDS.filter(t => t === 'forja' || G.bag['nucleo_' + t] > 0); this.sel.el = els.includes(this.sel.el) ? this.sel.el : 'forja'; this.list = new List({ ...o, cur: els.indexOf(this.sel.el), items: els.map(t => ({ t, n: t })), onMove: i => this.sel.el = els[i], render: (it, x, y, w, h, sel) => { if (sel) fila(x, y, w, h); typeTag(it.t, x + 4, y + (h - 11) / 2, 40); text(it.t === 'forja' ? w < 120 ? 'Sin' : 'Sin núcleo' : w < 120 ? '' : 'Núcleo', x + 50, y + (h - 11) / 2); textR(it.t === 'forja' ? '' : '×' + G.bag['nucleo_' + it.t], x + w - 5, y + (h - 11) / 2); }, onPick: it => { this.sel.el = it.t; this.confirm(); } }); }
  }
  async confirm() {
    const { f, metal, el } = this.sel, M = METAL[metal]; if (await choose(`¿Forjar ${FAM[f].st[stageFor(M.lv)]} de tipo ${TYPES[el].n} con 3 de ${ITEMS[M.id].n}?`, ['Forjar', 'Cancelar']) !== 0) return;
    G.bag[M.id] -= 3; if (G.bag[M.id] <= 0) delete G.bag[M.id]; if (el !== 'forja') useUp('nucleo_' + el); sfx('anvil'); this.hammer = 1; await tween(1100, t => this.hammer = 1 - t); const w = mkWeapon(f, el, M.lv, { iv: M.iv }); seeDex(w, 2); G.count.forged++; sfx('catch'); const to = giveWeapon(w); await say([`¡El metal despierta! Nació ${wName(w)}, nivel ${w.lv}.`, to === 'box' ? 'Tu cinturón está lleno. Fue enviada al Cofre.' : 'Se une a tu arsenal activo.']); await ofreceNombre(w); this.s = 0; this.mk();
  }
  key(a) { this.list.key(a); }
  draw(cx) {
    menuBg(['Forja: elige el chasis', 'Forja: elige el metal', 'Forja: elige el núcleo'][this.s], '#a04c34', 'juego'); backBtn(this); const W = View.W, H = View.H, por = View.portrait, { f, metal, el } = this.sel, w = { f, t: [el], st: this.s ? stageFor(METAL[metal].lv) : 0 }, pw = por ? W - 12 : W < 300 ? 98 : 122, ph = por ? 96 : H - 24; win(6, 20, pw, ph, 'forja'); const sx = por ? 12 : 6 + (pw - 72) / 2, sy = 26; nicho(sx, sy, 72, 72, '#5c2c20', '#180c10'); cx.drawImage(llamas(Math.floor(Clock.t / 110) % 6), sx + 2, sy + 44);
    const im = weaponSprite(w, 64); cx.drawImage(this.hammer > 0 && Math.floor(this.hammer * 14) & 1 ? silhouette(im, '#ffffff') : im, sx + 4 + (this.hammer > 0 ? Math.sin(Clock.t / 20) * 2 : 0), sy + 2); const tx = por ? 92 : 14, ty = por ? 25 : 101, tw = por ? W - 108 : pw - 18; text(FAM[f].n, tx, ty, '#ffffff', '#281820'); typeTag(el, tx, ty + 14); wrap(FAM[f].rol, tw).slice(0, !por && W < 300 ? 5 : 3).forEach((l, i) => text(l, tx, ty + 27 + i * 11, '#f0c8a0', '#281820'));
    const x = por ? 6 : pw + 10, y = por ? 120 : 20, ww = por ? W - 12 : W - pw - 16, hh = H - y - 4; win(x, y, ww, hh); if (this.s === 1 && ww < 170) text(`Nacerá en Nv ${METAL[metal].lv}`, x + 10, y + hh - 20, '#d0a460', SH_D); if (this.s === 0) { this.list.rh = Math.floor((hh - 12) / 3); this.list.draw(x + 6, y + 6, ww - 12, hh - 12); } else { this.list.rh = null; this.list.draw(x + 6, y + 6, ww - 12, hh - (this.s === 2 ? 54 : 12)); if (this.s === 2) { const l = wrap(TYPE_INFO[this.sel.el], ww - 18).slice(0, 4); l.forEach((l1, i) => text(l1, x + 9, y + hh - 9 - (l.length - i) * 12, '#b0a490', SH_D)); } }
  }
}

/* ---------- Cofre de Armas ---------- */
function giveWeapon(w) { if (G.arsenal.length < 5) { G.arsenal.push(w); return 'belt'; } repair(w); G.box.push(w); return 'box'; }
class BoxScene {
  constructor() { this.foc = 0; this.cell = View.touch ? 34 : 30; this.mk(); }
  mk() { const r = (blur) => (w, x, y, cw, h, sel) => { celda(x + 1, y + 1, cw - 2, h - 2, sel); if (w) { View.cx.drawImage(weaponSprite(w, 24), Math.round(x + cw / 2 - 12), Math.round(y + h / 2 - 12)); box(x + 3, y + h - 5, cw - 6, 2, TYPES[w.t[0]].c); if (w.t[1]) box(x + cw / 2, y + h - 5, cw / 2 - 3, 2, TYPES[w.t[1]].c); } }; const a = this.A?.cur || 0, b = this.B?.cur || 0; this.A = new List({ items: Array.from({ length: 5 }, (_, i) => G.arsenal[i] || null), cols: 5, cur: a, render: r(), onPick: (w, i) => { this.foc = 0; if (w) this.pick(w, i, 0); }, onMove: () => this.foc = 0, onBack: () => this.done() }); this.cols = Math.max(5, Math.floor((Math.min(View.W - 10, 340) - 12) / this.cell)); this.B = new List({ items: G.box, cols: this.cols, cur: b, render: r(), onPick: (w, i) => { this.foc = 1; this.pick(w, i, 1); }, onMove: () => this.foc = 1, onBack: () => this.done() }); }
  key(a) { if (this.foc === 0) { if (a === 'down' && G.box.length) { this.foc = 1; sfx('move'); return; } if (a === 'up') return; this.A.key(a); } else { if (a === 'up' && this.B.cur < this.cols) { this.foc = 0; sfx('move'); return; } this.B.key(a); } }
  async pick(w, i, box_) {
    if (!box_) { const c = await choose(`¿Qué hacer con ${wName(w)}?`, ['Guardar en el Cofre', 'Ver ficha', 'Poner nombre', 'Cancelar']); if (c === 2) await bautizar(w, 'Nuevo nombre'); if (c === 0) { if (G.arsenal.length <= 1) return say('Necesitas al menos un arma en el cinturón.'); G.arsenal.splice(i, 1); repair(w); G.box.push(w); sfx('door'); this.mk(); } if (c === 1) await run(new SheetScene(G.arsenal, i)); return; }
    const c = await choose(`¿Qué hacer con ${wName(w)}?`, ['Llevar conmigo', 'Ver ficha', 'Fundir por metal', 'Poner nombre', 'Cancelar']); if (c === 3) await bautizar(w, 'Nuevo nombre');
    if (c === 0) { if (G.arsenal.length < 5) { G.box.splice(i, 1); G.arsenal.push(w); } else { const j = await run(new ArsenalScene({ mode: 'pick', title: '¿Cuál guardas a cambio?' })); if (j < 0) return; const o = G.arsenal[j]; repair(o); G.arsenal[j] = w; G.box[i] = o; } sfx('ok'); this.mk(); }
    if (c === 1) await run(new SheetScene(G.box, i)); if (c === 2) { const m = METAL[w.st].id; if (await choose(`Fundir ${wName(w)} es definitivo. Recibirás 2 de ${ITEMS[m].n}. ¿Continuar?`, ['No', 'Sí, fundir']) === 1) { G.box.splice(i, 1); addItem(m, 2); sfx('anvil'); this.mk(); await say(`El arma volvió al metal. Obtuviste 2 de ${ITEMS[m].n}.`); } }
  }
  draw() {
    if (this.pw !== View.W) { this.pw = View.W; this.mk(); } menuBg(`Cofre de Armas (${G.box.length})`, '#3c5c94', 'partida'); backBtn(this); const W = Math.min(View.W - 10, 340), x = (View.W - W) / 2; this.A.blur = this.foc !== 0; this.B.blur = this.foc !== 1; win(x, 20, W, 48); text('Cinturón', x + 9, 23, '#b0a490', SH_D); this.A.rh = 30; this.A.draw(x + 8, 34, Math.min(W - 16, 200), 30); const w = this.foc ? G.box[this.B.cur] : G.arsenal[this.A.cur], ih = 34, h = View.H - 72 - ih - 4; win(x, 70, W, h); this.B.rh = this.cell; if (G.box.length) this.B.draw(x + 6, 76, this.cols * Math.floor((W - 12) / this.cols), h - 12); else { cx0(.35, () => icono('partida', View.W / 2 - 12, 82)); textC('El Cofre está vacío.', View.W / 2, 110, '#a89c8c', SH_D); };
    const y = View.H - ih - 2; win(x, y, W, ih); if (w) { text(fit(wName(w), W - 60), x + 9, y + 5); textR('Nv ' + w.lv, x + W - 9, y + 5); w.t.forEach((t, i) => typeTag(t, x + 9 + i * 38, y + 18)); textR(`${w.t[2] ? '' : FAM[w.f].cls + ' · '}PS ${maxHp(w)}`, x + W - 9, y + 17, '#b0a490', SH_D); }
  }
}
