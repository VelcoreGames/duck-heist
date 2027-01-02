/* ============================================================
   MÓDULO 41 · RETO DEL DÍA: un rival y una regla distintos cada
   fecha, iguales para todos y a la altura de tu arsenal. Es un
   sueño del yunque: no cuesta oro, ni vida, ni objetos.
   ============================================================ */
const REGLAS = [
  { id: 'mano', n: 'A una mano', d: 'Los dos pelean con una sola arma en las manos.', m: { n: 1, yo: 1, k: .62 } },
  { id: 'herida', n: 'Herida de ayer', d: 'Empiezas con 60% de la vida. El rival también viene cansado.', m: { vida: .6, k: .52 } },
  { id: 'vacias', n: 'Mochila vacía', d: 'No se puede usar ningún objeto.', m: { bag: 0, k: .58 } },
  { id: 'frenesi', n: 'Frenesí', d: 'El rival pega 35% más fuerte y aguanta menos.', m: { f: 1.35, k: .54 } },
  { id: 'coloso', n: 'Coloso', d: 'El rival aguanta el doble y pega menos.', m: { f: .72, k: 1.3, gran: 1 } },
  { id: 'pacto', n: 'Un solo elemento', d: 'Todas sus armas son del mismo elemento.', m: { uno: 1, k: .74 } },
  { id: 'cinco', n: 'Cinco armas', d: 'Trae cinco armas y las cambia en cuanto se rompen.', m: { armas: 5, k: .62 } },
  { id: 'terco', n: 'Terco', d: 'Se cura dos veces antes de caer.', m: { heals: 2, k: .6 } }
];
const RETO_N = [['Mudo', 'Ciega', 'Errante', 'Tuerto', 'Hereje', 'Penitente', 'Insomne', 'Sepulturera', 'Desertor', 'Viuda', 'Profeta', 'Carcelero'], ['de la Ceniza', 'de los Clavos', 'sin Sombra', 'del Pozo', 'de las Llaves', 'de Hueso', 'sin Descanso', 'sin Rostro', 'de la Campana', 'de Invierno', 'del Camino', 'de la Sal']];
const ELLA_N = ['Ciega', 'Sepulturera', 'Viuda'], SIN_GENERO = ['Errante', 'Hereje', 'Penitente', 'Insomne', 'Profeta'];
/* un rival inventado: la misma semilla da siempre el mismo */
function rivalAzar(sem, regla) {
  const M = regla.m, R = mulberry([...sem].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261)), p = a => a[Math.floor(R() * a.length)]; R(); R();
  const F = FAM_IDS.slice(), T = TYPE_IDS.slice(1), cut = a => a.splice(Math.floor(R() * a.length), 1)[0], uno = cut(T), a = p(RETO_N[0]), ella = ELLA_N.includes(a) || SIN_GENERO.includes(a) && R() < .5, cue = M.gran ? 4 : p([4, 5, 5, 6, 6]);
  const look = { ...L(R() < .4 ? PIELES : Math.floor(R() * 5), Math.floor(R() * 7), Math.floor(R() * 5), p([0, 1, 2, 4, 5, 7])), cab: p([7, 8, 9, 10, 11, 12]), cue, jor: cue === 5 ? p([0, 5, 11]) : 0, alto: M.gran ? 1.06 : p([.92, .96, 1]) };
  const art = ella ? 'La' : 'El'; return { regla, corto: `${art} ${a}`, n: `${ella ? 'La' : 'El'} ${a} ${p(RETO_N[1])}`, look, bg: p(['pradera', 'bosque', 'volcan', 'canon', 'ruinas', 'cumbre', 'umbria', 'puerto', 'ciudad', 'glaciar', 'cripta', 'horno']), musica: p(['corrompido', 'maestro', 'm_viento', 'm_natura', 'm_fuego', 'm_tierra', 'm_hielo', 'm_rayo', 'm_luz', 'm_forja']), party: Array.from({ length: M.armas || 4 }, () => [cut(F), M.uno ? uno : cut(T)]), turnos: M.gran ? 13 : 8, queda: M.vida ? .3 : .5, premio: p([['kit3', 1], ['sello_t', 2], ['acero', 3], ['mithril', 1], ['aceite', 2], ['chispa', 1], ['nucleo_' + uno, 2]]) };
}
function retoDelDia(key = dayKey()) { const dias = Math.round(new Date(key + 'T12:00:00').getTime() / 864e5); return { key, ...rivalAzar('reto' + key, REGLAS[(dias * 3 + Math.floor(dias / 8)) % REGLAS.length]) }; }
const ayer = (k, n = 1) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - n); return dayKey(d); };
const retoNivel = () => { const l = G.arsenal.map(w => w.lv).sort((a, b) => b - a).slice(0, 3); return clamp(Math.round(l.reduce((a, b) => a + b, 0) / l.length), 3, maxLv()); };
const RACHA = { 3: ['chispa', 1], 7: ['drusa', 2], 14: ['zaahita', 1], 30: ['zaahita', 3] };
const rachaViva = () => { const D = G.reto, h = dayKey(); return D.dia === h || D.dia === ayer(h) ? D.racha : 0; };
const retoOro = lv => Math.round(lv * 45);
async function peleaReto(d) {
  const M = d.regla.m, lv = retoNivel(), antes = { vida: G.vida, manos: G.manos, bag: G.bag, pp: G.arsenal.map(w => [w, w.mv.map(m => [m, m.pp])]) }, guarda = { ...G.bag }, n = M.n || 2;
  const tr = { n: d.corto, look: d.look, n_: n, k: M.k, f: M.f, ai: 2, heals: M.heals || 0, boss: 1, gran: M.gran ? 1.06 : undefined, musica: d.musica, gold: G.reto.hoy?.[d.key] ? Math.round(lv * 4) : retoOro(lv), b: pick(['El yunque deja de sonar. Despiertas de pie.', 'Se deshace en chispas, como todo lo que se sueña.']) };
  const foe = d.party.map(([f, t]) => mkWeapon(f, t, lv, { iv: 12 })); G.arsenal.forEach(repair); G.vida = M.vida || 1; if (M.yo) G.manos = 1; G.bag = M.bag === 0 ? {} : { ...guarda }; let res = 'lose', giros = 99, queda = 0;
  await fadeOut(260); try { Parts.l = []; const sc = new BattleScene({ n, tr, foe, bg: d.bg }); run(sc); res = await sc.main(); giros = sc.b.turnN; queda = sc.b.g[0].hp / sc.b.g[0].mx; } finally { const gano = G.bag; G.bag = guarda; for (const k in gano) if (M.bag === 0) addItem(k, gano[k]); G.vida = antes.vida; G.manos = antes.manos; for (const [w, l] of antes.pp) for (const [m, pp] of l) if (w.mv.includes(m)) m.pp = pp; Fade.a = 1; Parts.l = []; }
  return { res, estrellas: res === 'win' ? 1 + (giros <= d.turnos) + (queda >= d.queda) : 0, giros, queda };
}
/* apunta la victoria; regresa lo que se ganó, para contarlo */
function anotaReto(d, e) {
  const D = G.reto, h = D.hoy ??= {}, ya = h[d.key] || 0, l = []; if (!e) return l; h[d.key] = Math.max(ya, e); const ks = Object.keys(h).sort(); while (ks.length > 14) delete h[ks.shift()]; D.estrellas += Math.max(0, e - ya);
  if (!ya) { D.racha = D.dia === ayer(d.key) ? D.racha + 1 : 1; D.dia = d.key; D.mejor = Math.max(D.mejor, D.racha); D.ganados++; l.push(d.premio); const r = RACHA[D.racha] || (D.racha > 30 && D.racha % 7 === 0 ? ['drusa', 2] : null); if (r) l.push(r); }
  if (e === 3 && ya < 3) l.push(['sello_t', 1]); for (const [k, n] of l) addItem(k, n); return l;
}
const estrella = (x, y, on, s = 1) => { const F = ['....1....', '....1....', '...121...', '111222111', '.1222221.', '..12221..', '..12121..', '.121.121.', '.11...11.']; F.forEach((f, j) => [...f].forEach((c, i) => { if (c !== '.') box(x + i * s, y + j * s, s, s, on ? c === '1' ? '#b8741c' : '#ffd860' : c === '1' ? '#4c4048' : '#2c242c'); })); };
/* el rival, de pie en su lugar, para los menús que lo presentan */
function rivalEnCuadro(cx, lw, lh, d, L, A, t) {
    win(5, 21, lw, lh, 'noche'); cx.save(); cx.beginPath(); cx.rect(8, 24, lw - 6, lh - 6); cx.clip(); const f = Fondos.im[d.bg]?.i, ok = Fondos.im[d.bg]?.ok === 1; if (ok) { const z = Math.max((lw - 6) / f.width, (lh - 6) / (f.height * .82)), w = f.width * z, h = f.height * z; cx.imageSmoothingEnabled = false; cx.drawImage(f, 8 + (lw - 6 - w) / 2, 24 + (lh - 6) - h * .98, w, h); } cx.globalAlpha = .42; box(8, 24, lw - 6, lh - 6, '#0c0814'); cx.globalAlpha = 1;
    const u = Math.min((lh - 44) / 116, lw / 118) * (d.look.alto || 1); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .5; cx.drawImage(resplandor(TYPES[d.party[0][1]].r[2], 60), 5 + lw / 2 - 80, 21 + lh / 2 - 80, 160, 160); cx.restore(); shadow(cx, 5 + lw / 2, 21 + lh - 27, 34 * u, 6 * u, .5); L.dibuja(cx, 5 + lw / 2, 21 + lh - 27, u, A, A.map(w => w && { vis: 1, sc: 1, ox: 0, oy: 0, rot: 0, blink: t }));
    const N = wrap(d.n, lw - 12); box(8, 21 + lh - 8 - N.length * 12, lw - 6, 5 + N.length * 12, '#0c0812'); N.forEach((l, i) => textC(l, 5 + lw / 2, 21 + lh - 6 - (N.length - i) * 12, '#ffe8b8', '#180c18')); cx.restore();
}
class RetoScene {
  constructor() { this.d = retoDelDia(); const a = this.d.party; this.lv = retoNivel(); this.W = tandas([0, 1].map(i => ({ ...mkWeapon(a[i][0], a[i][1], 60, { iv: 1 }), st: 2 })), this.d.regla.m.n || 2)[0]; this.L = new Luchador(this.d.look, 1); this.t = 0; Fondos.pide(this.d.bg); this.list = new List({ items: [{ n: G.reto.hoy?.[this.d.key] ? 'Pelear otra vez' : 'Aceptar el reto' }], onPick: () => this.done(1), onBack: () => this.done(0), render: (it, x, y, w, h, sel) => button(x, y + 1, w, h - 3, it.n, sel, { c: '#a03c2c' }) }); }
  key(a) { if (a === 'menu') { sfx('back'); return this.done(0); } this.list.key(a); } update(dt) { this.t += dt; this.L.update(dt, this.W); }
  draw(cx) {
    const W = View.W, H = View.H, por = View.portrait, d = this.d, D = G.reto, e = D.hoy?.[d.key] || 0; menuBg('Reto del día', '#8c3c34', 'misiones'); backBtn({ key: () => { sfx('back'); this.done(0); } });
    const lw = por ? W - 10 : Math.round(W * .4), lh = por ? Math.round(H * .36) : H - 26, gx = por ? 5 : lw + 9, gy = por ? 24 + lh : 21, gw = W - gx - 5, gh = por ? H - gy - 5 : H - 26;
    rivalEnCuadro(cx, lw, lh, d, this.L, this.W, this.t);
    win(gx, gy, gw, gh, 'forja'); const x = gx + 9, w = gw - 18, bot = gy + gh - 29; let y = gy + 6; text(d.regla.n, x, y, GOLD, SH_D); textR(`Nivel ${this.lv}`, x + w, y, '#d8ccb8', SH_D); y += 13; for (const l of wrap(d.regla.d, w).slice(0, 2)) { text(l, x, y, INK, SH_D); y += 12; } y += 3;
    for (const [i, s] of ['Vencer', `En ${d.turnos} turnos o menos`, `Con ${d.queda * 100}% de vida o más`].entries()) { estrella(x, y + 1, e > i); text(fit(s, w - 14), x + 14, y, '#d8ccb8', SH_D); y += 12; } y += 3;
    const pr = `${ITEMS[d.premio[0]].n} ×${d.premio[1]}, ${retoOro(this.lv)} oro`, pl = `Premio: ${pr}`; text(e ? 'Premio de hoy: ya es tuyo' : fit(textW(pl) > w ? pr : pl, w), x, y, e ? '#90b878' : '#e8c070', SH_D); y += 14;
    const r = rachaViva(), sig = [3, 7, 14, 30].find(n => n > r); if (bot - y > 34) { for (let i = 6; i >= 0; i--) { const k = ayer(d.key, i), v = D.hoy?.[k] || 0, c = Math.floor(w / 7), X = x + (6 - i) * c, hoy = !i; nicho(X, y, c - 3, 19, v ? '#6c4c20' : '#3a2c34', hoy ? '#40281c' : '#120e14'); if (hoy) { box(X, y, c - 3, 1, '#ffb040'); box(X, y + 18, c - 3, 1, '#ffb040'); } textC(v || '·', X + (c - 3) / 2 - (v ? 5 : 0), y + 4, v ? '#ffe090' : '#7c6c74', '#07060a'); if (v) estrella(Math.round(X + (c - 3) / 2), y + 5, 1); } y += 22; }
    if (bot - y > 9) text(fit(`Racha: ${r}${sig ? `. A los ${sig}: ${($E ? ITEMS[RACHA[sig][0]].n : ITEMS[RACHA[sig][0]].n.split(' ')[0])} ×${RACHA[sig][1]}` : ''}`, w), x, y, '#b8a890', SH_D); this.list.rh = 24; this.list.draw(x, bot, w, 24);
  }
}
const puedeReto = s => !!(s?.flags?.brasa && s.arsenal?.length);
async function abreReto(W) {
  for (; ;) {
    if (!await run(new RetoScene())) return; const d = retoDelDia(), r = await peleaReto(d), l = anotaReto(d, r.estrellas); worldMusic(); await fadeIn(320);
    if (r.res !== 'win') { await say('Despiertas junto al yunque, sin un rasguño. Lo soñado no duele, pero enseña. Hoy lo puedes intentar las veces que quieras.'); continue; }
    sfx(l.length ? 'catch' : 'item'); await say([`${'Una Dos Tres'.split(' ')[r.estrellas - 1]} ${r.estrellas > 1 ? 'estrellas' : 'estrella'}. ${r.giros} turnos, ${Math.round(r.queda * 100)}% de vida.`, ...(l.length ? [`Al despertar tienes en la mano: ${l.map(([k, n]) => `${ITEMS[k].n} ×${n}`).join(', ')}.`] : []), `Días seguidos: ${G.reto.racha}. Mañana el yunque sueña con alguien más.`]); saveGame(true); Hazanas.revisa(); return;
  }
}
HAZANAS.push({ id: 'reto', n: 'Lo que sueña el yunque', d: 'estrellas del reto del día', v: () => G.reto.estrellas, m: [3, 30, 90], p: ['kit3', 'drusa', 'zaahita'] });
const avisoReto = s => puedeReto(s) && !s.reto?.hoy?.[dayKey()];
