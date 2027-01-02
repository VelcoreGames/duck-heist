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
const OPTS = { fast: 0, tino: 1, run: false, on: true, m: .5, s: .7, a: .6, vib: true, lleno: true, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
let G = null;
const newState = () => ({
  v: 1, manos: 2, vida: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: 'Aldebaran', look: { skin: 1, style: 6, hair: 3, tunic: 1, cape: 0 }, arsenal: [], box: [], bag: { sello_b: 5, kit: 3 }, gold: 500,
  flags: {}, hist: 2, orbes: {}, map: 'herreria', x: 6, y: 6, dir: 'up', steps: 0, repel: 0, time: 0, last: { map: 'herreria', x: 5, y: 5 },
  vein: {}, dex: {}, leyes: {}, plus: 0, base: 0, count: { doble: 0, caught: 0, evo: 0, forged: 0, won: 0, perf: 0, reac: 0, duo: 0 }, dif: 1, haz: {}, duelo: { dia: '', racha: 0, mejor: 0, ganados: 0 }, reto: { dia: '', racha: 0, mejor: 0, ganados: 0, estrellas: 0, hoy: {} }, clanes: { p: {}, u: {}, r: {}, m: 0, g: {}, q: {}, d: {}, f: [] }, torre: { piso: 0, max: 0, va: null, aura: 0 }, opts: OPTS
});
G = newState();

function loadOpts() { try { const o = JSON.parse(Store.get(OPT_KEY) || '{}'); if (typeof o.fast === 'boolean') o.fast = +o.fast; for (const k in OPTS) if (typeof o[k] === typeof OPTS[k]) OPTS[k] = o[k]; } catch (e) { /* opciones ilegibles: se usan las iniciales */ } AudioSys.setVol(OPTS.m, OPTS.s, OPTS.a); AudioSys.setOn(OPTS.on); }
function saveOpts() { OPTS.on = AudioSys.on; OPTS.m = AudioSys.vol.m; OPTS.s = AudioSys.vol.s; OPTS.a = AudioSys.vol.a; Store.set(OPT_KEY, JSON.stringify(OPTS)); }

const packSave = () => JSON.stringify({ ...G, opts: undefined, at: Date.now() });
const goodWeapon = w => w && FAM[w.f] && Array.isArray(w.t) && w.t.length && w.t.every(t => TYPES[t]) && w.lv >= 1 && Array.isArray(w.iv) && (!w.ley || LEY[w.ley]) && Array.isArray(w.mv) && w.mv.every(m => MOVES[m.id]);
function readSave(txt = Store.get(SAVE_KEY)) {         // devuelve una partida válida o null
  if (!txt) return null;
  try {
    const d = JSON.parse(txt), b = newState(); if (!d || d.v !== 1 || !Array.isArray(d.arsenal)) return null;
    const s = { ...b, ...d, look: { ...b.look, ...d.look }, count: { ...b.count, ...d.count }, duelo: { ...b.duelo, ...d.duelo }, reto: { ...b.reto, ...d.reto }, clanes: { ...b.clanes, ...d.clanes }, torre: { ...b.torre, ...d.torre }, id: d.id || 'antes-' + d.name, name: d.name === 'Aren' ? 'Aldebaran' : d.name, opts: OPTS };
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

/* ---------- Menú de pausa: nueve placas con su ícono ---------- */
const PAUSA = [['Arsenal', '#3f7a60', 'arsenal'], ['Mochila', '#9c6a34', 'mochila'], ['Códice', '#8c3c50', 'codice'], ['Mapa', '#466a9c', 'mapa'], ['Misiones', '#a05434', 'misiones'], ['Clanes', '#96382c', 'clanes'], ['Portador', '#6c5498', 'portador'], ['Hazañas', '#94702c', 'hazanas'], ['Reto', '#7c3450', 'reto'], ['Guardar', '#3e7a50', 'guardar'], ['Opciones', '#5c687c', 'opciones'], ['Salir', '#8c4038', 'salir']];
class PauseScene {
  constructor(world) {
    this.w = world; this.overlay = true; this.list = new List({ items: PAUSA.map(([n, c, ic]) => ({ n, c, ic })), cols: 3, cur: PauseScene.last || 0, onMove: i => PauseScene.last = i, onPick: (it, i) => { PauseScene.last = i; this.pick(it.ic); }, onBack: () => this.done(), render: (it, x, y, w, h, sel) => {
      const av = it.ic === 'misiones' ? Misiones.lista().some(m => m.lista) : it.ic === 'reto' && avisoReto(G), al = h > 41; button(x + 1, y + 1, w - 2, h - 3, '', sel, { c: it.c }); icono(it.ic === 'reto' ? 'juego' : it.ic, x + w / 2 - (al ? 12 : 8), y + (al ? 1 : h < 31 ? 0 : 3) - (sel && !calmo() ? Math.abs(Math.sin(Clock.t / 220)) * 1.5 : 0), al ? 24 : 16); textC(fit(it.n, w - 6), x + w / 2, y + h - (h < 31 ? 14 : 15), sel ? '#fff8e0' : '#e4d8c0', '#07060a');
      if (av) { box(x + w - 15, y + 4, 9, 11, '#07060a'); box(x + w - 14, y + 5, 7, 9, '#e0a030'); textC('!', x + w - 10.5, y + 4, '#241208', null); }
    } });
  }
  /* n: nombre del dibujo, igual en todos los idiomas */
  async pick(n) {
    const S = { arsenal: () => new ArsenalScene(), mochila: () => new BagScene(), codice: () => new CodexScene(), mapa: () => new MapScene(this.w), misiones: () => new QuestScene(), clanes: () => new ClanesScene(), hazanas: () => new HazanasScene(), portador: () => new CardScene() }[n]; if (S) await run(S());
    if (n === 'reto') { if (puedeReto(G)) return this.reto(); await say('Brasa todavía no abre la arena. Habla con ella en la herrería.'); } if (n === 'guardar') { const ok = saveGame(true); sfx(ok ? 'item' : 'deny'); await say(ok ? `${G.name} guardó la aventura.` : 'Este navegador no permite guardar. La partida seguirá solo mientras la página esté abierta.'); }
    if (n === 'opciones' && await run(new OptionsScene()) === 'quit') return this.done('quit'); if (n === 'salir') { const c = await choose('¿Volver a la pantalla de título?', ['Guardar y salir', 'Salir sin guardar', 'Seguir jugando']); if (c === 0) saveGame(true); if (c === 0 || c === 1) { this.quit = true; this.done('quit'); } }
  }
  key(a) { if (a === 'menu') { sfx('back'); return this.done(); } this.list.key(a); }
  tap() { sfx('back'); this.done(); }
  draw(cx) {
    const W = View.W, H = View.H, por = View.portrait, TW = View.cv.width / View.k, oh = 37, hero = por ? 92 : H - 22 - oh - 4, lw = por ? W - 10 : clamp(Math.round(W * .41), 104, 158), gx = por ? 5 : lw + 8, gy = por ? 20 + hero + 2 : 20, gw = W - gx - 5, gh = por ? Math.min(150, H - gy - oh - 6) : hero;
    cx.globalAlpha = .58; box(-View.ox, 0, TW, H, '#0a0810'); cx.globalAlpha = 1; cx.save(); cx.translate(-View.ox, 0); cabeza('', '#3a2c34', null, TW); cx.restore(); text('Pausa', 9, 2, '#fff4dc', '#07060a'); text(`· ${REG[regionOf(this.w.map.id)][2]}`, 12 + textW('Pausa'), 2, '#c8a868', '#07060a');
    win(gx, gy, gw, gh, 'forja'); zone(gx, gy, gw, gh, () => { }); this.list.rh = Math.floor((gh - 12) / 4); this.list.draw(gx + 6, gy + 6, gw - 12, this.list.rh * 4);
    /* el portador: retrato, vida, oro y lo que empuña */
    win(5, 20, lw, hero); zone(5, 20, lw, hero, () => { }); const s = por ? 64 : Math.min(W > 350 ? 68 : 58, hero - 48), nx = 5 + 7; nicho(nx, 27, s, s, mix(TUNICS[G.look.tunic][1], '#241820', .55), '#0e0b12'); cx.save(); cx.beginPath(); cx.rect(nx + 1, 28, s - 2, s - 2); cx.clip(); cx.drawImage(bigPerson(G.look, 'front', Math.round(s * 1.16)), Math.round(nx - s * .08), 29); cx.restore();
    const tx = nx + s + 6, tw = 5 + lw - tx - 7; text(fit(G.name, tw), tx, 27, INK, SH_D); icono('mercado', tx - 2, 39, 16); text(fit(String(G.gold), tw - 15), tx + 15, 42, GOLD, SH_D); text(fit(`${emblems()} orbes`, tw), tx, 57, '#b8a890', SH_D); text(fit(fmtTime(G.time), tw), tx, 69, '#b8a890', SH_D);
    const vy = 27 + s + 6; text('Vida', nx, vy - 3, '#b8a890', SH_D); hpBar(nx + 26, vy, lw - 41, G.vida, false); const ay = vy + 7, ah = 20 + hero - ay - 6, aw = Math.floor((lw - 14) / 5); G.arsenal.forEach((a, i) => { const z = Math.min(24, ah); if (z > 13) cx.drawImage(weaponSprite(a, 24), nx + i * aw + Math.round((aw - z) / 2), ay + Math.round((ah - z) / 2), z, z); });
    /* objetivo */
    const oy = H - oh - 2, ow = W - 10, ox = Nueva.v ? 126 : 5; win(ox, oy, ow - (ox - 5), oh, 'noche'); const ic = ow - (ox - 5) > 170 ? 24 : 0; if (ic) icono('misiones', ox + 7, oy + oh / 2 - 12); const X = ox + 9 + (ic ? 28 : 0), l = wrap(`Objetivo: ${objective()}`, ox + ow - (ox - 5) - 8 - X), n = Math.floor((oh - 11) / 12), y0 = oy + Math.round((oh - Math.min(n, l.length) * 12) / 2) - 1; l.slice(0, n).forEach((s, i) => { s = i === n - 1 && l.length > n ? fit(s + ' …', 999) : s; if (!i) { text('Objetivo:', X, y0, GOLD, SH_D); text(s.slice('Objetivo:'.length), X + textW('Objetivo:') + 1, y0, INK, SH_D); } else text(s, X, y0 + i * 12, INK, SH_D); });
    if (Nueva.v) { button(5, oy + Math.round((oh - 18) / 2), 116, 18, 'Actualizar el juego', false, { c: '#3c8c54' }); zone(3, oy + Math.round((oh - 26) / 2), 120, 26, () => { saveGame(true); Nueva.go(); }); }
    backBtn({ key: () => this.tap() });
  }
  async reto() { if (this.lock) return; this.lock = true; const w = this.w; this.done(); await wait(30); if (!w.busy) w.event(() => abreReto(w)); }
}

/* ---------- Códice: formas descubiertas y tabla de tipos ---------- */
class CodexScene {
  constructor() { const a = G.arsenal[0]; this.tab = 0; this.x = a ? Math.max(0, FAM_IDS.indexOf(a.f)) : 0; this.y = a ? Math.max(0, TYPE_IDS.indexOf(a.t[0])) : 0; }
  key(a) { if (a === 'b') { sfx('back'); return this.done(); } if (a === 'a') { sfx('move'); this.tab = (this.tab + 1) % 5; if (this.tab === 1) this.x = Math.min(this.x, 9); return; } if (this.tab === 4) { const c = View.W > 300 ? 6 : 4, n = (this.ly || 0) + ({ left: -1, right: 1, up: -c, down: c }[a] || 0); if (n >= 0 && n < LEY_IDS.length && n !== (this.ly || 0)) { this.ly = n; sfx('move'); } return; } if (this.tab > 1) { if (a === 'left' || a === 'right') { this.tab = (this.tab + (a === 'left' ? 4 : 1)) % 5; sfx('move'); } return; } const d = DIRS[a]; if (!d) return; sfx('move'); if (!this.tab) { const c = 6, q = this.x + d[0] + d[1] * c; if (d[0] ? Math.floor(q / c) !== Math.floor(this.x / c) || q < 0 : q < 0 || q > 11) this.y = (this.y + (d[0] || d[1]) + 10) % 10; this.x = d[0] ? Math.floor(this.x / c) * c + (this.x % c + d[0] + c) % c : (q + 12) % 12; return; } const nx = 10; this.x = (this.x + d[0] + nx) % nx; this.y = (this.y + d[1] + 10) % 10; }
  draw(cx) {
    const W = View.W, H = View.H; menuBg('Códice de Ánima', '#884868', 'codice'); backBtn(this); pestanas(5, 20, W - 10, W < 270 ? ['Forma', 'Tipo', 'Arma', 'Reac.', 'Mito'] : ['Formas', 'Elementos', 'Familias', 'Reacción', 'Leyendas'], this.tab, i => { this.tab = i; if (i === 1) this.x = Math.min(this.x, 9); });
    if (this.tab === 4) return paginaLeyes(this, cx, W, H);
    if (this.tab === 3) {
      win(5, 38, W - 10, H - 42); const ks = Object.keys(REACCION), rh = Math.min(22, Math.floor((H - 92) / ks.length)); wrap('Si el rival sufre un estado, cierto elemento lo revienta: pegas 35% más y el estado se gasta. El botón del ataque parpadea cuando se puede.', W - 30).slice(0, 3).forEach((l, i) => text(l, 13, 45 + i * 12, '#d89860', SH_D));
      ks.forEach((k, i) => { const y = 86 + i * rh; text(STATUS[k].n, 13, y, STATUS[k].c, SH_D); text('+', Math.round(W * .32), y); typeTag(REACCION[k][0], Math.round(W * .32) + 14, y); text(`= ${REACCION[k][1]}`, Math.round(W * .32) + 60, y); }); return;
    }
    if (this.tab === 2) {
      win(5, 38, W - 10, H - 42); const TR = [['Filo Rápido', 'Impacto Pesado'], ['Impacto Pesado', 'Asta y Defensa'], ['Asta y Defensa', 'Filo Rápido']]; let y = 45; text(fit('Le gana a: ×1.25 de daño. Al revés: ×0.8', W - 30), 13, y, GOLD, SH_D); y += 14;
      TR.forEach(([a, b], i) => { const cw = (W - 26) / 3, X = Math.round(13 + i * cw), ta = W < 300 ? a.split(' ')[1] === 'Rápido' ? 'Filo R.' : a.split(' ')[0] : a, tb = W < 300 ? b.split(' ')[1] === 'Rápido' ? 'Filo R.' : b.split(' ')[0] : b; nicho(X, y, cw - 4, 27, ['#5c3a24', '#4c2c2c', '#2c3c4c'][i]); textC(fit(ta, cw - 10), X + (cw - 4) / 2, y + 2, '#ffe8c0', SH_D); textC(fit('► ' + tb, cw - 8), X + (cw - 4) / 2, y + 13, '#c8b8a8', SH_D); }); y += 31; raya(12, y - 1, W - 24);
      const col = W < 250 ? 1 : 3, cw = (W - 24) / col, fh = Math.min(26, Math.floor((H - 7 - y) / Math.ceil(12 / col))); FAM_IDS.forEach((f, i) => { const X = Math.round(13 + (i % col) * cw), Y = y + Math.floor(i / col) * fh, c = FAM[f].cls; cx.drawImage(weaponSprite({ f, t: ['forja'], st: 1 }, 16), X, Y + Math.round((fh - 16) / 2)); const t2 = fh > 21; text(fit(FAM[f].n, cw - 22), X + 20, Y + Math.round((fh - (t2 ? 22 : 12)) / 2)); if (t2) text(fit(c, cw - 22), X + 20, Y + Math.round((fh - 22) / 2) + 11, '#b89068', SH_D); }); return;
    }
    if (this.tab === 1) {
      const lab = 46, gx = 6 + lab, gw = Math.floor((W - 18 - lab) / 10), gh = Math.min(20, Math.floor((H - 69) / 10)), gy = 52; win(5, 38, W - 10, H - 42); text('Ataca', 13, 41, '#b8a890', SH_D); TYPE_IDS.forEach((t, i) => { const X = gx + i * gw; box(X, 44, gw - 1, 6, '#07060a'); box(X + 1, 45, gw - 3, 4, TYPES[t].r[this.x === i ? 1 : 2]); box(X + 1, 45, gw - 3, 1, TYPES[t].r[0]); typeTag(t, 12, gy + i * gh + Math.floor((gh - 11) / 2), 38);
        TYPE_IDS.forEach((d, j) => { const m = typeMult(t, [d]), X = gx + j * gw, Y = gy + i * gh, sel = this.x === j && this.y === i, c = m > 1 ? ['#4c8048', '#2c5030'] : m < 1 ? ['#84402e', '#50241e'] : this.x === j || this.y === i ? ['#3c3438', '#2c262c'] : ['#2a2630', '#1c1922']; if (sel) brasa(X, Y, gw - 1, gh - 1); nicho(X, Y, gw - 1, gh - 1, ...c); if (m !== 1) textC(m > 1 ? '1.5' : '.5', X + gw / 2, Y + Math.floor((gh - 13) / 2), '#ffffff', '#0c0a0e'); zone(X, Y, gw, gh, () => { this.x = j; this.y = i; }, () => { this.x = j; this.y = i; }); }); });
      const a = TYPE_IDS[this.y], d = TYPE_IDS[this.x], m = typeMult(a, [d]), y = gy + gh * 10 + 1, n = Math.floor((H - 7 - y) / 12), t0 = `${TYPES[a].n} contra ${TYPES[d].n}: ${m > 1 ? 'pega de más, ×1.5' : m < 1 ? 'pega de menos, ×0.5' : 'daño normal'}`, ls = wrap(`${t0}. ${TYPE_INFO[a]}`, W - 26); (ls.length <= n ? ls : [t0]).forEach((l, i) => text(l, 13, y + i * 12, '#ffe0b0', SH_D)); return;
    }
    /* Formas: arriba se elige el elemento; abajo, sus doce armas en grande */
    const t = TYPE_IDS[this.y], pan = 46, ow = (W - 24) / 10, gy = 64, col = 6, cw = Math.floor((W - 22) / col), ch = Math.min(54, Math.floor((H - pan - gy - 9) / 2)), gx = Math.round((W - cw * col) / 2); win(5, 38, W - 10, gy - 38 + ch * 2 + 7);
    TYPE_IDS.forEach((e, i) => { const X = Math.round(12 + i * ow), on = i === this.y, n = FAM_IDS.filter(f => G.dex[f + '_' + e] > 1).length, zw = Math.floor(ow) - 1; if (on) brasa(X, 44, zw, 18); nicho(X, 44, zw, 18, on ? mix(TYPES[e].r[2], '#1a1418', .2) : mix(TYPES[e].r[3], '#141018', .5), on ? mix(TYPES[e].r[3], '#141018', .5) : '#100e14'); if (zw > 26) { box(X + 4, 50, 5, 6, '#07060a'); box(X + 5, 50, 3, 5, TYPES[e].r[1]); textC(n, X + zw / 2 + 4, 47, on ? '#fff4dc' : '#b8a890', SH_D); } else textC(n, X + zw / 2, 47, on ? '#fff4dc' : '#b8a890', SH_D); zone(X, 40, zw + 1, 24, () => { this.y = i; sfx('move'); }); });
    FAM_IDS.forEach((f, i) => { const v = G.dex[f + '_' + t] || 0, X = gx + (i % col) * cw, Y = gy + 2 + Math.floor(i / col) * ch, sel = this.x === i; celda(X, Y, cw - 2, ch - 2, sel, v > 1 ? mix(TYPES[t].r[3], '#1a1418', .3) : '#26222c'); const s = ch > 40 ? 40 : 32; if (v) { let im = weaponSprite({ f, t: [t], st: 0 }, s); if (v < 2) im = silhouette(im, '#6c6878'); cx.drawImage(im, Math.round(X + (cw - 2 - s) / 2), Math.round(Y + (ch - 2 - s) / 2), s, s); } else textC('?', X + cw / 2 - 1, Y + (ch - 13) / 2, '#68606c', SH_D); zone(X, Y, cw, ch, () => { this.x = i; sfx('move'); }, () => { this.x = i; }); });
    const y = gy + ch * 2 + 8, f = FAM_IDS[this.x], v = G.dex[f + '_' + t] || 0, tot = `${dexCount(2)}/120 obtenidas`; win(5, y, W - 10, H - y - 3, 'noche'); typeTag(t, 13, y + 7, 38); text(fit(v ? `${FAM[f].st[0]} ${v > 1 ? '♥' : '(vista)'}` : '¿¿¿???', W - 76 - textW(tot)), 56, y + 6, '#fff4dc', SH_D); textR(tot, W - 13, y + 6, '#c8a868', SH_D); wrap(v ? FAM[f].rol : 'Aún no has visto esta forma.', W - 28).slice(0, Math.max(1, Math.floor((H - y - 20) / 12))).forEach((l, i) => text(l, 13, y + 18 + i * 11, '#b8b0a8', SH_D));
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
    const W = View.W, H = View.H; menuBg(this.travel ? 'Viajar entre yunques' : 'Mapa de Zaah', '#3c6890', 'mapa'); backBtn(this); const mh = Math.min(H - (W > 300 ? 74 : 86), W * .72), x0 = 5, y0 = 20, mw = W - 10; win(x0, y0, mw, mh); const X = x0 + 5, Y = y0 + 5, w = mw - 10, h = mh - 10;
    cx.drawImage(this.paint(w, h), X, Y); const at = id => [Math.round(X + REG[id][0] * w), Math.round(Y + REG[id][1] * h)];
    for (const [a, b, f] of REG_LINK) { if (f && !G.flags[f]) continue; const [ax, ay] = at(a), [bx, by] = at(b), n = Math.hypot(bx - ax, by - ay) / 5; for (let i = 1; i < n; i++) { const qx = Math.round(lerp(ax, bx, i / n)), qy = Math.round(lerp(ay, by, i / n)); box(qx - .5, qy, 3, 3, '#0c080c'); box(qx, qy, 2, 2, '#f0a040'); } }
    const here = regionOf(this.w.map.id); this.ids.forEach((id, i) => { const [x, y] = at(id), an = G.flags['anvil_' + id], s = i === this.cur; cx.drawImage(this.marca(!!an), x - 8, y - 8); if (s) { const p = 7 + Math.round(Math.sin(Clock.t / 160)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(x + a * p - (a > 0 ? 3 : 0), y + b * p, 4, 1, '#ffffff'); box(x + a * p, y + b * p - (b > 0 ? 3 : 0), 1, 4, '#ffffff'); } } if (id === here) cx.drawImage(charSprite(G.look, 'down', Math.floor(Clock.t / 300) % 2), x - 10, y - 26); zone(x - 18, y - 16, 36, 32, () => this.pick(i), () => this.cur = i); });
    const id = this.ids[this.cur], y = y0 + mh + 3; win(5, y, mw, H - y - 3); text(REG[id][2], 13, y + 6); const lv = WILD[id]?.lv; textR(CERRADA[id] && !G.flags[CERRADA[id]] ? 'Camino cerrado' : lv ? `Armas de Nv ${nivelDe(lv[0])} a ${nivelDe(lv[1])}` : 'Zona segura', W - 13, y + 6, '#b0a490', SH_D); const s = this.travel ? (id === here ? 'Ya estás aquí.' : G.flags['anvil_' + id] ? View.touch ? 'Toca otra vez para viajar aquí.' : `Pulsa ${teclaOk()} para viajar a este yunque.` : 'Aún no has activado el yunque de esta zona.') : `Objetivo: ${objective()}`; wrap(s, mw - 18).slice(0, Math.max(1, Math.floor((H - y - 24) / 12))).forEach((l, i) => text(l, 13, y + 19 + i * 12, '#d89860', SH_D));
  }
  /* señal de una zona: brasero encendido si ya se activó su yunque */
  marca(on) { return Tiles.fino('marca' + on, 16, 16, P => { const M = on ? ['#fff0b0', '#f8b040', '#d06020', '#70281a'] : ['#b8b4b8', '#84808c', '#54505c', '#2c2a34']; P.area(0, 0, 32, 32, (i, j) => { const d = Math.hypot(i - 15.5, j - 15.5), z = (15.5 - i) + (15.5 - j); return d > 11.5 ? 0 : d > 10 ? '#08060a' : d > 7 ? z > 5 ? BRONCE[0] : z > -5 ? BRONCE[1] : BRONCE[3] : d > 5.6 ? '#08060a' : M[d < 1.8 ? 0 : d < 3.4 ? 1 : z > -3 ? 2 : 3]; }); }); }
  /* relieve de Zaah visto desde arriba: montes, copas, hielo y lava con la luz de la izquierda */
  paint(w, h) {
    return Tiles.fino(`vmap2${Object.keys(REG).length}_${w}_${h}`, w, h, (P) => {
      const N = P.w, M = P.h, S = { aldea: ['#98a468', '#6c7c48', '#485630', '#2c3622'], pradera: ['#8ca05c', '#5f7a40', '#40582e', '#283a22'], bosque: ['#5c8c5c', '#386448', '#244834', '#152c24'], volcan: ['#8c6058', '#5c3c3c', '#3c282c', '#22181e'], ruinas: ['#f0f4f8', '#b0c0d0', '#7c8ca8', '#4c5874'], bastion: ['#b0a4a8', '#7c7480', '#544e5c', '#342f3c'], puerto: ['#b0a478', '#80785a', '#565442', '#34352f'], canon: ['#cc9460', '#98643e', '#6a4230', '#402824'], cumbre: ['#b0acc8', '#767298', '#4c4a6c', '#2c2c46'], umbria: ['#746c88', '#4c4662', '#322e46', '#1d1b2c'], ciudad: ['#b08868', '#7c5a48', '#543c34', '#332624'], primera: ['#8c6474', '#5c404e', '#3c2a36', '#231820'] }, T = {}; for (const k in S) T[k] = S[k].map(u32);
      const fb = (x, y) => { let v = 0, a = .5; for (let i = 0; i < 4; i++) { v += a * vn(x, y); const X = x * 1.6 + y * 1.2 + 7.3; y = y * 1.6 - x * 1.2 + 3.1; x = X; a *= .5; } return v / .94; }, cr = (x, y) => 1 - Math.abs(fb(x, y) * 2 - 1) * 2.2;
      /* alto, tamaño del relieve y qué tanto hace crestas, por zona */
      const A = { aldea: [.16, 24, .1], pradera: [.18, 26, 0], bosque: [.5, 9, 0], volcan: [1.15, 30, .8], ruinas: [1.05, 26, .9], bastion: [.7, 22, .7], puerto: [.2, 22, .1], canon: [.9, 20, 1], cumbre: [1.5, 27, 1], umbria: [.45, 12, .2], ciudad: [.5, 16, .5], primera: [.9, 20, .8] };
      const ids = Object.keys(REG), isl = (x, y) => { const dx = (x / N - .5) / .53, dy = (y / M - .52) / .53; return 1.34 - dx ** 4 - dy ** 4 - fb(x / 34, y / 34) * .95; }, H_ = new Float32Array(N * M), B = new Uint8Array(N * M);
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const c = isl(x, y); if (c <= 0) { H_[y * N + x] = c; continue; } const wx = (fb(x / 22, y / 22) - .5) * .16, wy = (fb(x / 22 + 50, y / 22) - .5) * .16; let a = 9, q = 9, bi = 0, bj = 0; ids.forEach((id, i) => { const d = Math.hypot(x / N + wx - REG[id][0], (y / M + wy - REG[id][1]) * .8); if (d < a) { q = a; bj = bi; a = d; bi = i; } else if (d < q) { q = d; bj = i; } }); B[y * N + x] = bi; const al = i => { const [z, s, r] = A[ids[i]]; return z * (r * Math.max(0, cr(x / s + i * 7, y / s)) * .75 + (1 - r) * fb(x / s + i * 5, y / s) + .18 * fb(x / 5, y / 5)); }, t = clamp((q - a) / .1, 0, 1) * .5 + .5, lugar = clamp((a * 9 - .25) * 1.3, .15, 1); H_[y * N + x] = Math.min(1, c * 4) * (.1 + (al(bi) * t + al(bj) * (1 - t)) * lugar); }
      const g = (x, y) => H_[clamp(y, 0, M - 1) * N + clamp(x, 0, N - 1)]; for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
        const z = H_[y * N + x], di = ((x & 1) + (y & 1) * 2) / 4 - .4; if (z <= 0) { const o = Math.sin(y / 2.1 + fb(x / 26, y / 12) * 12), k = -z + di * .03; P.d[y * N + x] = u32(k < .035 ? '#88a8ac' : k < .09 ? '#416c80' : k < .22 ? o > .9 ? '#416c80' : '#28506a' : k < .45 ? o > .95 ? '#28506a' : '#1c3a54' : '#142b42'); continue; }
        if (g(x, y + 1) <= 0 || g(x, y + 2) <= 0) { P.d[y * N + x] = u32('#1c1519'); continue; } if (g(x + 1, y) <= 0 || g(x - 1, y) <= 0 || g(x, y - 1) <= 0 || g(x, y + 4) <= 0) { P.d[y * N + x] = u32(g(x, y + 4) <= 0 ? '#6c5840' : '#b09868'); continue; } const id = ids[B[y * N + x]], lu = ((g(x + 1, y) - g(x - 1, y)) + (g(x, y + 1) - g(x, y - 1)) * 1.3) * 2.6, s = .5 + lu + (z - .35) * .35 + di * .1, R = T[id]; let c = R[s > .95 ? 0 : s > .48 ? 1 : s > .2 ? 2 : 3]; if (id === 'volcan' || id === 'primera') { const v = Math.abs(fb(x / 16 + 60, y / 16) - .5); if (v < .018) c = u32(v < .008 ? '#ffc050' : '#d85820'); } if ((id === 'cumbre' || id === 'ruinas') && z > .62) c = u32(s > .5 ? '#f4f6fc' : s > .2 ? '#b4bcd8' : '#7c84a8'); if (id === 'bosque' && z < .17) c = R[3]; P.d[y * N + x] = c;
      }
      /* orilla quemada, como pergamino viejo */
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const d = Math.min(x, y, N - 1 - x, M - 1 - y) + vn(x / 6, y / 6) * 10; if (d < 14) P.d[y * N + x] = tono(P.d[y * N + x], .35 + Math.round(d / 14 * 6) / 6 * .65); }
    });
  }
}

