/* ============================================================
   MÓDULO 13 · ESTADO DE LA PARTIDA Y GUARDADO
   ============================================================ */
const SAVE_KEY = 'forjalma.save.v1', OPT_KEY = 'forjalma.opts.v1';
const oldKey = k => k.replace('forjalma', 'animaforge');   // nombre anterior del juego: sus partidas se siguen leyendo
const Store = {                                        // localStorage puede faltar o fallar (modo privado)
  mem: {}, ok: true, mine: null, lock: false,           // mine: lo último que esta pestaña guardó o abrió
  get(k) { try { return localStorage.getItem(k) ?? localStorage.getItem(oldKey(k)) ?? this.mem[k] ?? null; } catch (e) { return this.mem[k] ?? null; } },
  set(k, v) { this.mem[k] = v; try { localStorage.setItem(k, v); this.ok = true; } catch (e) { this.ok = false; } return this.ok; }
};
const OPTS = { fast: 0, tino: 1, run: false, on: true, m: .5, s: .7, vib: true, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
let G = null;
const newState = () => ({
  v: 1, manos: 2, vida: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: 'Aldebaran', look: { skin: 1, style: 6, hair: 3, tunic: 1, cape: 0 }, arsenal: [], box: [], bag: { sello_b: 5, kit: 3 }, gold: 500,
  flags: {}, hist: 2, orbes: {}, map: 'herreria', x: 6, y: 6, dir: 'up', steps: 0, repel: 0, time: 0, last: { map: 'herreria', x: 5, y: 5 },
  vein: {}, dex: {}, leyes: {}, plus: 0, base: 0, count: { doble: 0, caught: 0, evo: 0, forged: 0, won: 0, perf: 0, reac: 0, duo: 0 }, dif: 1, haz: {}, duelo: { dia: '', racha: 0, mejor: 0, ganados: 0 }, opts: OPTS
});
G = newState();

function loadOpts() { try { const o = JSON.parse(Store.get(OPT_KEY) || '{}'); if (typeof o.fast === 'boolean') o.fast = +o.fast; for (const k in OPTS) if (typeof o[k] === typeof OPTS[k]) OPTS[k] = o[k]; } catch (e) { /* opciones ilegibles: se usan las iniciales */ } AudioSys.setVol(OPTS.m, OPTS.s); AudioSys.setOn(OPTS.on); }
function saveOpts() { OPTS.on = AudioSys.on; OPTS.m = AudioSys.vol.m; OPTS.s = AudioSys.vol.s; Store.set(OPT_KEY, JSON.stringify(OPTS)); }

const packSave = () => JSON.stringify({ ...G, opts: undefined, at: Date.now() });
const goodWeapon = w => w && FAM[w.f] && Array.isArray(w.t) && w.t.length && w.t.every(t => TYPES[t]) && w.lv >= 1 && Array.isArray(w.iv) && (!w.ley || LEY[w.ley]) && Array.isArray(w.mv) && w.mv.every(m => MOVES[m.id]);
function readSave(txt = Store.get(SAVE_KEY)) {         // devuelve una partida válida o null
  if (!txt) return null;
  try {
    const d = JSON.parse(txt), b = newState(); if (!d || d.v !== 1 || !Array.isArray(d.arsenal)) return null;
    const s = { ...b, ...d, look: { ...b.look, ...d.look }, count: { ...b.count, ...d.count }, duelo: { ...b.duelo, ...d.duelo }, id: d.id || 'antes-' + d.name, name: d.name === 'Aren' ? 'Aldebaran' : d.name, opts: OPTS };
    s.arsenal = s.arsenal.filter(goodWeapon).slice(0, 5); s.box = (s.box || []).filter(goodWeapon); if (!s.arsenal.length) return null; for (const w of s.arsenal) { w.hp = maxHp(w); w.sta = null; } if (s.manos !== 1) s.manos = 2; if (!(s.plus > 0)) s.plus = 0; else if (!(s.base >= 1)) s.base = 90; if (!(s.vida > 0 && s.vida <= 1)) s.vida = 1;
    for (const id in s.bag) if (!ITEMS[id] || !(s.bag[id] > 0)) delete s.bag[id]; if (!(d.hist >= 2)) renueva(s); s.orbes = Object.fromEntries(Object.keys(s.orbes || {}).filter(t => TYPES[t]).map(t => [t, 1])); if (!MAPS[s.map]) Object.assign(s, { map: 'herreria', x: 6, y: 6 }); return s;
  } catch (e) { return null; }
}
/* Copias: hasta tres por partida, una cada diez minutos, y seis en total: así una partida reemplazada no se pierde */
const Copias = {
  KEY: 'forjalma.copias.v1', last: 0,
  raw() { try { const l = JSON.parse(Store.get(this.KEY) || '[]'); return Array.isArray(l) ? l.filter(c => c && typeof c.t === 'string') : []; } catch (e) { return []; } },
  read() { return this.raw().map(c => ({ ...c, s: readSave(c.t) })).filter(c => c.s); },
  add(t, force) {
    const s = readSave(t); if (!s) return; const l = this.raw(), at = s.at || Date.now(), same = l.filter(c => c.id === s.id); if (l.some(c => c.t === t) || !force && same[0] && at - same[0].at < 6e5) return;
    const seen = {}, keep = [{ id: s.id, at, t }, ...l].sort((a, b) => b.at - a.at).filter(c => (seen[c.id] = (seen[c.id] || 0) + 1) <= 3).slice(0, 6); if (!Store.set(this.KEY, JSON.stringify(keep))) Store.set(this.KEY, JSON.stringify([{ id: s.id, at, t }]));
  },
  before() { const p = Store.get(SAVE_KEY); if (!p) return; const force = Store.mine && p !== Store.mine || !p.includes(`"id":"${G.id}"`); if (!force && Date.now() - this.last < 6e5) return; this.last = Date.now(); this.add(p, force); }
};
function putSave(txt) { const p = Store.get(SAVE_KEY); if (p && p !== txt) Copias.add(p, true); if (!Store.set(SAVE_KEY, txt)) return false; Store.mine = txt; Store.lock = !!worldScene; return true; }   // cambia la partida guardada por otra
/* ¿Se puede guardar sola en este momento? Explorando o en el menú sí; a media pelea, plática o viaje no */
const canAuto = () => { const w = worldScene; return !!w?.map && !Store.lock && (Scenes.some(s => s instanceof PauseScene) || top_() === w && !w.busy) && w.entAt(w.p.x, w.p.y)?.k !== 'warp'; };
function hideSave() { if (canAuto() && (!Store.mine || Store.get(SAVE_KEY) === Store.mine)) saveGame(true); Nube.sync(true); }   // al cerrar o cambiar de app; no pisa lo que guardó otra pestaña
function saveGame(quiet) { if (!G.arsenal.length || Store.lock) return false; Copias.before(); const w = worldScene; if (w?.map) { G.map = w.map.id; G.x = w.p.x; G.y = w.p.y; G.dir = w.p.dir; } const txt = packSave(), ok = Store.set(SAVE_KEY, txt); if (ok) { Store.mine = txt; Nube.later(); } if (!quiet) Toast.add(ok ? 'Partida guardada' : 'Este navegador no deja guardar'); return ok; }

/* Códice: 1 = vista, 2 = obtenida */
function seeDex(w, v) { if (w.ley) { const l = G.leyes ||= {}; l[w.ley] = Math.max(l[w.ley] || 0, v); return; } const k = w.f + '_' + w.t[0]; if ((G.dex[k] || 0) < v) G.dex[k] = v; }
const dexCount = v => Object.values(G.dex).filter(x => x >= v).length;

/* Botín de un arma salvaje vencida */
function dropsFor(w) {
  const items = {}, m = w.lv < 9 ? 'hierro' : w.lv < 18 ? (chance(70) ? 'acero' : 'hierro') : chance(60) ? 'mithril' : 'acero'; if (chance(38)) items[m] = 1;
  if (w.t[0] !== 'forja' && chance(16)) items['nucleo_' + w.t[0]] = 1; if (chance(2.5)) items.drusa = 1; if (w.lv >= 20 && G.flags.fusion && chance(2)) items.zaahita = 1; return { gold: w.lv * 6 + ri(4, 16), items };
}
const emblems = () => Object.keys(G.orbes).length;              // orbes reunidos
/* descansar o usar el yunque: vida completa y técnicas llenas */
const descansa = () => { G.vida = 1; G.arsenal.forEach(repair); };
const fmtTime = ms => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/* ---------- Escena para escribir nombres ---------- */
const NOMBRES = ['Colmillo', 'Brisa', 'Lucero', 'Trueno', 'Espina', 'Marea', 'Ceniza', 'Vega', 'Rigel', 'Sirio', 'Altair', 'Garra', 'Aurora', 'Eclipse', 'Chispas', 'Tormenta', 'Cometa', 'Canela', 'Don Filo', 'Nube', 'Zarpa', 'Centella', 'Relente', 'Pimienta', 'Trébol', 'Luna'];
const especie = w => wName({ ...w, nick: null });                // nombre del modelo, aunque tenga nombre propio
async function bautizar(w, t = `¿Cómo se llamará?`) { const n = await run(new NameScene(t, w.nick || '', 14, w)); if (n) w.nick = n === especie(w) ? null : n; return n; }
const ofreceNombre = async w => { if (await choose(`¿Quieres ponerle un nombre a ${wName(w)}?`, ['No', 'Sí']) === 1) await bautizar(w); };
class NameScene {
  constructor(title, def = '', max = 10, w = null) {
    this.w = w;
    this.title = title; this.v = def.slice(0, max); this.max = max; this.fresh = !!def; this.up = true; const k = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ-\'0123456789'.split('');
    this.list = new List({ items: k.map(n => ({ n })).concat([{ n: 'Aa', f: 'case', w: 1 }, { n: 'Esp', f: 'sp' }, { n: '←', f: 'del' }, { n: 'OK', f: 'ok' }, ...(w ? [{ n: View.W < 300 ? '?' : 'Azar', f: 'rnd' }] : [])]), cols: 9, onPick: it => this.pick(it), onBack: () => this.back(), render: (it, x, y, w, h, sel) => { const c = it.f === 'ok' ? '#3c8c54' : it.f ? '#b06838' : '#5c6c88'; button(x + 1, y + 1, w - 2, h - 3, it.f === 'del' || it.f === 'sp' ? '' : it.f ? it.n : this.cs(it.n), sel, { c }); if (it.f === 'sp') { const X = x + w / 2 - 6, Y = y + h / 2; box(X, Y + 1, 12, 1, '#ffffff'); box(X, Y - 2, 1, 3, '#ffffff'); box(X + 11, Y - 2, 1, 3, '#ffffff'); } if (it.f === 'del') { const X = x + w / 2, Y = y + h / 2; text('◄', X - 3, Y - 6, '#ffffff'); } } });
  }
  cs(c) { return this.up ? c : c.toLowerCase(); }
  add(c) { if (this.fresh) { this.v = ''; this.fresh = false; } if (this.v.length < this.max) { this.v += c; if (this.v.length === 1 && c !== c.toLowerCase()) this.up = false; } else sfx('deny'); }
  pick(it) { if (!it.f) return this.add(this.cs(it.n)); if (it.f === 'case') this.up = !this.up; if (it.f === 'sp' && this.v && !this.fresh) this.add(' '); if (it.f === 'del') this.del(); if (it.f === 'ok') this.finish(); if (it.f === 'rnd') { let n; do n = pick(NOMBRES); while (n === this.v); this.v = n; this.fresh = false; this.up = false; } }
  del() { this.fresh = false; this.v = this.v.slice(0, -1); if (!this.v) this.up = true; }
  back() { if (this.v && !this.fresh) this.del(); else this.done(null); }
  finish() { const n = this.v.trim() || (this.w && especie(this.w)); if (!n) return sfx('deny'); sfx('ok'); this.done(n); }
  char(k) { if (k === 'Enter') { this.finish(); return true; } if (k === 'Backspace') { this.del(); sfx('back'); return true; } if (k.length === 1 && GLYPH[k]) { if (k === ' ' && (!this.v || this.fresh)) return true; this.add(k); sfx('text'); return true; } return false; }
  key(a) { this.list.key(a); }
  draw() {
    menuBg(this.title, '#5c4c80'); backBtn({ key: () => { sfx('back'); this.done(null); } }); const W = Math.min(View.W - 10, 320), x = (View.W - W) / 2; win(x, 20, W, 34); let tx0 = x + 13; if (this.w) { View.cx.drawImage(weaponSprite(this.w, 24, Clock.t % 2600 < 120), x + 7, 24 + (Clock.t % 700 < 350 ? 0 : 1)); tx0 = x + 38; text(fit(especie(this.w), W - 50), x + 38, 23, '#808890', SH_D); }
    const cw = Math.min(9, Math.floor((W - 50) / this.max)); for (let i = 0; i < this.max; i++) { const c = this.v[i], X = tx0 + i * cw, on = !this.fresh && i === Math.min(this.v.length, this.max - 1); box(X, 49, cw - 2, 1, on && Clock.t % 700 < 400 ? '#d84830' : '#90a0b0'); if (c) textC(c, X + (cw - 2) / 2, 37, this.fresh ? '#a8a8a0' : INK, SH_D); }
    const rows = Math.ceil(this.list.items.length / 9), rh = Math.min(View.portrait ? 40 : 28, Math.floor((View.H - 60) / rows)); this.list.rh = rh; this.list.draw(x, 56, W, rh * rows); if (!View.touch && View.H - 60 - rh * rows > 12) textC('También puedes escribir con el teclado.', View.W / 2, View.H - 13, '#ffffff', SH_L);
  }
}
GLYPH['◄'] = { c: [0x20, 0x70, 0xF8, 0x1FC], w: 4 };

/* ---------- Menú de pausa ---------- */
const PAUSA = [['Arsenal', '#4c9070'], ['Mochila', '#b07838'], ['Códice', '#a05080'], ['Mapa', '#5078b8'], ['Misiones', '#b85c3c'], ['Portador', '#8868b8'], ['Guardar', '#48905c'], ['Opciones', '#707c94'], ['Salir', '#a04c44']];
class PauseScene {
  constructor(world) { this.w = world; this.overlay = true; this.list = new List({ items: PAUSA.map(([n, c]) => ({ n, c })), cur: PauseScene.last || 0, onMove: i => PauseScene.last = i, onPick: (it, i) => { PauseScene.last = i; this.pick(it.n); }, onBack: () => this.done(), render: (it, x, y, w, h, sel) => { button(x + 1, y + 1, w - 2, h - 3, it.n === 'Misiones' && Misiones.lista().some(m => m.lista) ? 'Misiones !' : it.n, sel, { c: it.c }); } }); }
  async pick(n) {
    const S = { Arsenal: () => new ArsenalScene(), Mochila: () => new BagScene(), 'Códice': () => new CodexScene(), Mapa: () => new MapScene(this.w), Misiones: () => new QuestScene(), Portador: () => new CardScene() }[n]; if (S) await run(S());
    if (n === 'Guardar') { const ok = saveGame(true); sfx(ok ? 'item' : 'deny'); await say(ok ? `${G.name} guardó la aventura.` : 'Este navegador no permite guardar. La partida seguirá solo mientras la página esté abierta.'); }
    if (n === 'Opciones' && await run(new OptionsScene()) === 'quit') return this.done('quit'); if (n === 'Salir') { const c = await choose('¿Volver a la pantalla de título?', ['Guardar y salir', 'Salir sin guardar', 'Seguir jugando']); if (c === 0) saveGame(true); if (c === 0 || c === 1) { this.quit = true; this.done('quit'); } }
  }
  key(a) { if (a === 'menu') { sfx('back'); return this.done(); } this.list.key(a); }
  tap() { sfx('back'); this.done(); }
  draw(cx) {
    cx.globalAlpha = .45; box(-View.ox, 0, View.cv.width / View.k, View.H, '#101830'); cx.globalAlpha = 1; const W = View.W, H = View.H, nf = PAUSA.length, rh = Math.min(26, Math.floor((H - 18) / nf)), w = View.portrait ? 104 : 92, x = W - w - 5; win(x, 4, w, rh * nf + 12, 'forja'); zone(x, 4, w, rh * nf + 12, () => { }); this.list.rh = rh; this.list.draw(x + 6, 10, w - 12, rh * nf);
    const pw = Math.min(x - 10, 176); win(5, 4, pw, 84); zone(5, 4, pw, 84, () => { }); cx.drawImage(bigPerson(G.look, 'front', 48), 8, 10); text(fit(G.name, pw - 70), 58, 12); text(`${G.gold} oro`, 58, 25, '#a06818', SH_D); text(fmtTime(G.time), 58, 36, '#686860', SH_D); hpBar(58, 50, pw - 70, G.vida, false); G.arsenal.forEach((a, i) => { cx.drawImage(weaponSprite(a, 24), 10 + i * Math.min(30, (pw - 14) / 5), 58); });
    const ow = x - 10; const l = wrap(objective(), ow - 18), oh = l.length * 12 + 26; if (92 + oh < H) { win(5, 92, ow, oh, 'noche'); text('Objetivo', 13, 97, GOLD, SH_L); l.forEach((s, i) => text(s, 13, 110 + i * 12, '#ffffff', SH_L)); }
    if (Nueva.v) { button(5, H - 21, 116, 16, 'Actualizar el juego', false, { c: '#3c8c54' }); zone(3, H - 24, 120, 24, () => { saveGame(true); Nueva.go(); }); }
  }
}

/* ---------- Códice: formas descubiertas y tabla de tipos ---------- */
class CodexScene {
  constructor() { this.tab = 0; this.x = 0; this.y = 0; }
  key(a) { if (a === 'b') { sfx('back'); return this.done(); } if (a === 'a') { sfx('move'); this.tab = (this.tab + 1) % 5; return; } if (this.tab === 4) { const c = View.W > 300 ? 6 : 4, n = (this.ly || 0) + ({ left: -1, right: 1, up: -c, down: c }[a] || 0); if (n >= 0 && n < LEY_IDS.length && n !== (this.ly || 0)) { this.ly = n; sfx('move'); } return; } if (this.tab > 1) { if (a === 'left' || a === 'right') { this.tab = (this.tab + (a === 'left' ? 4 : 1)) % 5; sfx('move'); } return; } const nx = this.tab ? 10 : 12; const d = DIRS[a]; if (!d) return; sfx('move'); this.x = (this.x + d[0] + nx) % nx; this.y = (this.y + d[1] + 10) % 10; }
  draw(cx) {
    const W = View.W, H = View.H; menuBg('Códice de Ánima', '#884868'); backBtn(this); const tw = Math.min(74, Math.floor((W - 10) / 5));(tw < 52 ? ['Forma', 'Tipo', 'Arma', 'Reac.', 'Mito'] : ['Formas', 'Elementos', 'Familias', 'Reacción', 'Leyendas']).forEach((n, i) => { button(5 + i * tw, 20, tw - 2, 16, n, false, { c: this.tab === i ? '#c06030' : '#8890a0' }); zone(5 + i * tw, 18, tw, 20, () => { this.tab = i; this.x = Math.min(this.x, 9); sfx('move'); }); });
    if (this.tab === 4) return paginaLeyes(this, cx, W, H);
    if (this.tab === 3) {
      win(5, 39, W - 10, H - 43); const ks = Object.keys(REACCION), rh = Math.min(22, Math.floor((H - 92) / ks.length)); wrap('Si el rival sufre un estado, cierto elemento lo revienta: pegas 35% más y el estado se gasta. El botón del ataque parpadea cuando se puede.', W - 30).slice(0, 3).forEach((l, i) => text(l, 13, 45 + i * 12, '#a05828', SH_D));
      ks.forEach((k, i) => { const y = 86 + i * rh; text(STATUS[k].n, 13, y, STATUS[k].c, SH_D); text('+', Math.round(W * .32), y); typeTag(REACCION[k][0], Math.round(W * .32) + 14, y); text(`= ${REACCION[k][1]}`, Math.round(W * .32) + 60, y); }); return;
    }
    if (this.tab === 2) { win(5, 39, W - 10, H - 43); let y = 45; const col = W > 300 || H < 230 ? 2 : 1, cw = (W - 26) / col; text(W > 300 ? 'Triángulo físico: ×1.25 a favor, ×0.8 en contra' : 'Triángulo: ×1.25 a favor, ×0.8 en contra', 13, y, '#a05828', SH_D); y += 13; for (const s of ['Filo Rápido ► Impacto Pesado', 'Impacto Pesado ► Asta y Defensa', 'Asta y Defensa ► Filo Rápido']) { text(s, 13, y); y += 12; } y += 3; FAM_IDS.forEach((f, i) => { const X = 13 + (i % col) * cw, Y = y + Math.floor(i / col) * Math.min(16, (H - y - 8) / Math.ceil(12 / col)); if (Y > H - 16) return; cx.drawImage(weaponSprite({ f, t: ['forja'], st: 1 }, 16), X, Y - 2); text(cw < 130 ? FAM[f].n : `${FAM[f].n}: ${FAM[f].cls}`, X + 19, Y); if (cw < 130) textR({ 'Filo Rápido': 'Filo R.', 'Filo Equilibrado': 'Filo', 'Filo Especial': 'Filo E.', 'Impacto Pesado': 'Pesado', 'Impacto Rápido': 'Rápido', 'Asta Larga': 'Asta', Distancia: 'Dist.', Canalizador: 'Canal.' }[FAM[f].cls] || FAM[f].cls, X + cw - 6, Y, '#a05828', SH_D); }); return; }
    if (this.tab === 1) {
      const lab = 40, gx = 5 + lab, gw = Math.min(28, Math.floor((W - 14 - lab) / 10)), gh = Math.min(20, Math.floor((H - 92) / 10)), gy = 52; win(5, 38, W - 10, H - 42); text('Ataca ▼  Defiende ►', 13, 42, '#686860'); TYPE_IDS.forEach((t, i) => { box(gx + i * gw + 5, gy + 2, gw - 2, 5, TYPES[t].c); typeTag(t, 11, gy + 9 + i * gh + (gh - 11) / 2, 34); TYPE_IDS.forEach((d, j) => { const m = typeMult(t, [d]), X = gx + j * gw + 5, Y = gy + 9 + i * gh, sel = this.x === j && this.y === i; box(X, Y, gw - 1, gh - 1, sel ? '#d84830' : m > 1 ? '#4c7a48' : m < 1 ? '#7c3a34' : '#2a2630'); if (sel) box(X + 1, Y + 1, gw - 3, gh - 3, m > 1 ? '#4c7a48' : m < 1 ? '#7c3a34' : '#17151b'); if (m !== 1) textC(m > 1 ? '1.5' : '.5', X + gw / 2 - 1, Y + (gh - 13) / 2, '#ffffff', m > 1 ? '#286838' : '#883828'); zone(X, Y, gw, gh, () => { this.x = j; this.y = i; }, () => { this.x = j; this.y = i; }); }); });
      const a = TYPE_IDS[this.y], d = TYPE_IDS[this.x], m = typeMult(a, [d]), y = gy + 12 + gh * 10; const ls = wrap(`${TYPES[a].n} contra ${TYPES[d].n}: ×${m} · ${TYPE_INFO[a]}`, W - 26), n = Math.floor((H - 8 - y) / 12); (n > 1 ? ls.slice(0, n) : [`${TYPES[a].n} contra ${TYPES[d].n}: ×${m}`]).forEach((l, i) => text(l, 13, y + i * 12)); return;
    }
    const cw = Math.min(26, Math.floor((W - 22) / 12)), pan = 46, ch = Math.min(22, Math.floor((H - 48 - pan - 4) / 10)), gx = Math.round((W - cw * 12) / 2), gy = 45; win(gx - 6, 39, cw * 12 + 12, ch * 10 + 12);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) { const f = FAM_IDS[x], t = TYPE_IDS[y], v = G.dex[f + '_' + t] || 0, X = gx + x * cw, Y = gy + y * ch, sel = this.x === x && this.y === y; box(X, Y, cw - 1, ch - 1, sel ? '#d84830' : v ? mix(TYPES[t].c, '#141118', v > 1 ? .35 : .7) : '#2a2630'); if (sel) box(X + 1, Y + 1, cw - 3, ch - 3, '#40301e'); const s = Math.min(16, cw - 2, ch - 1); if (v) { let im = weaponSprite({ f, t: [t], st: 0 }, 16); if (v < 2) im = silhouette(im, '#585c6c'); cx.drawImage(im, Math.round(X + (cw - 1 - s) / 2), Math.round(Y + (ch - 1 - s) / 2), s, s); } else box(X + cw / 2 - 1, Y + ch / 2 - 1, 2, 2, '#a8a498'); zone(X, Y, cw, ch, () => { this.x = x; this.y = y; sfx('move'); }, () => { this.x = x; this.y = y; }); }
    const y = gy + ch * 10 + 8; if (y + 34 > H) return; win(5, y, W - 10, H - y - 3); const f = FAM_IDS[this.x], t = TYPE_IDS[this.y], v = G.dex[f + '_' + t] || 0; typeTag(t, 13, y + 6); text(fit(v ? `${FAM[f].st[0]} ${v > 1 ? '♥' : '(vista)'}` : '¿¿¿???', W - 71 - textW(`${dexCount(2)}/120 obtenidas`)), 54, y + 6); textR(`${dexCount(2)}/120 obtenidas`, W - 13, y + 6, '#686860', SH_D); if (H - y > 32) wrap(v ? FAM[f].rol : 'Aún no has visto esta forma.', W - 28).slice(0, Math.floor((H - y - 24) / 12)).forEach((l, i) => text(l, 13, y + 19 + i * 12, '#585850', SH_D));
  }
}

