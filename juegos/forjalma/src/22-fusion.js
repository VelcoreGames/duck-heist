/* ============================================================
   MÓDULO 22 · FUSIÓN: dos armas del mismo tipo y distinto elemento se vuelven una de dos almas
   ============================================================ */
const todasLasArmas = () => G.arsenal.concat(G.box), hayFusion = () => G.bag.zaahita > 0 || !!G.flags.fusion;
class ParejaScene {
  constructor(l, title) { this.title = title; this.list = new List({ items: l, onPick: w => this.done(w), onBack: () => this.done(null), render: (w, x, y, cw, h, sel) => weaponRow(w, x, y + 1, cw, h - 2, sel) }); }
  key(a) { this.list.key(a); }
  draw() { menuBg(this.title, '#6a4a9c'); backBtn(this); const w = Math.min(View.W - 10, 340), x = Math.round((View.W - w) / 2), h = View.H - 24, n = Math.max(1, Math.floor(h / 38)); this.list.rh = Math.min(38, Math.floor(h / Math.min(n, 5))); this.list.draw(x, 20, w, h); }
}
class FusionScene {
  constructor(a, b) { this.a = a; this.b = b; this.w = fusiona(a, b); this.t = this.ph = this.k = this.fl = this.onda = 0; this.sel = 0; this.msg = ''; }
  key(a) { if (this.ph) return; if (a === 'left' || a === 'right') { this.sel ^= 1; sfx('move'); } if (a === 'b' || a === 'a' && this.sel) { sfx('back'); this.done(null); } else if (a === 'a') this.pide(); }
  async pide() {
    if (this.ocupa) return; this.ocupa = 1; const { a, b } = this, rama = [a, b].filter(w => w.br), l = [`${wName(a)} y ${wName(b)} desaparecerán para siempre y nacerá una sola.`]; if (rama.length) l.push(`${rama.map(wName).join(' y ')} perderá el elemento que le dio su Piedra.`.replace(/ y (.*)perderá/, ' y $1perderán'));
    await say(l); const c = await choose('No se puede deshacer. ¿Fusionar?', ['Fusionar', 'Cancelar']); this.ocupa = 0; if (c === 0) this.play();
  }
  async play() {
    const { a, b, w } = this, [T, U] = w.t; useUp('zaahita'); const i = G.arsenal.indexOf(a), j = G.arsenal.indexOf(b), k = i >= 0 ? i : j; G.box = G.box.filter(x => x !== a && x !== b); if (k >= 0) { G.arsenal[k] = w; if (i >= 0 && j >= 0) G.arsenal.splice(j, 1); } else giveWeapon(w); seeDex(w, 2); G.count.evo++; saveGame(true);
    Parts.l = []; AudioSys.stop(); this.ph = 1; this.msg = 'La Zaahita se abre...'; sfx(T); await wait(500); sfx(U); music('evolucion');
    await tween(3400, t => { this.k = t; const [X, Y] = this.centro(); if (Math.random() < .3 + t * .5) for (const q of w.t) { const g = Math.random() * 6.28, r = 60 + Math.random() * 50; Parts.add({ x: X + Math.cos(g) * r, y: Y + Math.sin(g) * r, vx: -Math.cos(g) * r * 1.5, vy: -Math.sin(g) * r * 1.5, d: 620, r: TYPES[q].r, s: 2, k: 'star' }); } });
    /* tres martillazos y nace */
    this.ph = 2; this.msg = ''; for (let n = 0; n < 3; n++) { sfx('anvil'); buzz(40, .7); this.golpe = 1; const [X, Y] = this.centro(); Parts.burst(w.t[n & 1], X, Y, 24, 2.2 + n * .5); await tween(330, t => this.golpe = 1 - t); }
    this.ph = 3; AudioSys.stop(); sfx('evo'); buzz(120, 1); const [X, Y] = this.centro(); for (const q of w.t) Parts.burst(q, X, Y, 46, 3); tween(1100, t => this.onda = t); tween(700, t => this.fl = 1 - t); await wait(1200); music('victoria');
    if (w.fus > 1) G.count.doble++;
    await say([...(w.fus > 1 ? [`¡Cuatro almas en un solo acero! Nació ${wName(w)}.`, `${FAM[w.f].n} de ${w.t.map(t => TYPES[t].n).join(', ').replace(/, ([^,]*)$/, ' y $1')}, nivel ${w.lv}. Sus almas se cubren entre sí: ningún elemento le pega de más, y su combinado desata ${modoDe(w, null).duo.n}.`] : [`¡Dos almas en un solo acero! Nació ${wName(w)}.`, `${FAM[w.f].n} de ${TYPES[T].n} y ${TYPES[U].n}, nivel ${w.lv}. Se empuña sola: pega más fuerte y tu golpe combinado usa los dos elementos.`]), ...(G.arsenal.includes(w) ? [] : ['Te espera en el Cofre de Armas.'])]); await ofreceNombre(w); saveGame(true); await fadeOut(250); this.done(w); fadeIn(250); worldMusic();
  }
  update(dt) { this.t += dt; Parts.update(dt); }
  centro() { return this.ph ? [View.W / 2, View.H * .42] : [View.W / 2, 58]; }
  draw(cx) {
    const W = View.W, H = View.H, { a, b, w, t } = this, R = w.t.map(q => TYPES[q].r), [X, Y] = this.centro(), pon = (im, x, y, al = 1) => { cx.globalAlpha = al; cx.drawImage(im, Math.round(x - im.width / (im.hd ? 4 : 2)), Math.round(y - im.height / (im.hd ? 4 : 2)), im.width / (im.hd ? 2 : 1), im.height / (im.hd ? 2 : 1)); cx.globalAlpha = 1; };
    if (!this.ph) {
      menuBg(w.fus > 1 ? 'Doble fusión' : 'Fusión de almas', '#6a4a9c', 'juego'); backBtn(this); const an = Math.min(W - 10, 330), x = (W - an) / 2, por = W < 260, f = Math.sin(t / 420) * 2; win(x, 19, an, 78, 'noche'); const d = Math.min(118, an / 2 - 30);
      cx.save(); cx.beginPath(); cx.rect(x + 3, 22, an - 6, 72); cx.clip(); cx.globalCompositeOperation = 'lighter'; [-1, 1].forEach((s, i) => { cx.globalAlpha = .55; cx.drawImage(resplandor(R[i][2], 30), X + s * 14 - 45, Y - 45, 90, 90); }); cx.restore();
      pon(weaponSprite(a, 40), X - d, Y - 4 + f); pon(weaponSprite(b, 40), X + d, Y - 4 - f); pon(weaponSprite(w, 72), X, Y + f / 2); [a, b].forEach((q, i) => { const l = a.fus ? q.t : [q.t[0]], c = X + (i ? d : -d); l.forEach((t, j) => typeTag(t, c - 17, Y + 21 - (l.length - 1 - j) * 12 + (l.length > 1 ? 4 : 0), 34)); }); if (d > 80) { textC('+', X - d / 2 - 8, Y - 8, GOLD, SH_L); textC('+', X + d / 2 + 8, Y - 8, GOLD, SH_L); }
      const y = 100, hh = H - y - 25; win(x, y, an, hh); textC(fit(`${wName(w)} · Nv ${w.lv}`, an - 16), W / 2, y + 5, '#ffb838', SH_D); const n = por ? 2 : 3, cw = (an - 16) / n; STAT_K.forEach((k, i) => { const v = baseStat(w, k), m = v - Math.max(baseStat(a, k), baseStat(b, k)), px = x + 9 + (i % n) * cw, py = y + 19 + Math.floor(i / n) * 12; text(textW(STAT_N[k]) > cw - 28 - textW(String(v)) ? 'Resist.' : STAT_N[k], px, py); textR(v, px + cw - 26, py); textR((m < 0 ? '' : '+') + m, px + cw - 6, py, m < 0 ? '#e07858' : '#78c868', SH_D); });
      let q = y + 21 + Math.ceil(6 / n) * 12; for (const l of [...wrap('Se empuña sola, con las ventajas de pelear con una sola arma.', an - 18), ...wrap(`Combinado: ${modoDe(w, null).duo.n}`, an - 18)]) { if (q > y + hh - 13) break; text(l, x + 9, q, '#a89c8c', SH_D); q += 12; }
      const bw = (an - 4) / 2;['Fusionar', 'Ahora no'].forEach((s, i) => { button(x + i * (bw + 4), H - 21, bw, 17, s, this.sel === i, { c: i ? '#6c7488' : '#8c4cc0' }); zone(x + i * (bw + 4), H - 23, bw, 22, () => { this.sel = i; this.key('a'); }, () => this.sel = i); }); return;
    }
    /* la sala se parte en dos: un elemento por lado */
    for (let y = 0; y < H; y += 4) { const f = clamp(1 - Math.abs(y - Y) / H * 1.6, 0, 1) * (.35 + this.k * .4); box(0, y, W / 2, 4, mix('#08070e', R[0][4], f)); box(W / 2, y, W / 2 + 1, 4, mix('#08070e', R[1][4], f)); }
    grueso(cx, cx => { const n = 14; for (let i = 0; i < n; i++) { const g = i * 6.283 / n + t / (this.ph === 3 ? 2600 : 1500); cx.fillStyle = R[Math.cos(g) > 0 ? 1 : 0][this.ph === 3 ? 2 : 3]; cx.globalAlpha = (this.ph === 3 ? .34 : .3 * this.k) * (OPTS.calm ? .6 : 1); cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(g) * W, Y + Math.sin(g) * W); cx.lineTo(X + Math.cos(g + .17) * W, Y + Math.sin(g + .17) * W); cx.fill(); } cx.globalAlpha = 1; });
    const sz = H > 230 ? 112 : 88, gl = (c, s, al) => { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = al; cx.drawImage(resplandor(c, 30), X - s / 2, Y - s / 2, s, s); cx.restore(); };
    if (this.ph === 1) {
      const k = this.k, e = k * k * (3 - 2 * k), r = (Math.min(W * .32, 100)) * (1 - e), g = Math.PI + e * (OPTS.calm ? 3.14 : 15.7); gl(R[0][2], 90 + k * 90, .35 + k * .3); gl(R[1][2], 90 + k * 90, .35 + k * .3);[a, b].forEach((q, i) => { const im = weaponSprite(q, 72), h = g + i * Math.PI, px = X + Math.cos(h) * r, py = Y + Math.sin(h) * r * .5; for (let n = 3; n && !OPTS.calm; n--) { const h2 = h - n * .16 * e; pon(silhouette(im, R[i][1]), X + Math.cos(h2) * r, Y + Math.sin(h2) * r * .5, .13); } pon(im, px, py); if (k > .45) pon(silhouette(im, R[i][0]), px, py, clamp((k - .45) * 1.9, 0, 1)); });
    } else if (this.ph === 2) { const im = weaponSprite(w, sz), q = this.golpe; gl(R[0][1], 150 + q * 70, .6); gl(R[1][1], 150 + q * 70, .6); pon(silhouette(im, '#ffffff'), X + (OPTS.calm ? 0 : Math.sin(t / 14) * q * 4), Y); }
    else { gl(R[0][2], 170, .5); gl(R[1][2], 170, .5); if (this.onda < 1) grueso(cx, cx => { for (const s of [0, 1]) { cx.strokeStyle = R[s][1]; cx.globalAlpha = 1 - this.onda; cx.lineWidth = 5 * (1 - this.onda) + 1; cx.beginPath(); cx.arc(X, Y, 20 + this.onda * (150 + s * 40), s ? -1.57 : 1.57, s ? 1.57 : 4.71); cx.stroke(); } cx.globalAlpha = 1; }); pon(weaponSprite(w, sz, t % 3000 < 130), X, Y + Math.sin(t / 420) * 2); }
    Parts.draw(cx); if (this.fl > 0) { cx.globalAlpha = this.fl * (OPTS.calm ? .3 : 1); box(0, 0, W, H, '#ffffff'); cx.globalAlpha = 1; } if (this.msg) { win(8, H - 40, W - 16, 34, 'noche'); textC(this.msg, W / 2, H - 30, '#ffffff', SH_L); }
  }
}
async function fusionar() {
  if (!(G.bag.zaahita > 0)) return say(['Para fusionar hace falta Zaahita, el mineral de dos caras.', 'La venden los mercaderes, y a veces la suelta un arma salvaje de nivel 20 o más.']);
  const T = todasLasArmas(), A = T.filter(a => T.some(b => hacenPareja(a, b))); if (!A.length) return say(['Necesitas dos armas del mismo tipo, como dos Espadas, con distinto elemento.', 'Las dos deben estar en su forma final (nivel 22). Sirven las del cinturón y las del Cofre.', ...(G.plus ? ['También puedes unir dos ya fusionadas del mismo tipo. Las legendarias no entran al fuego.'] : [])]);
  for (; ;) { const a = await run(new ParejaScene(A, 'Elige la primera arma')); if (!a) return; const b = await run(new ParejaScene(T.filter(q => hacenPareja(a, q)), 'Elige con cuál se une')); if (!b) continue; if (await run(new FusionScene(a, b))) return; }
}