/* ---------- Ficha del Portador ---------- */
class CardScene {
  key(a) { if (a === 'b') { sfx('back'); this.done(); } else if (a === 'a') { sfx('ok'); run(new HazanasScene()); } }
  tap() { this.key('b'); }
  draw(cx) {
    const W = View.W, H = View.H; menuBg('Ficha del Portador', '#6c5498', 'portador'); backBtn(this); buttonT(W - 134, 1, 78, 14, 'Hazañas', false, { c: '#a07830' }, teclaOk()); zone(W - 138, 0, 82, 20, () => this.key('a'));
    const w = Math.min(W - 10, 340), h = Math.min(H - 24, 190), x = Math.round((W - w) / 2), y = Math.round(20 + (H - 24 - h) / 2); win(x, y, w, h); const s = Math.min(100, h - 60); nicho(x + 9, y + 9, s, s, mix(TUNICS[G.look.tunic][1], '#241820', .5), '#0e0b12'); cx.drawImage(bigPerson(G.look, 'front', s - 2), x + 10, y + 9);
    const X = x + s + 18, R = x + w - 12, D = [['Oro', G.gold], ['Tiempo', fmtTime(G.time)], ['Pasos', G.steps], ['Domadas', G.count.caught], ['Forjadas', G.count.forged], ['Evoluciones', G.count.evo], ['Combates', G.count.won], ['Códice', `${dexCount(2)}/120`]], dos = R - X > 150, rh = dos ? Math.min(20, (h - 84) / 4) : Math.min(13, (h - 78) / 7); text(G.name, X, y + 10, '#fff4dc', SH_D); raya(X, y + 23, R - X);
    D.filter((_, i) => dos || i !== 6).forEach(([n, v], i) => { const c = dos ? i % 2 : 0, cw = dos ? (R - X - 10) / 2 : R - X, px_ = Math.round(X + c * (cw + 10)), yy = Math.round(y + 27 + (dos ? i >> 1 : i) * rh); text(n, px_, yy, '#a89878', SH_D); textR(v, px_ + cw, yy); });
    const ey = y + h - 43; raya(x + 9, ey - 2, w - 18); TYPE_IDS.forEach((t, i) => { const cw = (w - 18) / 10; cx.drawImage(orbeIcon(t, !!G.orbes[t]), Math.round(x + 9 + cw * (i + .5) - 12), ey + 1); }); textC(`${emblems()} de 10 orbes`, x + w / 2, ey + 26, '#c8a868', SH_D);
  }
}
/* Orbe de un elemento; apagado si todavía no es tuyo */
const orbeIcon = (t, on = true) => Tiles.fino('orbe' + t + on, 24, 24, P => { const R = on ? TYPES[t].r : ['#5c5864', '#48444f', '#36323c', '#26232b', '#18161c']; P.bola(24, 24, on ? 18 : 15, on ? 18 : 15, [R[0], R[1], R[2], R[3], R[4] || R[3]], { cel: 5, tex: .1, rough: 0, lob: 0, s: 3 }); if (on) { P.area(16, 12, 10, 8, (x, y) => Math.hypot((x - 21) / 5, (y - 16) / 3.4) < 1 ? '#ffffff' : 0); P.area(14, 26, 20, 9, (x, y) => Math.abs(y - 30 - Math.sin(x / 3) * 2) < 1 ? R[0] : 0); } });