/* ---------- Mapa de Zaah y viaje entre yunques ---------- */
const REG = { aldea: [.5, .86, 'Aldea Yunque'], pradera: [.5, .6, 'Pradera del Filo'], bosque: [.17, .55, 'Bosque Esmeralda'], volcan: [.84, .55, 'Paso Volcánico'], ruinas: [.2, .19, 'Ruinas Heladas'], bastion: [.62, .2, 'Bastión'] };
const REG_LINK = [['aldea', 'pradera'], ['pradera', 'bosque'], ['pradera', 'volcan'], ['bosque', 'ruinas'], ['ruinas', 'bastion'], ['bastion', 'pradera', 'puerta_bastion']];
const regionOf = id => REG[id] ? id : EN[id] || 'aldea';
class MapScene {
  constructor(w, travel) { this.w = w; this.travel = travel; this.ids = Object.keys(REG); this.cur = this.ids.indexOf(regionOf(w.map.id)); }
  key(a) { if (a === 'b') { sfx('back'); return this.done(null); } if (a === 'a') return this.pick(this.cur); const d = DIRS[a]; if (!d) return; const o = REG[this.ids[this.cur]]; let b = -1, bs = 9; this.ids.forEach((id, i) => { if (i === this.cur) return; const r = REG[id], x = r[0] - o[0], y = (r[1] - o[1]) * .7, al = x * d[0] + y * d[1], sd = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (al > .06 && al + sd * 1.6 < bs) { bs = al + sd * 1.6; b = i; } }); if (b >= 0) { this.cur = b; sfx('move'); } }
  pick(i) { this.cur = i; if (!this.travel) return sfx('move'); const id = this.ids[i]; if (!G.flags['anvil_' + id] || id === regionOf(this.w.map.id)) return sfx('deny'); sfx('ok'); this.done(id); }
  draw(cx) {
    const W = View.W, H = View.H; menuBg(this.travel ? 'Viajar entre yunques' : 'Mapa de Zaah', '#3c6890'); backBtn(this); const mh = Math.min(H - (W > 300 ? 74 : 86), W * .72), x0 = 5, y0 = 20, mw = W - 10; win(x0, y0, mw, mh); const X = x0 + 5, Y = y0 + 5, w = mw - 10, h = mh - 10;
    cx.drawImage(this.paint(w, h), X, Y); cx.globalAlpha = .34; box(X, Y, w, h, '#1c1420'); cx.globalAlpha = 1; const at = id => [Math.round(X + REG[id][0] * w), Math.round(Y + REG[id][1] * h)];
    for (const [a, b, f] of REG_LINK) { if (f && !G.flags[f]) continue; const [ax, ay] = at(a), [bx, by] = at(b), n = Math.hypot(bx - ax, by - ay) / 5; for (let i = 1; i < n; i++) box(lerp(ax, bx, i / n), lerp(ay, by, i / n), 2, 2, '#b8402c'); }
    const here = regionOf(this.w.map.id); this.ids.forEach((id, i) => { const [x, y] = at(id), an = G.flags['anvil_' + id], s = i === this.cur; box(x - 5, y - 5, 11, 11, '#30202c'); box(x - 4, y - 4, 9, 9, an ? '#e0a848' : '#a89c88'); box(x - 2, y - 2, 5, 5, an ? '#c05828' : '#a09890'); if (s) { const p = 7 + Math.round(Math.sin(Clock.t / 160)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(x + a * p - (a > 0 ? 3 : 0), y + b * p, 4, 1, '#ffffff'); box(x + a * p, y + b * p - (b > 0 ? 3 : 0), 1, 4, '#ffffff'); } } if (id === here) cx.drawImage(charSprite(G.look, 'down', Math.floor(Clock.t / 300) % 2), x - 10, y - 26); zone(x - 18, y - 16, 36, 32, () => this.pick(i), () => this.cur = i); });
    const id = this.ids[this.cur], y = y0 + mh + 3; win(5, y, mw, H - y - 3); text(REG[id][2], 13, y + 6); const lv = WILD[id]?.lv; textR(CERRADA[id] && !G.flags[CERRADA[id]] ? 'Camino cerrado' : lv ? `Armas de Nv ${nivelDe(lv[0])} a ${nivelDe(lv[1])}` : 'Zona segura', W - 13, y + 6, '#686860', SH_D); const s = this.travel ? (id === here ? 'Ya estás aquí.' : G.flags['anvil_' + id] ? View.touch ? 'Toca otra vez para viajar aquí.' : `Pulsa ${teclaOk()} para viajar a este yunque.` : 'Aún no has activado el yunque de esta zona.') : `Objetivo: ${objective()}`; wrap(s, mw - 18).slice(0, Math.max(1, Math.floor((H - y - 24) / 12))).forEach((l, i) => text(l, 13, y + 19 + i * 12, '#a05828', SH_D));
  }
  paint(w, h) {
    return Tiles.get(`vmap${Object.keys(REG).length}_${w}_${h}`, w, h, c => {
      const S = { aldea: ['#a8d870', '#8cc458'], pradera: ['#98d460', '#7cc04c'], bosque: ['#48945c', '#347848'], volcan: ['#a06050', '#78443c'], ruinas: ['#e0f0fc', '#b8d4ec'], bastion: ['#c8b8c8', '#a494ac'], puerto: ['#c8c48c', '#a4a470'], canon: ['#d89860', '#b87448'], cumbre: ['#8884b0', '#6c6890'], umbria: ['#5c5478', '#48405f'], ciudad: ['#98705c', '#785444'], primera: ['#54404c', '#3e2e3a'] };
      const isl = (x, y) => { const n = hash2(Math.floor(x / 9), Math.floor(y / 9), 3) * .05 + Math.sin(x / 15) * .015 + Math.cos(y / 12) * .015, dx = (x / w - .5) / .53, dy = (y / h - .52) / .52; return dx ** 4 + dy ** 4 + n < .96; };
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { if (!isl(x, y)) { px(c, x, y, 2, 2, isl(x, y - 6) ? '#8cd0f4' : (x + y * 3) % 38 < 5 && y % 8 === 0 ? '#80c0f0' : '#5898e0'); continue; } if (!isl(x, y + 4)) { px(c, x, y, 2, 2, '#f0dca0'); continue; } let b = null, bd = 9; for (const id in REG) { const d = Math.hypot(x / w - REG[id][0], (y / h - REG[id][1]) * .8) + (hash2(x >> 2, y >> 2, 8) - .5) * .07; if (d < bd) { bd = d; b = id; } } px(c, x, y, 2, 2, S[b][hash2(x >> 1, y >> 1, 6) > .7 ? 1 : 0]); }
      const R = mulberry(12); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h; if (!isl(x, y + 5)) continue; let b = null, bd = 9; for (const id in REG) { const d = Math.hypot(x / w - REG[id][0], (y / h - REG[id][1]) * .8); if (d < bd) { bd = d; b = id; } } if (bd < .06) continue; const X = x | 0, Y = y | 0; if (b === 'bosque' || (b === 'pradera' && i % 4 === 0)) { px(c, X, Y, 5, 4, '#2c6440'); px(c, X + 1, Y - 2, 3, 3, '#58a868'); } else if (b === 'volcan') { for (let k = 0; k < 6; k++) px(c, X - k, Y + k - 4, k * 2 + 1, 1, k < 2 ? '#f88840' : '#5c3434'); } else if (b === 'ruinas') { for (let k = 0; k < 6; k++) px(c, X - k, Y + k - 4, k * 2 + 1, 1, k < 3 ? '#ffffff' : '#7c9cc4'); } }
      const [rx, ry] = [w * REG.pradera[0] + 26, h * .1]; for (let y = ry; y < h * .8; y += 2) px(c, rx + Math.sin(y / 14) * 5, y, 3, 2, '#68b0f0'); const [bx, by] = [w * REG.bastion[0], h * REG.bastion[1]]; px(c, bx + 12, by - 12, 18, 14, '#544e6c'); px(c, bx + 13, by - 11, 16, 12, '#b4b0c0'); px(c, bx + 10, by - 17, 6, 18, '#84809c'); px(c, bx + 26, by - 17, 6, 18, '#84809c'); px(c, bx + 10, by - 20, 6, 3, '#a82c48'); px(c, bx + 26, by - 20, 6, 3, '#a82c48');
    });
  }
}

