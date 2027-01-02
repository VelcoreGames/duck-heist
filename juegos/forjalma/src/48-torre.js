/* ============================================================
   MÓDULO 48 · LA TORRE DE LOS CORROMPIDOS: al terminar la historia brota en la
   Pradera. Arriba no está la gente: está lo que Vhorr les metió y se
   quedó sin dónde vivir. 50 pisos en 10 tramos, con los jefes de
   vuelta, y después sigue sin fin.
   G.torre: piso = último descanso ganado (de 5 en 5), max = el piso
   más alto vencido, va = la subida a medias, aura = estela puesta
   ============================================================ */
const torreAbierta = () => !!(G?.flags?.fin || G?.plus);
const TRAMO = [
  { t: 'viento', bg: 'pradera', m: 'm_viento', j: 'vera', s: 'garra', n: 'Eco de Vera', sn: 'Eco de Garra', d: 'Lo que dejas en el piso es una cuerda de arco, tensa. Apunta hacia donde estaba la aldea. Nunca le dijo a Vera que disparara. Le decía: «Van a salir solos. Y va a ser tu culpa».' },
  { t: 'natura', bg: 'bosque', m: 'm_natura', j: 'silvana', s: 'segador', n: 'Eco de Silvana', sn: 'Eco del Segador', d: 'Las raíces sueltan el escalón, una por una. Adentro había una sola frase, repetida hasta gastarse: «Si los abrazas más fuerte, no se van».' },
  { t: 'agua', bg: 'anegado', m: 'm_agua', j: 'nerea', s: 'doscaras', n: 'Eco de Nerea', sn: 'Eco de Dos Caras', d: 'El agua baja por la escalera y se lleva la voz. Alcanzas a oír el final: «...y si no contestan, es que ya se hundieron. Deja de llamarlos».' },
  { t: 'fuego', bg: 'horno', m: 'm_fuego', j: 'ignar', s: 'hollin', n: 'Eco de Ignar', sn: 'Eco de Hollín', d: 'La risa tarda en apagarse. Debajo de la risa no había nada gracioso. Había un hombre preguntando si alguien se iba a quedar cuando dejara de hacer ruido.' },
  { t: 'tierra', bg: 'mina', m: 'm_tierra', j: 'tarek', s: 'pala', n: 'Eco de Tarek', sn: 'Eco de Tres Palas', d: 'En la pared quedan catorce rayas. La voz las contaba al revés, para que siempre faltara uno.' },
  { t: 'hielo', bg: 'glaciar', m: 'm_hielo', j: 'eira', s: 'invierno', n: 'Eco de Eira', sn: 'Eco de Madre Invierno', d: 'El hielo se quiebra con un ruido chiquito, como un suspiro. «No sentir también es descansar», decía. Casi sonaba amable. Eso era lo peor.' },
  { t: 'rayo', bg: 'torre', m: 'm_rayo', j: 'zenon', s: 'urraca', n: 'Eco de Zenón', sn: 'Eco de Urraca', d: 'El reloj del piso se detiene a la misma hora que todos los demás. La voz llevaba veinte años diciéndole que todavía estaba a tiempo.' },
  { t: 'luz', bg: 'capilla', m: 'm_luz', j: 'aurelio', s: 'mediodia', n: 'Eco de Aurelio', sn: 'Eco de Doña Hora', d: 'La corona rueda y no suena. Estaba hueca. Le decía: «Alguien tiene que mandar, y mira quiénes son los otros».' },
  { t: 'sombra', bg: 'cripta', m: 'm_sombra', j: 'tomas', s: 'sinnombre', n: 'Eco de Tomás', sn: 'Eco del Sin Nombre', d: 'Un farol se apaga. La voz no le mentía a Tomás. Nada más le leía en voz alta una carta que él ya había escrito: «A mí nadie me escogió».' },
  { t: 'forja', bg: 'primera', m: 'm_forja', j: 'brasa', s: 'capataz', n: 'Eco de Brasa', sn: 'Eco del Capataz', d: ['El martillo cae y el fuego se queda quieto. Aquí la voz era la más bajita de todas: «Lo mandaste a morir, y te dio las gracias».', 'Hasta arriba no hay trono, ni altar, ni nadie. Hay un hueco del tamaño de un niño. Por ahí entraba el frío.', 'Lo tapas con lo que traes puesto. No se ve mal. La torre respira, y sigue creciendo.'] }
];
/* después del piso 50 los descansos los cuidan, por turnos, también estos tres */
const CIMA = [{ j: 'vhorr', n: 'Eco de Vhorr', m: 'vhorr', bg: 'primera', i: 1 }, { j: 'jimena', n: 'Eco de Jimena', m: 'corrompido', bg: 'ciudad' }, { j: 'k6', n: 'Eco de Kael', m: 'maestro', bg: 'cumbre' }];
const REGLAS_T = [null, null, { id: 'mano', n: 'A una mano', d: 'Los dos pelean con una sola arma en las manos.', m: { n: 1, yo: 1 } }, { id: 'vacias', n: 'Mochila cerrada', d: 'En este piso no se puede usar ningún objeto.', m: { bag: 0 } }, { id: 'frenesi', n: 'Frenesí', d: 'El rival pega 35% más fuerte y aguanta menos.', m: { f: 1.35, k: .72 } }, { id: 'coloso', n: 'Coloso', d: 'El rival aguanta más y pega menos.', m: { f: .74, k: 1.45, gran: 1 } }, { id: 'pacto', n: 'Un solo elemento', d: 'Todas sus armas son del mismo elemento.', m: { uno: 1 } }, { id: 'terco', n: 'Terco', d: 'Se cura dos veces antes de caer.', m: { heals: 2, k: .85 } }];
const TOPE_OBJ = 3;
/* qué espera en cada piso: siempre lo mismo para todos, así se puede planear */
function pisoDe(p) {
  const i = Math.floor((p - 1) / 5), pos = (p - 1) % 5 + 1, fin = p > 50, vuelta = i - 10, R = mulberry(p * 7919 + 13); R(); const dur = fin ? 1 + (p - 50) * .022 : 1, k0 = (.56 + .0064 * Math.min(p, 50)) * dur, f0 = (.74 + .0042 * Math.min(p, 50)) * (fin ? 1 + (p - 50) * .012 : 1);
  const A = TRAMO[fin ? (vuelta * 3 + 1) % 10 : i], C = fin && pos === 5 && vuelta % 2 === 0 ? CIMA[(vuelta / 2) % 3] : null, o = { p, pos, i, t: A.t, bg: C?.bg || A.bg, musica: C?.m || (pos === 5 ? 'corrompido' : A.m), jefe: null, regla: null, heals: 0 };
  if (pos === 5 || pos === 3) {
    const id = C ? C.j : pos === 5 ? A.j : A.s, tr = TR[id], solo = tr.party.length; Object.assign(o, { id, n: C ? C.n : pos === 5 ? A.n : A.sn, n_: tr.n_, gran: tr.gran, jefe: C?.i ? { ...tr.jefe[C.i], fase: 0 } : tr.jefe, party: tr.party.slice(-4).map(([f, t, , x]) => [f, t, x]), heals: pos === 5 ? 1 : 0 });
    const l = tr.look; o.look = { ...l, eco: C ? 'sombra' : A.t }; o.k = k0 * (solo < 3 ? 1.25 : 1) * (pos === 5 ? 1.55 : 1.15); o.f = f0 * (pos === 5 ? 1.06 : 1); return o;
  }
  const regla = p < 4 ? null : REGLAS_T[Math.floor(R() * REGLAS_T.length)], M = regla?.m || {}, d = rivalAzar('torre' + p, { m: M }), otro = M.uno ? A.t : null; o.party = d.party.slice(0, p < 11 ? 2 : p < 31 ? 3 : 4).map(([f, t], n) => [f, otro || (n % 2 ? t : A.t)]);
  const e = o.party[0][1]; return Object.assign(o, { regla, n: d.corto, largo: d.n, n_: M.n || (p < 3 ? 1 : 2), look: { ...d.look, eco: e }, gran: M.gran ? 1.06 : undefined, heals: M.heals || 0, k: k0 * (M.k || 1) * (M.n === 1 ? .85 : 1), f: f0 * (M.f || 1) });
}
/* ---------- Favores: lo que la torre te deja llevar, hasta el siguiente descanso ---------- */
const sube1 = (g, k, n) => { g.sg[k] = Math.min(4, (g.sg[k] || 0) + n); };
const FAVOR = {
  aliento: { n: 'Aliento', d: 'Recuperas 45% de tu vida ahora mismo.', c: '#3c8c54', ya: () => { G.vida = Math.min(1, G.vida + .45); } },
  usos: { n: 'Piedra de agua', d: 'Tus técnicas recuperan todos sus usos ahora mismo.', c: '#3c6c9c', ya: () => G.arsenal.forEach(repair) },
  filo: { n: 'Filo prestado', d: 'Empiezas cada pelea con más Ataque y más Éter.', c: '#a8442c', m: 2, pon: (b, n) => { sube1(b.g[0], 'atq', n); sube1(b.g[0], 'mag', n); } },
  cuero: { n: 'Piel de piedra', d: 'Empiezas cada pelea con más Defensa y Resistencia.', c: '#7c6450', m: 2, pon: (b, n) => { sube1(b.g[0], 'def', n); sube1(b.g[0], 'res', n); } },
  paso: { n: 'Paso de humo', d: 'Empiezas cada pelea con más Velocidad y Evasión.', c: '#5c7480', m: 2, pon: (b, n) => { sube1(b.g[0], 'vel', n); sube1(b.g[0], 'eva', n); } },
  ojo: { n: 'Ojo del cuervo', d: 'Empiezas cada pelea con más Crítico y Precisión.', c: '#8c6c24', m: 2, pon: (b, n) => { sube1(b.g[0], 'crit', n); sube1(b.g[0], 'pre', 1); } },
  brasa: { n: 'Brasa en el pecho', d: 'Empiezas cada pelea con 2 de Ímpetu.', c: '#c8701c', m: 1, pon: b => { b.g[0].imp = Math.max(b.g[0].imp, 2); } },
  clavo: { n: 'Clavo viejo', d: 'El rival empieza cada pelea con la armadura fracturada.', c: '#74589c', m: 1, pon: b => { b.g[1].sta = 'fractura'; b.g[1].staN = 0; } },
  bolsillo: { n: 'Otro bolsillo', d: 'Puedes usar 2 objetos más antes del descanso.', c: '#9a6c28', m: 2, ya: va => { va.obj += 2; } }
};
const ofreceFavores = va => { const l = Object.keys(FAVOR).filter(k => !(FAVOR[k].m && (va.f[k] || 0) >= FAVOR[k].m) && (k !== 'aliento' || G.vida < .8)), r = []; if (G.vida < .5) r.push(l.splice(l.indexOf('aliento'), 1)[0]); while (r.length < 3 && l.length) r.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return r; };
/* ---------- Premios: la primera vez que se vence cada descanso ---------- */
const PREMIO_T = [{ kit3: 3, chispa: 1 }, { drusa: 2, aceite: 2 }, { mithril: 4, sello_m: 1 }, { drusa: 3, chispa: 2 }, { zaahita: 1, kit3: 3 }, { drusa: 4, aceite: 3 }, { mithril: 6, sello_m: 2 }, { drusa: 5, chispa: 2 }, { zaahita: 2, kit3: 5 }, { zaahita: 3, drusa: 5 }];
const premioDe = p => PREMIO_T[p / 5 - 1] || (p % 25 === 0 ? { zaahita: 1, drusa: 3 } : { drusa: 2 });
/* estelas: una luz que te acompaña en las peleas */
const ESTELA_T = [null, { p: 10, n: 'Estela de Ceniza', c: ['#8c94a8', '#d8dce8'] }, { p: 25, n: 'Estela de Brasa', c: ['#ff7028', '#ffd070'] }, { p: 50, n: 'Estela del Hueco', c: ['#7848d8', '#f0d8ff'] }];
const miEstela = () => { const E = ESTELA_T[G.torre?.aura || 0]; return E && G.torre.max >= E.p ? E.c : null; };
const oroPiso = (d, lv) => Math.round(lv * (d.p > G.torre.max ? 26 + Math.min(d.p, 60) * .5 : 5) * (d.pos === 5 ? 1.8 : 1));
const nivelTorre = d => d.p <= 50 ? retoNivel() : Math.min(maxLv(), retoNivel() + Math.floor((d.p - 46) / 5));
async function peleaPiso(W, d, va) {
  const M = d.regla?.m || {}, lv = nivelTorre(d), manos = G.manos; if (M.yo) G.manos = 1;
  const tr = { n: d.n, look: d.look, n_: d.n_, k: d.k, f: d.f, ai: d.p < 6 ? 1 : 2, heals: d.heals, boss: d.pos === 5 || d.pos === 3 ? 1 : 0, gran: d.gran, jefe: d.jefe, halo: d.pos === 5 ? [TYPES[d.t].r[2], TYPES[d.t].r[1]] : undefined, musica: d.musica, gold: oroPiso(d, lv), b: d.pos === 5 ? 'Se queda callado. Por primera vez, del todo.' : pick(['La armadura cae vacía. Siempre estuvo vacía.', 'Se deshace antes de tocar el piso.', 'Algo sale por la ventana. No se despide.']), tope: () => M.bag === 0 ? 0 : va.obj };
  const foe = d.party.map(([f, t, x]) => mkWeapon(f, t, lv, { iv: 12, ...x })), prepara = sc => {
    const b = sc.b; for (const k in va.f) FAVOR[k].pon?.(b, va.f[k]); b.g.forEach((g, i) => Object.assign(sc.F[i], { imp: g.imp, sta: g.sta })); if (tr.tope() <= 0) b.chispa = 1;
    const T = b.turn; b.turn = a => { const c = b.chispa, r = T.call(b, a); if (a.type === 'item') va.obj--; if (b.chispa > c) va.obj = Math.max(0, va.obj - 1); if (tr.tope() <= 0) b.chispa = 1; return r; };
  };
  return W.battle({ n: d.n_, tr, foe, bg: d.bg, prepara, seguido: 1, alVolver: res => { G.manos = manos; if (res === 'lose') G.torre.va = null; } });
}
/* ---------- Pantallas ---------- */
const panelTorre = () => { const W = View.W, H = View.H, por = View.portrait, lw = por ? W - 10 : Math.round(W * .4), lh = por ? Math.round(H * .36) : H - 26; return { W, H, por, lw, lh, gx: por ? 5 : lw + 9, gy: por ? 24 + lh : 21, gw: W - (por ? 5 : lw + 9) - 5, gh: por ? H - (24 + lh) - 5 : H - 26 }; };
class TorreScene {
  constructor(d, va) {
    this.d = d; this.va = va; this.lv = nivelTorre(d); this.t = 0; this.W = tandas(d.party.slice(-2).map(([f, t, x]) => ({ ...mkWeapon(f, t, 60, { iv: 1, ...x }), st: 2 })), d.n_)[0]; this.L = new Luchador(d.look, 1); Fondos.pide(d.bg);
    this.list = new List({ cols: 2, items: [{ n: 'Subir' }, { n: 'Arsenal' }], onPick: (it, k) => this.va2(k), onBack: () => this.done(0), render: (it, x, y, w, h, sel) => button(x + 1, y + 1, w - 2, h - 3, it.n, sel, { c: it.n === 'Subir' ? '#a03c2c' : '#3f7a60' }) });
  }
  enter() { if (Fade.a) fadeIn(260); }
  async va2(k) { if (k === 0) return this.done(1); await run(new ArsenalScene()); this.lv = nivelTorre(this.d); }
  key(a) { if (a === 'menu') { sfx('back'); return this.done(0); } this.list.key(a); } update(dt) { this.t += dt; this.L.update(dt, this.W); }
  draw(cx) {
    const { lw, lh, gx, gy, gw, gh } = panelTorre(), d = this.d, va = this.va; menuBg('Torre de los Corrompidos', '#54407c', 'misiones'); backBtn({ key: () => { sfx('back'); this.done(0); } }); rivalEnCuadro(cx, lw, lh, { ...d, n: d.largo || d.n }, this.L, this.W, this.t);
    win(gx, gy, gw, gh, 'forja'); const x = gx + 9, w = gw - 18, bot = gy + gh - 29; let y = gy + 6; text(d.p > 50 ? `Piso ${d.p}` : `Piso ${d.p} de 50`, x, y, GOLD, SH_D); textR(`Nivel ${this.lv}`, x + w, y, '#d8ccb8', SH_D); y += 14;
    /* los cinco pisos del tramo: vencidos, el de ahora y el descanso al final */
    { const c = Math.floor(w / 5); for (let i = 1; i <= 5; i++) { const X = x + (i - 1) * c, ya = i < d.pos, hoy = i === d.pos; nicho(X, y, c - 3, 13, ya ? '#4c3c70' : hoy ? '#a0481c' : '#2c2434', hoy ? '#40281c' : '#120e14'); textC(i === 5 ? 'Jefe' : ya ? '·' : String(d.p - d.pos + i), X + (c - 3) / 2, y + 1, ya ? '#a890d8' : hoy ? '#ffe8b0' : '#8c7c88', '#07060a'); } y += 18; }
    const J = [].concat(d.jefe || [])[0], R = d.regla || (J ? { n: `Golpe: ${J.n}`, d: 'Avisa antes de soltarlo. Se frena igual que la otra vez.' } : { n: 'Sin trampas', d: 'Nada más él, tú y la escalera.' }); text(fit(R.n, w), x, y, '#ffb878', SH_D); y += 12; for (const l of wrap(R.d, w).slice(0, 2)) { text(l, x, y, INK, SH_D); y += 12; } y += 3;
    text('Vida', x, y, '#d8ccb8', SH_D); hpBar(x + 30, y + 3, Math.min(90, w - 100), G.vida, false); textR(`Objetos: ${d.regla?.m.bag === 0 ? 0 : va.obj}`, x + w, y, '#d8ccb8', SH_D); y += 14;
    const F = Object.keys(va.f).filter(k => FAVOR[k].pon), s = F.length ? F.map(k => FAVOR[k].n + (va.f[k] > 1 ? ' ×2' : '')).join(', ') : 'Todavía sin favores.'; for (const l of wrap(s, w).slice(0, Math.max(0, Math.floor((bot - y) / 12)))) { text(l, x, y, F.length ? '#c8a8f0' : '#8c7c88', SH_D); y += 12; }
    this.list.rh = 24; this.list.draw(x, bot, w, 24);
  }
}
class FavorScene {
  constructor(l, va) { this.va = va; this.t = 0; this.list = new List({ cancel: false, items: l.map(k => ({ k, ...FAVOR[k] })), onPick: it => this.done(it.k), render: (it, x, y, w, h, sel) => { button(x, y + 1, w, h - 4, '', sel, { c: it.c }); const n = (this.va.f[it.k] || 0); text(it.n + (n ? ' +1' : ''), x + 9, y + 5, '#fff4dc', '#180c18'); wrap(it.d, w - 18).slice(0, 2).forEach((s, i) => text(s, x + 9, y + 17 + i * 11, '#f0e0d0', '#180c18')); } }); }
  enter() { if (Fade.a) fadeIn(260); } key(a) { this.list.key(a); } update(dt) { this.t += dt; }
  draw(cx) { const W = View.W, H = View.H, w = Math.min(W - 12, 320), x = Math.round((W - w) / 2); menuBg('La torre te deja llevar una cosa', '#54407c', 'misiones'); text('Vida', x + 4, 24, '#d8ccb8', SH_D); hpBar(x + 34, 27, 90, G.vida, false); textR(`Objetos: ${this.va.obj}`, x + w - 4, 24, '#d8ccb8', SH_D); const h = Math.min(50, Math.floor((H - 44) / 3)); this.list.rh = h; this.list.draw(x, 40, w, h * 3 + 2); }
}
/* ---------- La subida ---------- */
async function subeTorre(W) {
  const T = G.torre; let va = T.va;
  if (va) { const c = await choose(`Dejaste una subida a medias, en el piso ${va.p}.`, [`Seguir en el piso ${va.p}`, 'Empezar otra', 'Todavía no']); if (c === 0) G.vida = va.vida; else if (c === 1) va = null; else return; }
  if (!va) {
    const o = [T.piso + 1]; if (T.piso) o.push(1); if (T.piso >= 50 && !o.includes(51)) o.splice(1, 0, 51);
    const c = await choose(T.piso ? '¿Desde dónde?' : 'La escalera sube y no se le ve el final. Cada cinco pisos hay un descanso. Solo puedes usar tres objetos entre uno y otro.', [...o.map(p => `Piso ${p}`), 'Todavía no']); if (!(c >= 0 && c < o.length)) return; va = { p: o[c], f: {}, obj: TOPE_OBJ, vida: 1 }; descansa();
  }
  const e = MAPS.hueca.ents.find(q => q.k === 'anvil'); G.last = { map: 'hueca', x: e.x, y: e.y + 1 };
  for (; ;) {
    va.vida = G.vida; T.va = va; G.map = 'hueca'; saveGame(true); const d = pisoDe(va.p);
    if (!await run(new TorreScene(d, va))) { Fade.a = 0; worldMusic(); return say('Bajas un tramo de escalera y te sientas. La subida se queda donde la dejaste.'); }
    if (await peleaPiso(W, d, va) !== 'win') return; const nuevo = d.p > T.max; T.max = Math.max(T.max, d.p);
    if (d.pos < 5) { const k = await run(new FavorScene(ofreceFavores(va), va)), F = FAVOR[k]; sfx('luz'); if (F.pon || F.m) va.f[k] = (va.f[k] || 0) + 1; F.ya?.(va); va.p++; continue; }
    /* descanso */
    T.piso = Math.max(T.piso, d.p); T.va = null; worldMusic(); await fadeIn(300); if (nuevo) { if (d.p <= 50) await say(TRAMO[d.i].d); await regala(premioDe(d.p)); const n = ESTELA_T.findIndex(q => q?.p === d.p); if (n > 0) { T.aura = n; sfx('evo'); await say(`Algo se te queda pegado a los hombros. Es luz. Ganaste la ${ESTELA_T[n].n}. Se ve en tus peleas, y abajo te la pueden cambiar.`); } }
    descansa(); va = { p: d.p + 1, f: {}, obj: TOPE_OBJ, vida: 1 }; saveGame(true); Hazanas.revisa();
    if (await choose(`Descanso del piso ${d.p}. Hay un catre y agua limpia. Tu vida y tus armas están como nuevas.`, ['Seguir subiendo', 'Volver abajo']) !== 0) return;
  }
}
/* ---------- El lugar ---------- */
const PIEDRA_H = ['#8c7c98', '#685a78', '#4a3f5a', '#322a40', '#181222'];
DIBUJO.alto.hueca = 168;
DIBUJO.hueca = () => Tiles.fino('hueca', 84, 168, P => {
  const K = PIEDRA_H, eje = y => 84 + Math.sin(y / 46) * (1 - y / 336) * 13, medio = y => 22 + (y / 336) ** 1.7 * 48 + (y > 300 ? (y - 300) * .28 : 0);
  /* cuerpo torcido, hecho a empujones */
  P.area(0, 40, 168, 296, (x, y) => { const d = (x + .5 - eje(y)) / (medio(y) + vn(x / 9, y / 7) * 5 - 2); if (Math.abs(d) > 1) return 0; if (Math.abs(d) > 1 - 2.2 / medio(y)) return K[4]; const r = (y - 40) % 58; if (r < 7) return r === 0 || r === 6 ? K[4] : d < -.2 ? K[0] : d < .4 ? K[1] : K[3]; const i = K.indexOf(laja(x + Math.round(eje(y)), y, 17, 11, K, 9)); return K[clamp(i + (d > .3 ? 1 : 0) + (d > .7 ? 1 : 0) - (d < -.62 ? 1 : 0), 0, 4)]; });
  /* venas: lo que corre por dentro */
  for (let n = 0; n < 5; n++) { let x = eje(60 + n * 50) + (n % 2 ? 9 : -12); for (let y = 60 + n * 50; y < 124 + n * 50 && y < 322; y++) { x += Math.sin(y / 5 + n * 2) * .8; P.rect(Math.round(x), y, 2, 1, y % 7 < 2 ? '#e878a0' : '#a82c58'); P.rect(Math.round(x) + 2, y, 1, 1, K[4]); } }
  /* armas clavadas en los muros: nadie las puso ahí */
  for (const [y, s, l] of [[84, 1, 30], [128, -1, 34], [170, 1, 32], [206, -1, 28], [246, 1, 26]]) { const x0 = eje(y) + s * (medio(y) - 5); for (let i = 0; i < l; i++) { const x = Math.round(x0 + s * i), Y = Math.round(y - i * .62), g = i > l - 6 ? 1 : i < 6 ? 3 : 2; P.rect(x, Y - g - 1, 1, g * 2 + 3, '#141019'); P.rect(x, Y - g, 1, g, '#c8ccd8'); P.rect(x, Y, 1, g, '#68708a'); } P.rect(Math.round(x0 + s * 6), y - 12, 3, 16, '#8c6430'); }
  /* ventanas: luz de nadie */
  for (const [y, x] of [[78, 2], [120, -7], [162, 6], [204, -9], [204, 14], [250, 4], [250, -24], [250, 30]]) { const X = Math.round(eje(y) + x); P.area(X - 5, y - 11, 11, 23, (i, j) => { const a = Math.abs(i - X) / 5.5, t = (j - y + 11) / 9; if (t < 1 && a * a + (1 - t) ** 2 > 1) return 0; return a > .7 || j > y + 9 ? K[4] : rn(i, j) > .85 ? '#ffe8f0' : j < y ? '#ff9cb8' : '#c83c68'; }); }
  /* corona rota: dedos de piedra que no acaban de cerrarse */
  for (const [x, h, c] of [[-22, 42, -.25], [-11, 30, -.1], [1, 48, .05], [13, 34, .16], [23, 44, .34]]) for (let i = 0; i < h; i++) { const X = Math.round(eje(46) + x + c * i * .55 - Math.sin(i / h * 2.2) * c * 9), g = Math.max(1, Math.round((1 - i / h) * 5)); P.rect(X - g - 1, 50 - i, g * 2 + 3, 1, K[4]); P.rect(X - g, 50 - i, g, 1, K[0]); P.rect(X, 50 - i, g + 1, 1, K[2]); }
  /* la puerta: una boca sin hoja */
  P.area(60, 272, 48, 64, (x, y) => { const d = Math.abs(x + .5 - 84) / 22, t = (y - 274) / 26, o = t < 1 ? d * d + (1 - t) ** 2 : d * d; if (o > 1.14) return 0; if (o > .86) return (x + y) % 9 < 1 ? K[4] : o > 1.02 ? K[4] : K[0]; return rn(x, y) > .988 ? '#8c3058' : mix('#04020a', '#3c1430', clamp((y - 300) / 36, 0, 1)); });
  for (let i = 0; i < 9; i++) P.bola(10 + i * 18, 332 - (i * 5 % 4), 8 + i * 3 % 4, 6, K, { cel: 3, s: i });
});
DIBUJO.ent.escalera = (e, T) => Tiles.fino('escalera_h', 24, 40, P => { const K = PIEDRA_H; for (let i = 0; i < 9; i++) { const y = 72 - i * 7, m = 2 + i * 1.3; P.rect(Math.round(m), y, Math.round(48 - m * 2), 7, K[Math.min(4, 1 + (i >> 1))]); P.rect(Math.round(m), y, Math.round(48 - m * 2), 2, K[Math.min(3, i >> 2)]); P.rect(Math.round(m), y + 6, Math.round(48 - m * 2), 1, K[4]); } P.area(12, 0, 24, 12, (x, y) => mix('#04020a', '#5c1c40', y / 12)); });
DIBUJO.ent.cuenta = e => Tiles.fino('cuenta_h', 24, 40, P => { const K = PIEDRA_H; P.area(8, 26, 32, 52, (x, y) => x === 8 || x === 39 || y === 26 || y === 77 ? K[4] : K[clamp(K.indexOf(laja(x, y, 31, 40, K, 3)), 0, 2)]); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = 13 + i * 5, y = 34 + j * 10; if (i < 4) P.rect(x, y, 1, 7, '#e0a0b8'); else for (let q = 0; q < 17; q++) P.rect(12 + q, y + 6 - Math.round(q * .35), 1, 1, '#e0a0b8'); } });
LUCES.escalera = [44, '#e0a0c8']; LUCES.cuenta = [24, '#d8b8e0']; EN.hueca = 'pradera';
USOS.escalera = W => subeTorre(W);
USOS.cuenta = () => { const T = G.torre; return say(T.max ? [`Hay rayas en la piedra. Alguien lleva la cuenta: ${T.max} ${T.max > 1 ? 'pisos' : 'piso'}.`, T.max < 50 ? `Después de la última queda un espacio liso. Cabrían ${50 - T.max} más.` : 'Las rayas ya no caben. Siguen en el piso, y luego en la pared de enfrente.'] : 'Una piedra lisa, puesta de pie. Parece esperar a que alguien cuente algo.'); };
(() => {
  const P = MAPS.pradera, v = P.ents.find(e => e.id === 'pradera_vein_30_6'); v.x = 27; v.y = 5; P.O(' ', 26, 5, 3, 2).O(' ', 27, 7, 7, 4);
  P.prop('hueca', 28, 8, 5, 3, { si: torreAbierta, luz: '#e8a0c0', alza: 58 }).O(' ', 28, 11, 5, 2).E('warp', 30, 10, { to: 'hueca', tx: 7, ty: 10, dir: 'up', door: 1, when: torreAbierta });
  const m = new MapB('hueca', 'Torre de los Corrompidos', 15, 12, 'cripta', 'i', { music: 'abismo', indoor: 1, bg: 'cripta', safe: 1 }); m.O('#', 0, 0, 15, 2).O('#', 0, 0, 1, 12).O('#', 14, 0, 1, 12).O('#', 0, 11, 7, 1).O('#', 8, 11, 7, 1).G('k', 7, 3, 1, 9);
  m.E('warp', 7, 11, { to: 'pradera', tx: 30, ty: 11, dir: 'down', mat: 1 }).E('escalera', 7, 2).E('anvil', 3, 5, { anvil: 'hueca' }).E('baul', 2, 3, { use: 'baul' }).E('cuenta', 11, 3).E('npc', 11, 6, { look: { ...L(0, 5, 4, 7), cue: 2, jor: 4, alto: .94 }, dir: 'left', talk: 'nicanor' }).O('A', 5, 2).O('A', 9, 2).O('A', 1, 8).O('A', 13, 8); addMap(m);
  m.ents.push({ k: 'escena', x: -9, y: -9, id: 'torre_entra', zona: [5, 7, 5, 4], si: () => 1, run: async () => { await say(['Adentro hace frío y huele a fragua apagada. No hay muebles. Hay voces.', 'Las conoces. Son las de los Corrompidos. Pero los que tú venciste ya no hablan así.']); } });
})();
TALK.nicanor = async W => {
  const F = G.flags, T = G.torre, N = 'Nicanor';
  if (!F.nicanor) { F.nicanor = 1; await say(['No te asustes. Arriba no están ellos. Ellos están en su casa, durmiendo o pidiendo perdón.', 'Lo de arriba es lo otro. Lo que Vhorr les metió. Cuando él cayó, eso se quedó sin dónde vivir, y se hizo una casa.', 'Yo fui Juramentado. En el piso ocho hay uno que habla con mi voz. No me animo a subir a callarlo.', 'Tú sube por la escalera del fondo. Cada cinco pisos se puede descansar. Si te caes, yo te arrastro hasta el yunque.'], N); return saveGame(true); }
  const di = T.max >= 50 ? ['Llegaste hasta arriba. Y arriba ya hay más. Yo no sé quién le sigue dando de comer a esto.', 'Ayer soñé con nada. Con nada, ¿me entiendes? Qué descanso.'] : T.max >= 25 ? 'Desde que pasaste del veinte, en la aldea duermen mejor. No saben por qué. No les digas.' : T.max >= 8 ? ['Ya no oigo al del piso ocho.', 'Tenía mi voz y decía: «Tú firmaste». Pues sí. Firmé. Pero ya no me lo tiene que decir nadie.'] : 'Sigo oyendo al del piso ocho. Dice mi nombre completo. Ni mi madre lo decía completo.';
  const l = ESTELA_T.map((e, i) => e && T.max >= e.p ? i : -1).filter(i => i > 0); if (!l.length) return say(di, N); await say(di, N);
  const c = await choose('¿Qué luz te pongo en los hombros?', [...l.map(i => ESTELA_T[i].n + (T.aura === i ? ' (puesta)' : '')), 'Ninguna', 'Así estoy bien']); if (c < 0 || c > l.length) return; T.aura = c < l.length ? l[c] : 0; sfx('luz'); saveGame(true); await say(c < l.length ? 'Listo. Te queda. A mí me daría miedo, pero te queda.' : 'Así, sin nada, también se ve uno.', N);
};
MAPS.pradera.ents.push({ k: 'escena', x: -9, y: -9, id: 'torre_brota', zona: [18, 15, 9, 4], si: torreAbierta, async run() { sfx('door'); await say(['El suelo truena al norte de la Pradera. Los pájaros se van todos al mismo tiempo.', 'Donde ayer había pasto hoy hay una torre, torcida, con armas clavadas en los muros. Nadie la construyó.', 'De las ventanas sale una luz rosada, y muchas voces. Algunas las conoces.']); } });
HAZANAS.push({ id: 'torre', n: 'Lo que quedó sin casa', d: 'pisos vencidos en la Torre de los Corrompidos', v: () => G.torre?.max || 0, m: [10, 30, 50], p: ['drusa', 'zaahita', 'zaahita'] });