/* ---------- Opciones: cinco pestañas; cada ajuste con su propio control y guardado al momento ---------- */
const OPC_T = [['Sonido', 'sonido'], ['Juego', 'juego'], ['Pantalla', 'pantalla'], ['Controles', 'controles'], ['Partida', 'partida']];
class OptionsScene {
  constructor() { this.tab = OptionsScene.tab || 0; this.foco = false; this.mk(); }
  /* todo lo que se puede ajustar en este aparato, con su pestaña (t) y su tipo de control (c) */
  todas() {
    const pc = LUGAR === 'pc', L_ = [
      { t: 0, c: 'si', n: 'Sonido', k: 'on', d: pc ? 'Enciende o apaga todo el sonido. También con la bocina o la tecla M.' : 'Enciende o apaga todo el sonido. También con la bocina.' },
      { t: 0, c: 'barra', n: 'Música', k: 'm', get d() { return AudioSys.on ? 'Volumen de la música.' : 'Volumen de la música. El sonido está apagado: enciéndelo para oírla.'; } },
      { t: 0, c: 'barra', n: 'Efectos', k: 's', get d() { return AudioSys.on ? 'Volumen de golpes, pasos y avisos.' : 'Volumen de golpes y pasos. El sonido está apagado: enciéndelo para oírlos.'; } },
      { t: 0, c: 'barra', n: 'Ambiente', k: 'a', get d() { return AudioSys.on ? 'Viento, agua, fuego y lo que se oye a lo lejos.' : 'Viento, agua y fuego. El sonido está apagado: enciéndelo para oírlos.'; } },
      ...(Scenes.some(s => s instanceof WorldScene) ? [{ t: 1, c: 'lista', n: 'Dificultad', k: 'dif', get d() { return DIFIC[G.dif].d; } }] : []),
      { t: 1, c: 'lista', n: 'Golpes a tiempo', k: 'tino', get d() { return ['Sin aros: siempre cuentan como un buen golpe y una buena defensa.', 'Presiona cuando el aro se cierre. Fallar no te castiga.', 'El aro te da más tiempo para acertar.'][OPTS.tino]; } },
      { t: 1, c: 'lista', n: 'Ritmo del combate', k: 'fast', get d() { return ['Los ataques y los textos duran lo de siempre.', 'Ataques y textos casi al doble de rápido.', 'Ataques y textos casi al triple de rápido.'][OPTS.fast]; } },
      ...(Full.can ? [{ t: 2, c: 'si', n: 'Pantalla completa', k: 'full', d: pc ? 'Quita las barras del navegador. También con la tecla F.' : 'Quita las barras del navegador. El juego recuerda cómo la dejas.' }] : []),
      { t: 2, c: 'ir', n: $E ? 'Language · Idioma' : 'Idioma · Language', k: 'lengua', d: $E ? 'Cambia el juego a español. Tu partida se guarda antes.' : 'Play in English. Your game is saved first.' },
      { t: 2, c: 'si', n: 'Menos movimiento', k: 'calm', d: 'Quita los temblores de pantalla y los destellos.' },
      { t: 3, c: 'si', n: 'Correr siempre', k: 'run', d: pc ? 'Corres sin mantener nada. Al mantener Shift, caminas.' : 'Corres sin mantener nada. Al mantener B, caminas.' },
      ...(View.touch && navigator.vibrate || Input.padOn ? [{ t: 3, c: 'si', n: 'Vibración', k: 'vib', d: 'Vibra cuando golpean a tus armas o rompes una roca.' }] : []),
      { t: 4, c: 'ir', n: 'Partida y copias', k: 'copia', d: 'Llévala a otro aparato en un archivo o vuelve a una copia.' }, { t: 4, c: 'ir', n: 'Cuenta de Velcore', k: 'cuenta', d: 'La misma de Duck Heist. Tu partida te sigue a cualquier aparato.' }];
    if (App.can) L_.push({ t: 4, c: 'ir', n: 'Instalar el juego', k: 'inst', d: 'Queda como una app, a pantalla completa y sin necesitar internet.' }); if (Nueva.app) L_.push({ t: 4, c: 'ir', n: 'Actualizar la app', k: 'app', d: `Ya salió la versión ${Nueva.app.nombre}. Se instala encima de la que tienes.` }); else if (Nueva.v) L_.push({ t: 4, c: 'ir', n: 'Actualizar el juego', k: 'nueva', d: 'Ya hay una versión nueva. Se guarda la partida y se abre.' });
    return L_;
  }
  mk(cur = this.list?.cur || 0) { this.lado = this.estado(); this.todo = this.todas(); this.list = new List({ items: this.todo.filter(i => i.t === this.tab), cur, onPick: it => this.ch(it, 1, true), onBack: () => this.done(), render: (it, x, y, w, h, sel) => this.fila_(it, x, y, w, h, sel && !this.foco) }); this.list.cur = clamp(cur, 0, this.list.items.length - 1); }
  /* lo que hace aparecer o desaparecer renglones */
  estado() { return [View.touch, Input.padOn, Full.can, App.can, Nueva.v, Nueva.app?.nombre].join(); }
  update() { if (this.lado !== this.estado()) this.mk(); }
  ve(t) { this.tab = OptionsScene.tab = (t + OPC_T.length) % OPC_T.length; this.mk(0); }
  /* abre la pestaña donde está un ajuste y lo deja elegido */
  busca(k) { const it = this.todo.find(i => i.k === k); if (!it) return -1; this.ve(it.t); this.foco = false; return this.list.cur = this.list.items.findIndex(i => i.k === k); }
  valor(k) { return { on: AudioSys.on, full: Full.on, dif: DIFIC[G.dif].n, tino: ATIEMPO[OPTS.tino], fast: DURACION[OPTS.fast] }[k] ?? OPTS[k]; }
  fila_(it, x, y, w, h, sel) {
    const ty = Math.round(y + (h - 11) / 2), R = x + w - 6, my = Math.round(y + h / 2), cx = View.cx, aqui = () => { this.foco = false; this.list.cur = this.list.items.indexOf(it); }; if (sel) { fila(x, y + 1, w, h - 2); cursor(x + 5, ty); } text(it.n, x + 14, ty, sel ? '#fff4dc' : INK, SH_D);
    if (it.c === 'barra') {
      const v = Math.round(AudioSys.vol[it.k] * 10), ok = AudioSys.on, bw = Math.min(110, w - 124), bx = R - 31 - bw; cx.drawImage(placa('canal' + bw, bw, 8, (P, W, H) => P.area(0, 0, W, H, (i, j) => { const d = Math.min(i, j, W - 1 - i, H - 1 - j); return Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j) < 2 ? 0 : d < 1 ? '#07060a' : d === 1 ? j > H / 2 ? '#8c6c44' : '#3c2c20' : d === 2 ? '#07060a' : '#1c181e'; })), bx, my - 4);
      const n = Math.round((bw - 4) * v / 10), q = ok ? ['#ffd878', '#f08c30', '#a84018'] : ['#8c8890', '#605c68', '#38343e']; if (n) { box(bx + 2, my - 2, n, 4, q[1]); box(bx + 2, my - 2, n, 1, q[0]); box(bx + 2, my + 1, n, 1, q[2]); } for (let i = 1; i < 10; i++) { cx.fillStyle = '#07060a'; cx.fillRect(bx + 2 + (bw - 4) * i / 10, my - 2, .5, 4); }
      cx.drawImage(placa('perilla' + (sel ? 1 : 0), 7, 12, (P, W, H) => P.area(0, 0, W, H, (i, j) => { const d = Math.min(i, j, W - 1 - i, H - 1 - j); return Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j) < 2 ? 0 : d < 1 ? '#07060a' : d === 1 ? j === 1 || i === 1 ? '#fff0c0' : '#70401c' : i > 5 && i < 8 && j > 6 && j < H - 7 ? '#54341e' : sel ? j < H / 2 ? '#f4c060' : '#d08c38' : j < H / 2 ? '#c8a068' : '#94703c'; })), Math.round((bx + 2 + n - 3.5) * 2) / 2, my - 6);
      textR(v ? `${v * 10}%` : 'Nada', R, ty, ok ? '#ffd890' : '#8c8890', SH_D); const z = X => { aqui(); this.pon(it.k, Math.round((X - View.ox - bx - 2) / (bw - 4) * 10)); }; zone(bx - 8, y, bw + 16, h, z, aqui); Zones[Zones.length - 1].drag = z; return;
    }
    if (it.c === 'si') {
      const v = this.valor(it.k); textR(v ? 'Sí' : 'No', R - 32, ty, v ? '#a8e088' : '#a89c94', SH_D); cx.drawImage(placa('palanca' + (v ? 1 : 0), 27, 12, (P, W, H) => P.area(0, 0, W, H, (i, j) => { const e = Math.min(i, W - 1 - i) + Math.min(j, H - 1 - j), d = Math.min(i, j, W - 1 - i, H - 1 - j); if (e < 4) return 0; if (d < 1 || e < 6) return '#07060a'; if (d === 1) return j > H / 2 ? '#a87c48' : '#54402c'; if (d === 2) return '#07060a'; const k = v ? i - (W - 25) : i - 3; if (k >= 0 && k < 22) { const D = Math.min(k, j - 3, 21 - k, H - 4 - j); return D < 1 ? '#07060a' : D === 1 ? j === 4 || k === 1 ? '#fff0c8' : '#54341e' : k % 5 === 2 && j > 7 && j < H - 8 ? '#54341e' : j < H / 2 ? '#dcb070' : '#a87840'; } return v ? j < H / 2 ? '#3c7a3c' : '#68b050' : '#241c22'; })), R - 27, my - 6); return;
    }
    if (it.c === 'lista') {
      const bw = Math.min(104, w - 122), bx = R - bw; nicho(bx, my - 8, bw, 16, '#34262a', '#16111a'); textC(fit(this.valor(it.k), bw - 26), bx + bw / 2, ty, '#ffd890', SH_D); for (const [d, X] of [[-1, bx], [1, bx + bw - 13]]) { button(X, my - 8, 13, 16, '', false, { c: '#8c5c34' }); text(d < 0 ? '◄' : '►', X + 5, ty, '#ffe0a0', '#07060a'); zone(X - 8, y, 30, h, () => { aqui(); this.ch(it, d, true); }, aqui); } return;
    }
    const s = it.k === 'cuenta' && Nube.session(); textR('►', R, ty, '#ffb040', SH_D); if (it.k === 'lengua') textR($E ? 'English' : 'Español', R - 10, ty, '#ffd890', SH_D); if (it.k === 'cuenta') textR(s ? fit(s.username || 'Abierta', 90) : 'Entrar', R - 10, ty, s ? '#a8e088' : '#ffd890', SH_D);
  }
  pon(k, n) { n = clamp(n, 0, 10) / 10; const v = { ...AudioSys.vol }; if (v[k] === n) return; v[k] = n; AudioSys.setVol(v.m, v.s, v.a); saveOpts(); sfx('move'); }
  async ch(it, d, gira) {
    const k = it.k; if (it.c === 'barra') { const n = Math.round(AudioSys.vol[k] * 10) + d; return this.pon(k, gira && n > 10 ? 0 : n); }
    if (it.c === 'ir') { if (!gira) return; if (k === 'lengua') { if (canAuto()) saveGame(true); return cambiaIdioma($E ? 'es' : 'en'); } if (k === 'inst') return App.install(); if (k === 'app') return Nueva.pide(); if (k === 'nueva') { saveGame(true); return Nueva.go(); } if ((k === 'copia' ? await run(new CopiesScene()) : await Nube.menu()) === 'quit') return this.done('quit'); return this.mk(); }
    if (k === 'full') return Full.toggle(); if (k === 'on') AudioSys.setOn(!AudioSys.on); else if (k === 'dif') { G.dif = (G.dif + d + 3) % 3; if (canAuto()) saveGame(true); } else if (it.c === 'lista') OPTS[k] = (OPTS[k] + d + 3) % 3; else { OPTS[k] = !OPTS[k]; if (k === 'vib') buzz(60); }
    saveOpts(); sfx('move');
  }
  key(a) {
    if (this.foco) { if (a === 'left' || a === 'right') { this.ve(this.tab + (a === 'left' ? -1 : 1)); return sfx('move'); } if (a === 'down' || a === 'a') { this.foco = false; return sfx('move'); } if (a === 'up') { this.foco = false; this.list.cur = this.list.items.length - 1; return sfx('move'); } return this.list.key(a); }
    if (a === 'left' || a === 'right') return this.ch(this.list.items[this.list.cur], a === 'left' ? -1 : 1); if (a === 'up' && !this.list.cur || a === 'down' && this.list.cur === this.list.items.length - 1) { this.foco = true; return sfx('move'); } this.list.key(a);
  }
  draw(cx) {
    const W = View.W, H = View.H, w = Math.min(W - 10, 384), x = Math.round((W - w) / 2), dh = 38, n = this.list.items.length, y = 38, ph = H - y - dh - 5, ayuda = this.tab === 3 && ph > 92, rh = Math.min(24, Math.floor((ph - 14) / Math.max(4, n))), it = this.list.items[this.list.cur];
    menuBg('Opciones', '#5c6880', 'opciones'); textR(`Versión ${NUMERO}`, W - 58, 2, GOLD, '#181c28'); backBtn(this); pestanas(x, 20, w, OPC_T.map(t => w > 340 ? t : t[0]), this.tab, i => { this.foco = false; this.ve(i); }, { foco: this.foco });
    win(x, y, w, ph); this.list.rh = rh; this.list.draw(x + 7, y + 7, w - 14, rh * n); if (ayuda) this.ayuda(x + 12, y + 11 + rh * n, w - 24, y + ph - 6);
    win(x, H - dh - 2, w, dh, 'noche'); const l = this.foco ? ['Izquierda y derecha cambian de pestaña.'] : wrap(it?.d || '', w - 22).slice(0, 2); l.forEach((s, i) => text(s, x + 11, H - dh - 2 + (l.length > 1 ? 7 : 13) + i * 12));
  }
  /* para qué sirve cada tecla o botón del aparato en que se juega */
  ayuda(x, y, w, fin) {
    raya(x, y - 2, w); const L_ = Input.padOn ? [['A', 'aceptar'], ['B', 'volver'], ['X', 'menú'], ['Gatillo', 'correr']] : View.touch ? [['A', 'hablar y aceptar'], ['B', 'correr y volver'], ['Menú', 'pausa'], ['Cruceta', 'moverse']] : [['Flechas', 'moverse'], ['Z', 'aceptar'], ['X', 'menú y volver'], ['Shift', 'correr'], ['Q', 'automático'], ['M', 'sonido'], ['F', 'pantalla completa']]; let X = x, Y = y + 3;
    for (const [k, t] of L_) { const q = textW(k) + 9 + textW(t); if (X > x && X + q > x + w) { X = x; Y += 15; } if (Y + 12 > fin) return; const a = teclita(X, Y, k); text(t, X + a + 4, Y, '#c8bca8', SH_D); X += q + 12; }
  }
}