/* ---------- Ficha del Portador ---------- */
class CardScene {
  key(a) { if (a === 'b') { sfx('back'); this.done(); } else if (a === 'a') { sfx('ok'); run(new HazanasScene()); } }
  tap() { this.key('b'); }
  draw(cx) {
    const W = View.W, H = View.H; menuBg('Ficha del Portador', '#6c5498'); backBtn(this); buttonT(W - 138, 1, 76, 16, 'Hazañas', false, { c: '#a07830' }, teclaOk()); zone(W - 140, 0, 80, 20, () => this.key('a')); const w = Math.min(W - 10, 320), h = Math.min(H - 24, 190), x = (W - w) / 2, y = 20 + (H - 24 - h) / 2; win(x, y, w, h); const s = Math.min(96, h - 60); box(x + 9, y + 9, s, s, '#2c3040'); for (let i = 0; i < s; i += 8) box(x + 9, y + 9 + i, s, 4, '#262a38'); cx.drawImage(bigPerson(G.look, 'front', s), x + 9, y + 9);
    const X = x + s + 18, R = x + w - 12; text(G.name, X, y + 10, INK, SH_D); box(X, y + 23, R - X, 1, '#c9a24a');[['Oro', G.gold], ['Tiempo', fmtTime(G.time)], ['Pasos', G.steps], ['Domadas', G.count.caught], ['Forjadas', G.count.forged], ['Evoluciones', G.count.evo], ['Códice', `${dexCount(2)}/120`]].forEach(([n, v], i) => { const yy = y + 27 + i * Math.min(13, (h - 78) / 7); text(n, X, yy, '#686860', SH_D); textR(v, R, yy); });
    const ey = y + h - 42; box(x + 9, ey - 3, w - 18, 1, '#c9a24a'); TYPE_IDS.forEach((t, i) => { const cw = (w - 18) / 10; cx.drawImage(orbeIcon(t, !!G.orbes[t]), Math.round(x + 9 + cw * (i + .5) - 12), ey); }); textC(`${emblems()} de 10 orbes`, x + w / 2, ey + 25, '#a08860', SH_D);
  }
}
/* Orbe de un elemento; apagado si todavía no es tuyo */
const orbeIcon = (t, on = true) => Tiles.fino('orbe' + t + on, 24, 24, P => { const R = on ? TYPES[t].r : ['#5c5864', '#48444f', '#36323c', '#26232b', '#18161c']; P.bola(24, 24, on ? 18 : 15, on ? 18 : 15, [R[0], R[1], R[2], R[3], R[4] || R[3]], { cel: 5, tex: .1, rough: 0, lob: 0, s: 3 }); if (on) { P.area(16, 12, 10, 8, (x, y) => Math.hypot((x - 21) / 5, (y - 16) / 3.4) < 1 ? '#ffffff' : 0); P.area(14, 26, 20, 9, (x, y) => Math.abs(y - 30 - Math.sin(x / 3) * 2) < 1 ? R[0] : 0); } });

/* ---------- Opciones ---------- */
class OptionsScene {
  constructor() { this.mk(); }
  mk() {
    const L_ = [{ n: 'Música', k: 'm', d: 'Volumen de la música.' }, { n: 'Efectos', k: 's', d: 'Volumen de golpes, pasos y avisos.' }, { n: 'Audio', k: 'on', d: LUGAR === 'pc' ? 'Apaga todo el sonido. Es lo mismo que la bocina o la tecla M.' : 'Apaga todo el sonido. Es lo mismo que la bocina.' }, ...(Scenes.some(s => s instanceof WorldScene) ? [{ n: 'Dificultad', k: 'dif', get d() { return DIFIC[G.dif].d; } }] : []), { n: 'Golpes a tiempo', k: 'tino', get d() { return ['Sin aros: siempre cuentan como un buen golpe y una buena defensa.', 'Presiona cuando el aro se cierre. Fallar no te castiga.', 'El aro te da más tiempo para acertar.'][OPTS.tino]; } }, { n: 'Combate rápido', k: 'fast', d: 'Cuánto duran los textos y ataques del combate. En Máximo van casi al triple.' }, { n: 'Correr siempre', k: 'run', d: 'Corres sin mantener nada. Si mantienes correr, caminas.' }, { n: 'Menos movimiento', k: 'calm', d: 'Quita los temblores de pantalla y los destellos.' }];
    if (View.touch && navigator.vibrate || Input.padOn) L_.push({ n: 'Vibración', k: 'vib', d: 'Vibra cuando golpean a tus armas o rompes una roca.' });
    if (Full.can) L_.push({ n: 'Pantalla completa', k: 'full', d: LUGAR === 'pc' ? 'Quita las barras del navegador. También con la tecla F.' : 'Quita las barras del navegador.' });
    L_.push({ n: 'Partida y copias', k: 'copia', d: 'Llévala a otro aparato en un archivo o vuelve a una copia.' }, { n: 'Cuenta de Velcore', k: 'cuenta', d: 'La misma de Duck Heist. Tu partida te sigue a cualquier aparato.' });
    if (App.can) L_.push({ n: 'Instalar el juego', k: 'inst', d: 'Queda como una app, a pantalla completa y sin necesitar internet.' }); if (Nueva.app) L_.push({ n: 'Actualizar la app', k: 'app', d: `Ya salió la versión ${Nueva.app.nombre}. Se instala encima de la que tienes.` }); else if (Nueva.v) L_.push({ n: 'Actualizar el juego', k: 'nueva', d: 'Ya hay una versión nueva. Se guarda la partida y se abre.' });
    this.list = new List({ items: L_, cur: this.list?.cur || 0, onPick: it => this.ch(it, 1, true), onBack: () => this.done(), render: (it, x, y, w, h, sel) => {
      if (sel) { box(x, y, w, h, '#40301e'); cursor(x + 3, y + (h - 11) / 2); } const ty = y + (h - 11) / 2; text(it.n, x + 12, ty);
      if (it.k === 'm' || it.k === 's') { const v = Math.round(AudioSys.vol[it.k] * 10); for (let i = 0; i < 10; i++) box(x + w - 86 + i * 8, y + h / 2 + 4 - i * .7 - 2, 6, 3 + i * .7, i < v ? '#e08030' : '#34291f'); return; }
      const v = { on: AudioSys.on, full: Full.on, dif: DIFIC[G.dif].n, tino: ATIEMPO[OPTS.tino], fast: DURACION[OPTS.fast] }[it.k] ?? OPTS[it.k], s = Nube.session(); textR(it.k === 'cuenta' ? s ? fit(s.username || 'Abierta', 90) : 'Entrar' : typeof v === 'boolean' ? v ? 'Sí' : 'No' : v || '►', x + w - 8, ty, '#a05020', SH_D);
    } });
  }
  async ch(it, d, wrap_) {
    const k = it.k; if (k === 'm' || k === 's') { const v = { ...AudioSys.vol }; let n = Math.round(v[k] * 10) + d; if (n > 10) n = wrap_ ? 0 : 10; v[k] = clamp(n, 0, 10) / 10; AudioSys.setVol(v.m, v.s); } else if (k === 'on') AudioSys.setOn(!AudioSys.on); else if (k === 'dif') G.dif = (G.dif + d + 3) % 3; else if (k === 'fast' || k === 'tino') OPTS[k] = (OPTS[k] + d + 3) % 3; else if (k in OPTS) { OPTS[k] = !OPTS[k]; if (k === 'vib') buzz(60); }
    else { if (!wrap_) return; if (k === 'full') return Full.toggle(); if (k === 'inst') return App.install(); if (k === 'app') return Nueva.pide(); if (k === 'nueva') { saveGame(true); return Nueva.go(); } if ((k === 'copia' ? await run(new CopiesScene()) : await Nube.menu()) === 'quit') return this.done('quit'); return this.mk(); }
    saveOpts(); sfx('move');
  }
  key(a) { if (a === 'left' || a === 'right') return this.ch(this.list.items[this.list.cur], a === 'left' ? -1 : 1); this.list.key(a); }
  draw() {
    menuBg('Opciones', '#5c6880'); textR(`Versión ${NUMERO}`, View.W - 60, 2, GOLD, '#181c28'); backBtn(this); const n = this.list.items.length, w = Math.min(View.W - 10, 320), x = (View.W - w) / 2, rh = 20, vis = Math.min(n, Math.floor((View.H - 24 - 60) / rh)), y = 24 + rh * vis + 19; win(x, 22, w, rh * vis + 14); this.list.rh = rh; this.list.draw(x + 7, 29, w - 14, rh * vis);
    win(x, y, w, 42); wrap(this.list.items[this.list.cur]?.d || '', w - 20).slice(0, 2).forEach((l, i) => text(l, x + 10, y + 8 + i * 12)); if (y + 82 < View.H) (View.touch ? ['Mantén B para correr.', 'Toca el suelo para caminar hasta ahí.'] : ['Flechas o WASD: moverse. Shift: correr.', 'Z, Enter o Espacio: aceptar. X o Esc: menú.']).forEach((s, i) => wrap(s, w).forEach((l, j) => textC(l, View.W / 2, y + 50 + i * 13 + j * 12, '#ffffff', SH_L)));
  }
}
