/* ============================================================
   MÓDULO 14 · EXPLORACIÓN: colisiones, cámara, eventos y campo
   ============================================================ */
let worldScene = null;
const worldMusic = () => { const s = worldScene?.map?.music; if (s) music(!EN_GUERRA() && SONGS[s + '_paz'] ? s + '_paz' : s); };
const SOLID = new Set('T#FBrLKq');
const typeSt = (w, l, st) => w.t.some(t => l.includes(t)) && w.st >= st;
/* Habilidades de campo: qué arma abre cada obstáculo */
const FIELD = {
  /* solo el orbe puede con estas */
  raiz: { ok: () => 0, orbe: 'fuego', hint: 'Raíces negras, secas y duras como hierro. Ningún filo entra. Solo arderían con un fuego que no se apague nunca.', ask: n => `¿Quemar las raíces con ${n}?`, s: 'fuego', c: 'fuego' },
  pena: { ok: () => 0, orbe: 'tierra', hint: 'Una peña enorme, de una sola pieza. Ningún arma la movería. Tendría que pedírselo la tierra misma.', ask: n => `¿Partir la peña con ${n}?`, s: 'tierra', c: 'tierra' },
  brasero: { ok: () => 0, orbe: 'fuego', hint: 'Un brasero cubierto de escarcha. Un fuego común se apagaría al tocarlo.', ask: n => `¿Encender el brasero con ${n}?`, s: 'fuego', c: 'fuego' },
  rock: { orbe: 'tierra', ok: w => PESADO.includes(w.f) || typeSt(w, ['tierra'], 1), hint: 'Una roca agrietada bloquea el paso. La rompería un arma de Impacto Pesado (Hacha, Mazo o Mandoble) o una de Tierra evolucionada.', ask: n => `¿Romper la roca con ${n}?`, s: 'super', c: 'tierra' },
  thorn: { orbe: 'fuego', ok: w => FILO.includes(w.f), hint: 'Maleza espinosa. La cortaría un arma de Filo: Espada, Katana, Dagas o Guadaña.', ask: n => `¿Cortar la maleza con ${n}?`, s: 'crit', c: 'natura' },
  freeze: { orbe: 'hielo', ok: w => typeSt(w, ['hielo', 'agua'], 1), hint: 'La corriente no deja cruzar. Un arma evolucionada de Hielo o Agua podría detenerla.', ask: n => `¿Cruzar usando el poder de ${n}?`, s: 'hielo', c: 'hielo' },
  monolith: { ok: w => typeSt(w, ['rayo', 'luz', 'sombra'], 0), hint: 'Un monolito antiguo, mudo y frío. Solo respondería a un arma de Rayo, Luz o Sombra.', ask: n => `¿Despertar el monolito con ${n}?`, s: 'rayo', c: 'luz' }
};
/* entidades que traen su propio uso (ver módulo 28) */
const USOS = {};
/* bandas que se mueven: cada casilla empuja hacia un lado, y un interruptor las voltea todas */
const cinta = (m, x, y) => { const d = m.cintas?.[x + ',' + y]; return d && (G.flags.cir_bandas ? OPP[d] : d); };
const DECOR = { shelf: ['Manuales de temple, aceites y piedras de afilar.', 'Sellos sin usar, ordenados por tamaño.'], rack: ['Armas dormidas esperan a su Portador.'], barrel: ['Un barril de agua para templar. También por si vuelven a quemar algo.'], table: ['Té frío y un mapa del valle, lleno de cruces.'], plant: ['Una planta. Alguien se ha empeñado en que siga viva.'], throne: ['El trono del Gran Maestro. El respaldo es una hoja viva.'] };

class WorldScene {
  constructor() { this.busy = false; this.path = null; this.goal = null; this.wipeT = 0; this.sinceBattle = 0; this.runes = []; this.emotes = []; this.turnT = 0; }
  enter() { worldScene = this; }
  leave() { if (worldScene === this) { worldScene = null; Store.lock = false; } }

  /* ---------- carga de mapa ---------- */
  load(id, x, y, dir) {
    Tiles.temporada(); const m = MAPS[id]; this.map = m; Fondos.pide(m.bg); m.entra?.(); this.runes = []; this.path = null; this.goal = null; this.emotes = []; this.llama = 0; Parts.l = []; this.frozen = new Set(); G.map = id;
    this.ents = []; for (const e0 of m.ents) { const e = { ...e0, hx0: e0.x, hy0: e0.y, t0: rnd() * 3000 }; { const t = e.lid || e.k === 'trainer' && e.t; if (t && Clanes.muerto(t)) { this.ents.push(enTumba(e, t, clanDe(t))); continue; } } if (e.when && !e.when()) continue; if (['rock', 'thorn', 'raiz', 'pena', 'velo', 'fulgor', 'chatarra'].includes(e.k) && G.flags[e.id]) continue; if (e.caido) this.duerme(e); if (e.enfria && G.flags[e.id]) e.enfria.forEach(([a, b]) => this.frozen.add(a + ',' + b)); if (e.k === 'guard' && G.flags[e.id]) { e.x = e.hx; e.y = e.hy; } if (e.k === 'freeze' && G.flags[e.id]) { e.tiles.forEach(([a, b]) => this.frozen.add(a + ',' + b)); continue; } if (e.k === 'gate' && this.gateOpen(e)) continue; if (e.k === 'trainer') { e.look = TR[e.t].look; if (TR[e.t].lado === 'corr' && G.flags['t_' + e.t]) { if (!G.flags.t_vhorr) this.duerme(e); else if (!G.flags.fin || !TR[e.t].orbe) continue; else e.look = despierto(e.t); } } this.ents.push(e); }
    this.p = { x, y, dir: dir || 'down', ox: x, oy: y, t: 1, mv: false, n: 0 }; const b = DIRS[OPP[this.p.dir]]; const fx = this.solid(x + b[0], y + b[1]) ? [x, y] : [x + b[0], y + b[1]]; this.fol = { x: fx[0], y: fx[1], ox: fx[0], oy: fx[1] };
    this.haces = m.ents.some(e => e.k === 'foco') ? traza(this) : null; this.ground = Tiles.suelo(m); Ambiente.entra(this); if (this.lastName !== m.name) { this.lastName = m.name; this.banner = 0; }
  }
  /* un Corrompido vencido queda dormido en el suelo */
  duerme(e) { e.duerme = 1; e.look = { ...e.look, dor: 1 }; }
  gateOpen(e) { return !!(e.cond?.() || G.flags[e.id] || (e.twin && G.flags[e.twin])); }
  entAt(x, y) { for (const e of this.ents) if (e.x === x && e.y === y && e.k !== 'warp') return e; for (const e of this.ents) if (e.x === x && e.y === y) return e; }
  solid(x, y) {
    const m = this.map; if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true; const e = this.entAt(x, y); if (e) { if (e.k === 'warp') return !!(e.need && !G.flags[e.need]); return true; }
    if ('wlv'.includes(m.g[y][x])) return !this.frozen.has(x + ',' + y); if (SOLID.has(m.o[y][x])) return true; return m.props.some(p => (!p.si || p.si()) && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  }
  free(x, y) { return !this.solid(x, y) && !(this.p.x === x && this.p.y === y); }

  /* ---------- entrada ---------- */
  key(a, src) {
    if (this.busy) return; if (a === 'menu' || (a === 'b' && src === 'key')) return this.openMenu(); if (a in DIRS) { this.path = null; this.goal = null; return; } if (a === 'a' && !this.p.mv) { this.path = null; this.act(); }
  }
  /* Lo que haría A con lo de enfrente, para el botón que lo dice */
  enfrente() {
    const [a, b] = DIRS[this.p.dir], x = this.p.x + a, y = this.p.y + b; const e = this.entAt(x, y); if (!e || e.k === 'warp') return '';
    return e.look ? 'Hablar' : { npc: 'Hablar', counter: 'Hablar', chest: 'Abrir', gate: 'Abrir', forge: 'Forjar', anvil: 'Yunque', baul: 'Cofre', bed: 'Dormir', sign: 'Leer', brillo: 'Tomar', fiera: 'Retar', leyenda: 'Tocar', palanca: 'Mover', vein: 'Picar', rock: 'Romper', thorn: 'Cortar', raiz: 'Quemar', pena: 'Romper', brasero: 'Encender', freeze: 'Usar', monolith: 'Usar', rune: 'Tocar', bobina: 'Usar', velo: 'Deshacer', inter: 'Mover', espejo: 'Girar', soporte: 'Leer', bocina: 'Hablar', lapida: 'Leer', cirio: 'Tomar', farol: 'Encender', pedestal: 'Usar', fulgor: 'Apagar', chatarra: 'Fundir' }[e.k] || 'Ver';
  }
  async openMenu() { if (this.p.mv) { this.wantMenu = true; return; } this.busy = true; this.path = null; sfx('ok'); const r = await run(new PauseScene(this)); this.busy = false; if (r === 'quit') { this.busy = true; await fadeOut(300); this.done('quit'); } }
  tap(sx, sy) {
    if (this.busy) return; const X = sx + this.cam.x, Y = sy + this.cam.y, tx = Math.floor(X / 16), ty = Math.floor(Y / 16); let e = this.ents.find(q => q.k !== 'warp' && q.x === tx && (q.y === ty || (q.y === ty + 1 && !['freeze', 'counter'].includes(q.k)))); if (!e) { const w = this.entAt(tx, ty); if (w?.k === 'warp' && this.solid(tx, ty)) e = w; }
    if (!e && tx === this.p.x && (ty === this.p.y || ty === this.p.y - 1)) return this.act(); const goal = e ? [e.x, e.y] : [tx, ty], path = this.find(goal[0], goal[1], !!e); if (!path) { sfx('bump'); return; } this.path = path; this.goal = e || null; this.mark = { x: goal[0], y: goal[1], t: 0 }; if (!path.length) this.reach();
  }
  find(tx, ty, adj) {                                  // búsqueda en anchura hasta la casilla o junto a ella
    const m = this.map, S = [this.p.x, this.p.y], q = [S], from = new Map([[S.join(), null]]), ok = (x, y) => adj ? Math.abs(x - tx) + Math.abs(y - ty) === 1 || (this.entAt(tx, ty)?.k === 'counter' && x === tx && y === ty + 1) : x === tx && y === ty;
    for (let i = 0; i < q.length && i < 2400; i++) { const [x, y] = q[i]; if (ok(x, y)) { const out = []; let k = [x, y].join(); while (from.get(k)) { const f = from.get(k); out.unshift(f[1]); k = f[0]; } return out; } for (const d in DIRS) { const a = x + DIRS[d][0], b = y + DIRS[d][1], k = a + ',' + b; if (from.has(k) || this.solid(a, b)) continue; const e = this.entAt(a, b); if (e?.k === 'warp' && !(a === tx && b === ty)) continue; if (m.g[b][a] === 'x' && !this.frozen.has(k) && !(a === tx && b === ty)) continue; if (cinta(m, a, b)) { let X = a, Y = b; for (let n = 0, c; n < 80 && (c = cinta(m, X, Y)) && !this.solid(X + DIRS[c][0], Y + DIRS[c][1]); n++) { X += DIRS[c][0]; Y += DIRS[c][1]; } const K = X + ',' + Y; if (!from.has(K)) { from.set(K, [x + ',' + y, d]); q.push([X, Y]); } continue; } from.set(k, [x + ',' + y, d]); q.push([a, b]); } } return null;
  }
  reach() { const e = this.goal; this.goal = null; this.path = null; if (!e) return; const dx = e.x - this.p.x, dy = e.y - this.p.y; for (const d in DIRS) if (DIRS[d][0] === Math.sign(dx) && DIRS[d][1] === Math.sign(dy)) this.p.dir = d; this.act(); }

  /* ---------- movimiento ---------- */
  update(dt) {
    G.time += dt; this.banner != null && (this.banner += dt); if (this.mark) this.mark.t += dt; Parts.update(dt); Ambiente.update(this, dt); const p = this.p;
    if (p.mv) { p.t += dt / p.ms; if (p.t >= 1) { const over = (p.t - 1) * p.ms; p.mv = false; p.t = 1; p.ox = p.x; p.oy = p.y; this.fol.ox = this.fol.x; this.fol.oy = this.fol.y; if (!this.arrive()) { this.walk(0); if (p.mv) p.t = Math.min(.9, over / p.ms); } } }
    else if (!this.busy) this.walk(dt); if (!this.busy) this.wander(dt);
  }
  walk(dt) {
    if (this.busy) return; if (this.wantMenu) { this.wantMenu = false; this.openMenu(); return; } const p = this.p; let d = Input.dir();
    if (d) { this.path = null; this.goal = null; } else if (this.path) { if (!this.path.length) return this.reach(); d = this.path[0]; if (this.solid(p.x + DIRS[d][0], p.y + DIRS[d][1])) { this.path = null; this.goal = null; return; } this.path.shift(); return this.step(d); }
    if (!d) { p.n = 0; this.turnT = 0; return; } if (p.dir !== d && !p.n) { p.dir = d; this.turnT = 70; return; } if (this.turnT > 0 && dt) { this.turnT -= dt; return; } this.step(d);
  }
  step(d) {
    const p = this.p, x = p.x + DIRS[d][0], y = p.y + DIRS[d][1]; p.dir = d;
    if (this.solid(x, y)) { p.n = 0; const e = this.entAt(x, y); if (e?.k === 'warp' && e.closed && !this.told) { this.told = true; this.event(() => say(e.closed)); return; } if (Clock.t - (this.bt || 0) > 420) { this.bt = Clock.t; sfx('bump'); } return; }
    this.told = false; const run_ = !!Input.held.run !== OPTS.run || (this.path && this.path.length > 5); p.ms = this.sliding ? 85 : run_ ? 118 : 205; Object.assign(this.fol, { ox: this.fol.x, oy: this.fol.y, x: p.x, y: p.y }); Object.assign(p, { ox: p.x, oy: p.y, x, y, t: 0, mv: true, n: p.n + 1 });
  }
  /* Al llegar a una casilla. Devuelve true si empezó un evento */
  arrive() {
    const p = this.p, m = this.map; G.steps++; this.sinceBattle++; const w = this.ents.find(e => e.k === 'warp' && e.x === p.x && e.y === p.y); if (w) { this.sliding = false; this.event(() => this.warp(w)); return true; }
    { const c = cinta(m, p.x, p.y); if (c && !this.solid(p.x + DIRS[c][0], p.y + DIRS[c][1])) { this.sliding = true; this.step(c); return true; } }
    if (this.llama > 0 && --this.llama === 0) { sfx('weak'); this.event(() => say('La llama se consume y te quedas a oscuras. Hay que volver por más fuego al cirio.')); return true; }
    if (m.g[p.y][p.x] === 'x' && !this.frozen.has(p.x + ',' + p.y)) { const [a, b] = DIRS[p.dir]; if (!this.solid(p.x + a, p.y + b)) { this.sliding = true; this.path = null; this.step(p.dir); return true; } } this.sliding = false;
    const esc = this.ents.find(e => e.k === 'escena' && !G.flags[e.id] && p.x >= e.zona[0] && p.x < e.zona[0] + e.zona[2] && p.y >= e.zona[1] && p.y < e.zona[1] + e.zona[3] && (!e.si || e.si())); if (esc) { this.event(async () => { G.flags[esc.id] = 1; await esc.run(this, esc); saveGame(true); }); return true; }
    const t = this.ents.find(e => e.k === 'trainer' && this.sees(e)); if (t) { this.event(() => this.spotted(t)); return true; }
    if (G.repel > 0 && --G.repel === 0) Toast.add('El Humo de Forja se disipó.'); const o = m.o[p.y][p.x]; if (o === 'H' || o === 'J') { if (Clock.t - (this.gt || 0) > 150) { this.gt = Clock.t; sfx('grass'); } if (!G.repel && this.sinceBattle > 3 && WILD[m.id] && chance(o === 'J' ? 13 : 10.5)) { this.event(() => this.wild(o === 'J')); return true; } } return false;
  }
  async event(fn) { if (this.busy) return; this.busy = true; this.path = null; this.goal = null; this.p.n = 0; try { await fn(); } finally { this.busy = false; Hazanas.revisa(); } }
  wander(dt) {
    for (const e of this.ents) { if (e.k !== 'npc') continue; if (e.mv) { e.tt += dt / 260; if (e.tt >= 1) e.mv = false; continue; } if (!e.wander) continue; e.t0 -= dt; if (e.t0 > 0) continue; e.t0 = 1400 + Math.random() * 2600; const d = pick(Object.keys(DIRS)); e.dir = d; if (chance(55)) { const x = e.x + DIRS[d][0], y = e.y + DIRS[d][1]; if (Math.abs(x - e.hx0) <= 2 && Math.abs(y - e.hy0) <= 2 && this.free(x, y) && !this.entAt(x, y)) Object.assign(e, { ox: e.x, oy: e.y, x, y, tt: 0, mv: true }); } }
  }
  sees(e) {
    const tr = TR[e.t]; if (e.zona) { const [x, y, w, h] = e.zona, p = this.p; return !G.flags['t_' + e.t] && !G.flags['r_' + e.t] && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h; } if (!e.sight || G.flags['t_' + e.t]) return false; const cl = clanDe(e.t), nv = cl && !tr.boss ? Clanes.nivel(cl) : 2; if (nv === 4) return false; const [a, b] = DIRS[e.dir]; for (let i = 1; i <= e.sight + (nv ? 0 : 2); i++) { const x = e.x + a * i, y = e.y + b * i; if (x === this.p.x && y === this.p.y) return true; if (this.solid(x, y)) return false; } return false;
  }
  async moveEnt(e, d, ms = 230) { e.dir = d; Object.assign(e, { ox: e.x, oy: e.y, x: e.x + DIRS[d][0], y: e.y + DIRS[d][1], mv: true, tt: 0 }); await tween(ms, t => e.tt = t); e.mv = false; }
  async spotted(e) {
    sfx('alert'); this.emotes.push({ e, t: Clock.t }); await wait(650); this.emotes = []; if (e.zona) return this.meet(e); const [a, b] = DIRS[e.dir]; e.casa = [e.x, e.y]; while (e.x + a !== this.p.x || e.y + b !== this.p.y) await this.moveEnt(e, e.dir); this.p.dir = OPP[e.dir]; await wait(120); await this.duel(e);
  }

  /* Kael se acerca rodeando lo que haya en medio */
  async meet(e) {
    const pts = [[this.p.x, this.p.y]]; for (const d of this.find(e.x, e.y, true) || []) { const [x, y] = pts[pts.length - 1]; pts.push([x + DIRS[d][0], y + DIRS[d][1]]); } const to = (x, y) => Object.keys(DIRS).find(d => DIRS[d][0] === Math.sign(x - e.x) && DIRS[d][1] === Math.sign(y - e.y)) || e.dir;
    for (const [x, y] of pts.slice(1).reverse()) await this.moveEnt(e, to(x, y), 200); e.dir = to(this.p.x, this.p.y); this.p.dir = OPP[e.dir]; await wait(120); await this.duel(e);
  }
  async vanish(e) { await tween(220, t => Fade.a = t); this.ents = this.ents.filter(q => q !== e); await tween(260, t => Fade.a = 1 - t); Fade.a = 0; }

  /* ---------- viajes entre mapas ---------- */
  async warp(w) { sfx(w.door || w.mat ? 'door' : 'step'); await fadeOut(230); this.load(w.to, w.tx, w.ty, w.dir); saveGame(true); worldMusic(); await wait(60); await fadeIn(230); if (this.map.id === 'aldea' && !G.flags.salida) { G.flags.salida = 1; await say('No hay nadie en la calle. Detrás de las tablas de una ventana, alguien te mira y apaga la vela. El portón está al norte.'); } }
  spotAt(e) { for (const [a, b] of [[0, 1], [0, 2], [1, 0], [-1, 0], [0, -1]]) if (!this.solid(e.x + a, e.y + b)) return [e.x + a, e.y + b]; return [e.x, e.y + 1]; }
  goAnvil(id) { const mid = Object.keys(MAPS).find(m => MAPS[m].ents.some(e => e.anvil === id)), a = MAPS[mid].ents.find(e => e.k === 'anvil'); this.load(mid, a.x, a.y + 1, 'up'); const s = this.spotAt(a); if (this.solid(a.x, a.y + 1)) this.load(mid, s[0], s[1], 'up'); }

  /* ---------- combates ---------- */
  async battle(o) {
    this.sinceBattle = 0; music(o.tr?.musica || (o.tr?.boss ? 'maestro' : 'batalla')); sfx('encounter'); await tween(o.tr ? 1100 : 900, t => this.wipeT = t || .001); const sc = new BattleScene({ ...o, bg: o.bg || this.map.bg }); o.prepara?.(sc); run(sc); this.wipeT = 0; const res = await sc.main(); Fade.a = 1; Parts.l = []; if (res === 'win' && o.e?.casa) { [o.e.x, o.e.y] = o.e.casa; o.e.casa = null; }   // al perder vuelve a su puesto: así no tapa un pasillo
    o.alVolver?.(res); if (res === 'lose' && o.amparo) { descansa(); worldMusic(); await fadeIn(280); return res; } if (res === 'lose') { await this.defeat(); return res; } if (res === 'win') { G.count.won++; if (o.seguido) return res; } worldMusic(); await fadeIn(280); return res;
  }
  async defeat() {
    const quien = salvador(this), loss = quien ? 0 : Math.floor(G.gold * .1); if (quien) G.flags['salvo_' + this.map.id] = 1; G.gold -= loss; descansa(); const l = G.last; this.load(l.map, l.x, l.y, 'up'); worldMusic(); saveGame(true); await wait(500); await fadeIn(500); sfx('heal'); await say([`${G.name} despertó junto al último Yunque. El calor de la forja cerró sus heridas.`, quien ? `Alguien te cargó hasta aquí y cuidó tu oro. Fue ${quien === 'Kael' ? quien : 'gente del ' + quien}. No esperó las gracias.` : loss ? `En la retirada se perdieron ${loss} de oro.` : 'Por suerte, no se perdió nada de oro.']);
  }
  wildWeapon(mas = 0) { const z = WILD[this.map.id], lv = Math.min(maxLv(), nivelDe(ri(z.lv[0], z.lv[1])) + mas), w = mkWeapon(wpick(z.f), wpick(z.t), lv); return w; }
  /* un Errante con dos armas: la segunda es una que pueda acompañar a la primera; si no hay, trae una */
  manada(n, mas = 0) { const a = this.wildWeapon(mas); if (n > 1 && !vaSola(a)) for (let i = 0; i < 24; i++) { const b = this.wildWeapon(mas); if (caben(a, b)) return [a, b]; } return [a]; }
  async wild(dark) { const n = dark || chance(55) ? 2 : 1, el = this.map.id; const r = await this.battle({ n: 2, dark, foe: this.manada(n, dark ? 1 : 0) }); if (r === 'win') { Misiones.gano(el); saveGame(true); } }
  async duel(e) {
    let tr = TR[e.t]; const done = G.flags['t_' + e.t]; if (e.duerme) return say(tr.sueno || pick(SUENOS), tr.n); if (done) { if (!tr.boss || !G.flags.fin) return say(G.flags['paz_' + e.t] ? pick(PAZ) : tr.c, tr.n); if (await choose(`${tr.otra || tr.c} ¿Quieres la revancha?`, ['¡Adelante!', 'Ahora no'], { who: tr.n }) !== 0) return; }
    if (!done && tr.antes && await tr.antes(this, e) === false) return; if (!done && !await trato(this, e, tr)) return;
    if (!done) { if (conEntrada(e, tr)) await entrada(this, e, tr); else await say(tx(G.flags['r_' + e.t] && tr.r || tr.a), tr.n); if (tr.r || tr.orbe) G.flags['r_' + e.t] = 1; }
    const top = done ? Math.max(...G.arsenal.map(w => w.lv)) + 1 - Math.max(...tr.party.map(p => p[2])) : tr.ley ? 0 : alza(tr); if (G.plus) tr = { ...tr, gold: Math.max(tr.gold, nivelDe(tr.party[0][2]) * 24) }; if (done) tr = { ...tr, gold: Math.round(tr.gold * .4) }; const foe = tr.party.map(([f, t, lv, o]) => mkWeapon(f, t, clamp((done || tr.ley && e.t !== 'vhorr2' ? lv : nivelDe(lv)) + Math.max(0, top) + rencor(e), 1, maxLv()), { iv: tr.boss ? 20 : 10, ...o }));
    const res = await this.battle({ n: tr.n_, tr, foe, e }); if (res === 'lose' && !done) { const c = consejo(tr, foe); if (c) await say(c); } if (res !== 'win' || done) { if (res === 'win' && tr.dos) await tr.dos(this, e); return; } G.flags['t_' + e.t] = 1; this.map.entra?.(); if (tr.voz) await vozVhorr(this, tr); if (tr.lado === 'corr') { this.duerme(e); if (caeEnGrande(tr)) await cineCaida(this, tr); else { sfx('luz'); await say(tr.cae || `${tr.n} suelta sus armas y cae dormid${tr.ella ? 'a' : 'o'}. Respira, pero no despierta.`); } } await destino(this, e, tr, foe); if (tr.orbe) await daOrbe(this, tr); saveGame(true); this.ents = this.ents.filter(q => !(q.k === 'gate' && this.gateOpen(q))); if (tr.lado === 'corr' && !tr.luego) return; if (tr.luego) { await tr.luego(this, e); if ((e.zona || e.vase) && !e.queda) await this.vanish(e); saveGame(true); } else if (!tr.boss && !G.flags['perdon_' + e.t] && !Clanes.muerto(e.t)) await say(tr.c, tr.n);
  }

  /* ---------- interacción ---------- */
  act() {
    const p = this.p, [a, b] = DIRS[p.dir], e = this.entAt(p.x + a, p.y + b); if (e) { this.event(() => this.use(e)); return; }
    const m = this.map, g = m.g[p.y + b]?.[p.x + a]; if (g === 'w' && !this.frozen.has((p.x + a) + ',' + (p.y + b))) this.event(() => say(EN_GUERRA() ? 'El agua baja turbia. Nadie la bebe sin hervirla.' : 'El agua corre clara y fría.')); else if (g === 'l' && !this.frozen.has((p.x + a) + ',' + (p.y + b))) this.event(() => say('Lava viva. Mejor no tocarla.'));
  }
  async use(e) {
    const F = G.flags;
    switch (e.k) {
      case 'warp': return say(e.closed || 'Está cerrado.');
      case 'npc': { const d = e.dir; e.dir = OPP[this.p.dir]; await TALK[e.talk](this, e); if (!e.wander) e.dir = d; return; }
      case 'counter': return TALK[e.talk](this, e);
      case 'guard': return this.guard(e);
      case 'trainer': e.dir = OPP[this.p.dir]; return this.duel(e);
      case 'sign': return say(tx(e.text));
      case 'chest': return this.chest(e);
      case 'rock': case 'thorn': case 'freeze': case 'monolith': case 'raiz': case 'pena': case 'brasero': case 'bobina': case 'velo': case 'fulgor': case 'chatarra': return this.field(e);
      case 'gate': if (e.need && emblems() >= e.need) { F[e.twin || e.id] = 1; sfx('door'); await wait(200); this.ents = this.ents.filter(q => !(q.k === 'gate' && this.gateOpen(q))); return say('Tus Emblemas de Forja encajan en la cerradura. La puerta se abre.'); } return say(e.closed);
      case 'brillo': F[e.id] = 1; sfx('item'); Parts.burst('luz', e.x * 16 + 8, e.y * 16 + 6, 14, 1); this.ents = this.ents.filter(q => q !== e); await say(e.text); return saveGame(true);
      case 'palanca': if (F[e.id]) return say('La palanca ya está abajo.'); F[e.id] = 1; this.map.entra?.(); sfx('door'); this.quake = 300; await wait(350); this.ents = this.ents.filter(q => !(q.k === 'gate' && this.gateOpen(q))); for (const [a, b] of e.enfria || []) { this.frozen.add(a + ',' + b); Parts.burst('hielo', a * 16 + 8, b * 16 + 8, 8, 1); await wait(110); } await say(tx(e.msg)); return saveGame(true);
      case 'fiera': return fiera(this, e);
      case 'raizn': return say('Raíces negras, duras como hierro. Laten. No hay filo que las corte mientras algo las alimente.');
      case 'rune': return this.rune(e);
      case 'vein': return this.vein(e);
      case 'anvil': return this.anvil(e);
      case 'forge': if (hayFusion()) { const c = await choose('El fuego de la forja está listo. ¿Qué harás?', ['Forjar un arma', 'Fusionar dos armas', 'Nada']); if (c === 1) await fusionar(); if (c !== 0) return saveGame(true); } await run(new ForgeScene()); return saveGame(true);
      case 'baul': await run(new BoxScene()); return saveGame(true);
      case 'bed': if (await choose('Tu cama. ¿Descansar un rato?', ['Sí', 'No']) === 0) { await fadeOut(400); descansa(); Hora.amanece(); sfx('heal'); await wait(700); await fadeIn(400); await say('Descansaste bien. Recuperaste toda tu vida y tus armas están como nuevas.'); } return;
      default: if (USOS[e.k]) return USOS[e.k](this, e); return say(DECOR[e.k] ? DECOR[e.k][(e.x + e.y) % DECOR[e.k].length] : 'No hay nada especial.');
    }
  }
  async guard(e) {
    if (G.flags[e.id]) return TALK[e.talk](this, e, true); if (e.si ? !e.si() : emblems() < e.need) return TALK[e.talk](this, e, false); await TALK[e.talk](this, e, true); G.flags[e.id] = 1; await tween(200, t => Fade.a = t * .8); e.x = e.hx; e.y = e.hy; e.ox = e.x; e.oy = e.y; await tween(200, t => Fade.a = .8 - t * .8); saveGame(true);
  }
  async chest(e) {
    if (G.flags[e.id]) return say('El cofre está vacío.'); G.flags[e.id] = 1; sfx('door'); Parts.burst('luz', e.x * 16 + 8, e.y * 16, 14, 1); await wait(320);
    if (e.weapon) { const [f, t, lv0, o] = e.weapon, lv = nivelDe(lv0), w = mkWeapon(f, t, lv, { iv: 22, ...o }); music('evolucion'); this.show = { w, t: Clock.t }; seeDex(w, 2); sfx('evo'); await say([`¡Hallaste la reliquia ${wName(w)}!`, `${FAM[f].n} de tipo ${w.t.map(x => TYPES[x].n).join(' y ')}, nivel ${lv}. Las reliquias tienen mejores estadísticas que un arma común.`]); this.show = null; const to = giveWeapon(w); if (to === 'box') await say('Tu cinturón está lleno. Fue enviada al Cofre de Armas.'); worldMusic(); }
    else { sfx('item'); for (const id in e.loot) { addItem(id, e.loot[id]); this.show = { id, t: Clock.t }; await say(`¡Encontraste ${ITEMS[id].n}${e.loot[id] > 1 ? ' ×' + e.loot[id] : ''}!`); } this.show = null; } saveGame(true);
  }
  async field(e) {
    if (e.k === 'monolith' && G.flags[e.id]) return say('El monolito resuena con una luz serena.'); if (e.k === 'brasero' && G.flags[e.id]) return say('El fuego del orbe no pide leña. Da un calor bueno.'); if (e.k === 'bobina' && G.flags[e.id]) return say('La bobina zumba parejo. Ya no se va a apagar.');
    const K = FIELD[e.k], w = !e.hondo && G.arsenal.find(K.ok), o = !w && K.orbe && G.orbes[K.orbe] ? K.orbe : '', hint = e.hondo ? 'Agua honda, negra y revuelta. Un arma no alcanzaría a helarla; el invierno entero, tal vez.' : e.lava ? K.hint.replace('La corriente no deja cruzar.', 'Un río de lava corta el camino.').replace('detenerla', 'enfriarla') : K.hint; if (!w && !o) return say(hint); if (await choose(K.ask(w ? wName(w) : 'el Orbe de ' + TYPES[o].n).replace(' de el ', ' del '), ['Sí', 'No']) !== 0) return;
    const X = e.x * 16 + 8, Y = e.y * 16 + 4; this.fx = { w, o, x: X, y: Y, t: 0 }; await tween(420, t => this.fx.t = t); sfx(K.s); buzz(60, .7); Parts.burst(e.k === 'freeze' ? o || w.t.find(t => t === 'hielo' || t === 'agua') : K.c, X, Y, 26, 1.8); this.quake = 260; await tween(200, t => this.fx.t = 1 + t); this.fx = null; G.flags[e.id] = 1;
    if (e.k === 'monolith') { const s = { x: X, y: Y }; for (let i = 0; i < 3; i++) { Parts.burst('luz', s.x, s.y - 10, 16, 1.4); sfx('luz'); await wait(260); } await say(e.msg || 'El monolito despierta. A lo lejos, una puerta de piedra se abre.'); }
    else if (e.k === 'freeze') { for (const [a, b] of e.tiles) { this.frozen.add(a + ',' + b); Parts.burst('hielo', a * 16 + 8, b * 16 + 8, 8, 1); sfx('hielo'); await wait(130); } this.ents = this.ents.filter(q => q !== e); await say(e.lava ? 'La lava se volvió roca oscura. Ya se puede cruzar.' : 'El agua se volvió hielo firme. Ya se puede cruzar.'); }
    else if (e.k === 'brasero' || e.k === 'bobina') { this.ents = this.ents.filter(q => !(q.k === 'gate' && this.gateOpen(q))); await say(tx(e.msg)); } else { this.ents = this.ents.filter(q => q.id !== e.id); await wait(200); } saveGame(true);
  }
  async rune(e) {
    if (G.flags.puerta_runas) return say(`La runa de ${TYPES[e.t].n} brilla en calma.`); if (this.runes.includes(e.n)) return say(`La runa de ${TYPES[e.t].n} ya está encendida.`); Parts.burst(e.t, e.x * 16 + 8, e.y * 16 - 4, 16, 1.2); sfx(e.t);
    if (e.n !== this.runes.length) { await wait(300); this.runes = []; sfx('deny'); return say('Las runas se apagan. Ese no era el orden.'); } this.runes.push(e.n); await wait(250); if (this.runes.length === 4) { G.flags.puerta_runas = 1; sfx('door'); this.ents = this.ents.filter(q => q.id !== 'puerta_runas'); await say('Las cuatro runas arden juntas. La reja del santuario se abre.'); saveGame(true); }
  }
  async vein(e) {
    if ((G.vein[e.id] || 0) > G.steps) return say('La veta está agotada. Con el tiempo volverá a crecer.'); const w = G.arsenal.find(q => PESADO.includes(q.f)) || G.arsenal[0]; this.fx = { w, x: e.x * 16 + 8, y: e.y * 16, t: 0 };
    for (let i = 0; i < 3; i++) { await tween(170, t => this.fx.t = t); sfx('forja'); this.quake = 90; Parts.burst('forja', e.x * 16 + 8, e.y * 16 + 4, 7, 1.2); } this.fx = null; G.vein[e.id] = G.steps + 450; const n = ri(1, 2) + (PESADO.includes(w.f) ? 1 : 0); addItem(e.metal, n); sfx('item'); this.show = { id: e.metal, t: Clock.t }; const z = WILD[this.map.id], core = chance(30) ? wpick(z.t) : 'forja';
    await say(`¡Extrajiste ${ITEMS[e.metal].n} ×${n}!`); if (core !== 'forja') { const id = 'nucleo_' + core; addItem(id); this.show = { id, t: Clock.t }; await say(`Entre la roca había un ${ITEMS[id].n}.`); } this.show = null;
  }
  async anvil(e) {
    const id = e.anvil; G.last = { map: this.map.id, x: this.p.x, y: this.p.y }; if (!G.flags['anvil_' + id]) { G.flags['anvil_' + id] = 1; sfx('anvil'); Parts.burst('fuego', e.x * 16 + 8, e.y * 16, 20, 1.4); await wait(500); await say('El Yunque despierta. Desde ahora puedes viajar entre los yunques que hayas activado.'); }
    for (; ;) {
      const c = await choose(`Yunque${!$E && this.map.name.startsWith('Fragua') ? this.map.name.slice(6) : ''}. ¿Qué necesitas?`, ['Reparar y guardar', 'Forjar un arma', 'Cofre de Armas', 'Viajar', 'Mejorar un arma', ...(hayFusion() ? ['Fusionar dos armas'] : []), ...(G.flags.fin ? ['Partida Plus'] : []), 'Nada más']);
      if (c === 0) await this.repairAll(e); else if (c === 1) await run(new ForgeScene()); else if (c === 2) await run(new BoxScene()); else if (c === 3) { const to = await run(new MapScene(this, true)); if (to) { sfx('evo'); await fadeOut(400, '#ffffff'); this.goAnvil(to); saveGame(true); worldMusic(); await wait(150); await fadeIn(400); return; } } else if (c === 4) await mejorar(); else if (c === 5 && hayFusion()) await fusionar(); else if (G.flags.fin && c === 5 + hayFusion()) { if (await ofrecePlus(this)) return; } else return;
    }
  }
  async repairAll(e) { sfx('heal'); Parts.burst('fuego', e.x * 16 + 8, e.y * 16, 24, 1.6); this.glow = 1; await tween(700, t => this.glow = 1 - t); this.glow = 0; descansa(); const ok = saveGame(true); await say(ok ? 'Recuperaste tu vida y tus armas brillan como nuevas. La partida quedó guardada.' : 'Recuperaste tu vida y tus armas brillan como nuevas.'); }

  /* ---------- dibujo ---------- */
  at(o) { const t = o === this.p || o === this.fol ? this.p.t : o.tt ?? 1; return o.mv || o === this.fol ? [lerp(o.ox, o.x, Math.min(1, t)) * 16, lerp(o.oy, o.y, Math.min(1, t)) * 16] : [o.x * 16, o.y * 16]; }
  draw(cx, dt) {
    const m = this.map, W = View.W, H = View.H, p = this.p, [px0, py0] = this.at(p), mw = m.w * 16, mh = m.h * 16; const cax = mw <= W ? (mw - W) / 2 : clamp(px0 + 8 - W / 2, 0, mw - W), cay = mh <= H ? (mh - H) / 2 : clamp(py0 + 4 - H / 2 - this.alza(px0, py0), 0, mh - H); let qx = 0; if (this.quake > 0) { this.quake -= dt; if (!OPTS.calm) qx = Math.round(Math.sin(Clock.t / 18) * 2); } const cam = this.cam = { x: par(cax) + qx, y: par(cay) };
    box(0, 0, W, H, m.indoor ? '#100c18' : '#182818'); cx.save(); cx.translate(-cam.x, -cam.y); const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y), sw = Math.min(mw - sx, W), sh = Math.min(mh - sy, H); if (sw > 0 && sh > 0) cx.drawImage(this.ground, sx, sy, sw, sh, sx, sy, sw, sh);
    const x0 = Math.max(0, Math.floor(cam.x / 16) - 1), x1 = Math.min(m.w - 1, Math.ceil((cam.x + W) / 16) + 1), y0 = Math.max(0, Math.floor(cam.y / 16) - 1), y1 = Math.min(m.h - 1, Math.ceil((cam.y + H) / 16) + 2), L_ = [], T = Clock.t, lf = Math.floor(T / 260) % 8, sway = Math.floor(T / 620);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const g = m.g[y][x], o = m.o[y][x], X = x * 16, Y = y * 16; if (g === 'w' || g === 'l') { if (this.frozen.has(x + ',' + y)) cx.drawImage(frozenTile(g), X, Y); else cx.drawImage(Tiles.liquid(g, (lf + x * 3 + y) % 8), X, Y); } else if (g === 'x' && this.frozen.has(x + ',' + y)) cx.drawImage(escarcha(), X, Y);
      if (m.cintas) { const c = cinta(m, x, y); if (c) cx.drawImage(bandaTile(c, OPTS.calm ? 0 : Math.floor(T / 70) % 8), X, Y); }
      if (o === ' ' || o === '#') continue; if (o === 'H' || o === 'J') cx.drawImage(Tiles.tall(m.biome, o === 'J', (sway + x + (y >> 1)) & 3 ? 0 : 1), X, Y - 2); else if (o === 'f' || o === 'm') cx.drawImage(Tiles.obj(o, m.biome, o === 'f' ? ((x * 7 + y * 3) % 4) * 2 + ((sway + x) & 1) : 0), X, Y - 16);
      else if (o === 'T') L_.push([Y + 16, 0, Tiles.tree(m.biome, arbol(m.biome, hash2(x, y))), X - 14, Y - 37]); else L_.push([Y + 15, 0, Tiles.obj(o, m.biome, o === 'L' ? sway & 1 : o === 'A' ? (lf + x) & 1 : 'Esu'.includes(o) ? Math.floor(hash2(x, y, 3) * 21) : 0), X, Y - 16]);
    }
    for (const q of m.props) { if (q.si && !q.si()) continue; const im = q.kind === 'house' ? Tiles.house(q.w, q.h, q.dx, q.roof, q.icon) : q.kind === 'temple' ? Tiles.temple(!!G.flags[q.flag], m.biome) : DIBUJO[q.kind] ? DIBUJO[q.kind](m.biome, !q.flag || !!G.flags[q.flag]) : Tiles.keep(); L_.push([(q.y + q.h) * 16 - 1, 0, im, q.x * 16 - 2, q.kind === 'house' ? q.y * 16 - 12 : q.kind === 'temple' ? q.y * 16 + 2 : DIBUJO[q.kind] ? (q.y + q.h) * 16 - DIBUJO.alto[q.kind] : q.y * 16 - 16]); }
    if (this.mark && this.mark.t < 500) { const r = 7 - this.mark.t / 120, X = this.mark.x * 16 + 8, Y = this.mark.y * 16 + 8; cx.fillStyle = '#ffffff'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cx.fillRect(Math.round(X + a * r - 1), Math.round(Y + b * r - 1), 2, 2); }
    for (const e of this.ents) { if (e.k === 'warp' && !e.ver || e.k === 'escena' || e.x < x0 - 1 || e.x > x1 + 1 || e.y < y0 - 1 || e.y > y1 + 2) continue; if (e.look) L_.push([this.at(e)[1] + 16, 1, e]); else { const st = e.k === 'chest' || e.k === 'monolith' ? +!!G.flags[e.id] : e.k === 'vein' ? +((G.vein[e.id] || 0) > G.steps) : e.k === 'rune' ? +(!!G.flags.puerta_runas || this.runes.includes(e.n)) : e.k === 'forge' || e.k === 'freeze' ? sway & 1 : 0; L_.push([e.y * 16 + (e.ver ? 0 : 16), 0, DIBUJO.ent[e.dib || e.ver || e.k] ? DIBUJO.ent[e.dib || e.ver || e.k](e, T) : Tiles.ent(e.k, st, m.biome, { c: e.k === 'vein' ? ITEMS[e.metal].ic[1] : e.k === 'rune' ? e.t : e.c, t: e.t }), e.x * 16 - 4, e.y * 16 - 24]); } }
    L_.push([py0 + 16.5, 1, p]); L_.sort((a, b) => a[0] - b[0]);
    for (const l of L_) { if (l[1] === 0) cx.drawImage(l[2], l[3], l[4]); else this.person(cx, l[2]); }
    Ambiente.aves(this, cx, T); Parts.draw(cx); if (this.fx) { const f = this.fx, im = f.o ? orbeIcon(f.o) : weaponSprite(f.w, 40), t = f.t; cx.save(); if (f.o) { cx.globalAlpha = Math.min(1, 2 - t); cx.drawImage(im, Math.round(f.x - 12), Math.round(f.y - 34 + Math.min(1, t) * 14)); cx.restore(); } else { cx.translate(f.x, f.y - 6); cx.rotate(t < 1 ? -1.3 + t * t * 1.9 : .6); if (t > 1) cx.globalAlpha = 2 - t; cx.drawImage(im, -14, -34); cx.restore(); } }
    this.noche(cx, m, cam, W, H, T, [x0, x1, y0, y1], px0, py0); Ambiente.ojos(this, cx, T, [x0, x1, y0, y1], px0, py0);
    if (this.haces) this.luces(cx, T);
    for (const e of this.ents) { const s = e.k === 'npc' && Misiones.signo(e); if (!s) continue; const [X, Y] = this.at(e), y = Y - 24 + (T % 900 < 450 ? 0 : 1); box(X + 4, y, 9, 11, '#485870'); box(X + 3, y + 1, 11, 9, '#485870'); box(X + 4, y + 1, 9, 9, '#ffffff'); box(X + 7, y + 11, 3, 1, '#485870'); textC(s, X + 9, y - 1, s === '!' ? '#d84830' : '#3080c0', null); }
    for (const q of this.emotes) { const [X, Y0] = this.at(q.e), Y = Y0 - 5, k = Math.min(1, (T - q.t) / 120); box(X + 2, Y - 20 - k * 4, 12, 13, '#28202c'); box(X + 3, Y - 19 - k * 4, 10, 11, '#ffffff'); box(X + 7, Y - 9 - k * 4, 3, 3, '#ffffff'); text('!', X + 7, Y - 20 - k * 4, '#d83828'); } cx.restore(); Ambiente.niebla(m, cx, cam, W, H, T); this.air(cx, m, cam, W, H, T); if (this.glow > 0) { cx.globalAlpha = this.glow * .6; box(0, 0, W, H, '#ffe8b0'); cx.globalAlpha = 1; }
    if (this.rojo > 0) { const g = .3 + (OPTS.calm ? 0 : Math.sin(T / 90) * .05); cx.globalAlpha = g * this.rojo; box(0, 0, W, H, '#a00820'); cx.globalAlpha = 1; }
    this.hud(cx, W, H, T); if (this.wipeT > 0) this.wipe(cx, W, H, this.wipeT);
  }
  /* al acercarse a algo muy alto, la mirada sube con él */
  alza(x, y) { let k = 0; for (const q of this.map.props) if (q.alza && (!q.si || q.si())) { const d = Math.hypot(x + 8 - (q.x + q.w / 2) * 16, (y - (q.y + q.h) * 16) * 1.1) / 16, t = clamp((7 - d) / 4, 0, 1); k = Math.max(k, q.alza * t * t * (3 - 2 * t)); } return k; }
  /* haces de luz: un núcleo blanco y una orilla que respira */
  luces(cx, T) {
    const k = OPTS.calm ? 0 : Math.floor(T / 180) % 2; for (const [a, b, c, d] of this.haces.T) { const x = Math.min(a, c) * 16 + 8, y = Math.min(b, d) * 16 + 9, w = Math.abs(a - c) * 16, h = Math.abs(b - d) * 16; for (const [g, q, col] of [[9 + k, .16, '#ffe8a0'], [5, .4, '#fff0b8'], [1.5, .95, '#ffffff']]) { cx.globalAlpha = q; w ? box(x, y - g / 2, w, g, col) : box(x - g / 2, y, g, h, col); } } cx.globalAlpha = 1;
  }
  person(cx, o) {
    if (o.duerme) { const [X, Y] = this.at(o), im = charSprite(o.look, 'down', 0); shadow(cx, X + 8, Y + 11, 12, 4); cx.save(); cx.translate(par(X) + 22, par(Y) + 1); cx.rotate(Math.PI / 2); cx.drawImage(im, 0, 0); cx.restore(); if (o.manta) cx.drawImage(cobija(o.manta), par(X) + 1, par(Y) + 2); if (!o.caido && Clock.t % 2400 < 1600) text('z', X + 18, Y - 8 - (Clock.t % 2400) / 200, '#c8b8ff', '#201830'); return; }
    const [X, Y] = this.at(o), me = o === this.p, look = me ? G.look : o.look, t = me ? o.t : o.tt ?? 1, fr = o.mv && !this.sliding ? (t < .5 ? 1 + ((me ? o.n : o.x + o.y) & 1) : 0) : 0; const A = me ? empunadas(G.arsenal, G.manos).filter(Boolean) : o.armas ??= armasDe(o); shadow(cx, X + 8, Y + 14, 6, 2); if (A.length) armasMapa(cx, look, A, o.dir, fr, X, Y, true); cx.drawImage(charSprite(look, o.dir, fr, me || A.length > 0), par(X) - 2, par(Y) - 11.5); if (A.length) armasMapa(cx, look, A, o.dir, fr, X, Y, false);
    const gx = Math.round(X / 16), gy = Math.round(Y / 16), c = this.map.o[gy]?.[gx]; if (c === 'H' || c === 'J') cx.drawImage(Tiles.tall(this.map.biome, c === 'J', 1), 0, 11, 16, 7, par(X), par(Y) + 9, 16, 7);
  }
  /* La penumbra de Zaah: se pinta una capa oscura, se le abren círculos de luz escalonados y se multiplica sobre el mundo */
  noche(cx, m, cam, W, H, T, [x0, x1, y0, y1], hx, hy) {
    const N = Hora.tinta(penumbra(m.biome), m.biome), k = this.sombra; if (!k || k.width !== W || k.height !== H) this.sombra = mk(W, H); const c = this.sombra.getContext('2d'); c.globalCompositeOperation = 'source-over'; px(c, 0, 0, W, H, N[1]); c.globalCompositeOperation = 'lighten';
    const luz = (x, y, r, col) => { const im = halo(col, r); c.drawImage(im, Math.round(x - cam.x - im.width / 2), Math.round(y - cam.y - im.height / 2)); }, foco = OPTS.calm ? 0 : Math.sin(T / 700);
    luz(hx + 8, hy + 6, EN_GUERRA() && !m.indoor ? 84 : 96, N[0]);
    for (let y = Math.max(0, y0 - 3); y <= Math.min(m.h - 1, y1 + 3); y++) for (let x = Math.max(0, x0 - 3); x <= Math.min(m.w - 1, x1 + 3); x++) { if (m.o[y][x] === 'A') luz(x * 16 + 8, y * 16 - 4, 56 + Math.round(foco * 2 + (x & 1)), '#ffc088'); if (m.o[y][x] === 'L') luz(x * 16 + 8, y * 16 + 2, 62 + Math.round(foco + (x & 1)), '#ffe4b8'); if (m.g[y][x] === 'l' && (x + y) % 2 === 0 && !this.frozen.has(x + ',' + y)) luz(x * 16 + 8, y * 16 + 8, 40, '#ffc89c'); }
    for (const q of m.props) if (q.kind === 'carreta' || q.si && !q.si()) continue; else if (q.kind === 'quemada') luz((q.x + q.w / 2) * 16, (q.y + q.h) * 16 - 8, 44, '#d88860'); else if (q.kind === 'house' && EN_GUERRA()) luz((q.x + q.dx + .8) * 16, (q.y + q.h) * 16 - 4, 50, '#ffc890'); else if (q.kind === 'house') { const Y = (q.y + q.h) * 16; luz(q.x * 16 + 12, Y - 18, 34, '#ffd8a4'); luz((q.x + q.w) * 16 - 12, Y - 18, 34, '#ffd8a4'); luz((q.x + q.w / 2) * 16, Y, 42, '#ffd8a4'); } else luz((q.x + q.w / 2) * 16, (q.y + q.h) * 16, 52, q.luz || (q.kind === 'temple' ? '#c8f0ff' : '#e8c4a0'));
    if (this.llama > 0) luz(hx + 8, hy + 2, 64, '#ffd898');
    for (const e of this.ents) { const l = LUCES[e.k]; if (l) luz(e.x * 16 + 8, e.y * 16 + 4, l[0], l[1]); } Vida.luces(this, luz);
    { const q = AFUERA.has(m.biome) ? Hora.oscuro() : 0; if (q > .1) { c.globalCompositeOperation = 'multiply'; px(c, 0, 0, W, H, mix('#ffffff', '#b4bce4', Math.round(q * 8) / 8)); } }
    cx.globalCompositeOperation = 'multiply'; cx.drawImage(this.sombra, cam.x, cam.y); cx.globalCompositeOperation = 'source-over';
  }
  /* Partículas y luz ambiental de cada zona */
  air(cx, m, cam, W, H, T) {
    const b = m.indoor && m.biome === 'interior' ? null : m.biome, S = { pradera: EN_GUERRA() ? [34, 9, 12, ['#a8a4a8', '#787480', '#d8d0c8'], 1] : [16, 6, 7, ['#ffffff', '#fff0a0'], 1], bosque: EN_GUERRA() ? [26, 4, 9, ['#8c9488', '#687468', '#a8b890'], 1] : [22, 3, -3, ['#e8ff90', '#a8f080'], 2], volcan: [30, 7, -22, ['#ffb040', '#ff7030', '#ffe080'], 0], ruinas: [54, -9, 26, ['#ffffff', '#e0f0ff'], 0], bastion: EN_GUERRA() ? [28, 11, 12, ['#b0a4b0', '#847c8c'], 1] : [18, 11, 12, ['#ffb8d8', '#ffe0ee'], 1], santuario: [20, 1, -5, ['#88d8ff', '#c8a8ff'], 2], puerto: [16, 14, 3, ['#ffffff', '#d8e8f0'], 1], gruta: [26, 34, 2, ['#c8d8d0', '#90a8a4'], 0], raices: [20, 2, 4, ['#d0ff88', '#ff8098'], 2], anegado: [26, 0, -9, ['#a8fff0', '#68c8d8'], 2], canon: [30, 26, 3, ['#f0d0a0', '#d8a878'], 0], mina: [18, 4, 6, ['#e8c898', '#b89068'], 2], horno: [38, 5, -26, ['#ffb040', '#ff7030', '#ffe080'], 0], glaciar: [30, -4, 9, ['#ffffff', '#c0e8ff'], 2] }[b] || BIOMA[b]?.air;
    if (b === 'pradera' || b === 'bastion') for (let i = 0; i < 3; i++) { const c = cloudShade(i), x = ((T * .006 + i * 260 - cam.x) % 700 + 900) % 700 - 180, y = ((i * 170 - cam.y) % 420 + 560) % 420 - 100; cx.drawImage(c, Math.round(x), Math.round(y)); }
    if (S) for (let i = 0; i < S[0]; i++) { const h = hash2(i, 5), k = hash2(i, 9), sp = .6 + k, x = ((h * 997 + T / 1000 * S[1] * sp * 2 + Math.sin(T / 900 + i) * 8 - cam.x) % (W + 20) + W + 20) % (W + 20) - 10, y = ((k * 991 + T / 1000 * S[2] * sp - cam.y) % (H + 20) + H + 20) % (H + 20) - 10; const tw = S[4] === 2 ? .5 + .5 * Math.sin(T / 420 + i * 2) : 1; if (tw < .25) continue; cx.globalAlpha = tw * .9; const s = S[4] === 1 && i % 3 ? .5 : k > .6 ? 1.5 : 1; cx.fillStyle = S[3][i % S[3].length]; cx.fillRect(par(x), par(y), s, s); } cx.globalAlpha = 1;
    const v = { pradera: EN_GUERRA() ? ['rgba(20,16,30,0)', 'rgba(8,6,18,.5)'] : null, bastion: EN_GUERRA() ? ['rgba(20,16,30,0)', 'rgba(10,6,22,.48)'] : null, puerto: EN_GUERRA() ? ['rgba(20,26,34,0)', 'rgba(6,10,20,.5)'] : null, bosque: ['rgba(8,40,40,0)', EN_GUERRA() ? 'rgba(4,14,18,.56)' : 'rgba(6,30,40,.42)'], volcan: ['rgba(255,120,40,.05)', 'rgba(80,10,20,.38)'], santuario: ['rgba(40,60,140,0)', 'rgba(6,8,32,.6)'], gruta: ['rgba(40,30,30,0)', 'rgba(8,6,14,.6)'], raices: ['rgba(20,40,20,0)', 'rgba(4,12,10,.62)'], anegado: ['rgba(20,80,90,0)', 'rgba(2,14,26,.6)'], canon: ['rgba(255,200,120,.05)', 'rgba(90,30,20,.3)'], mina: ['rgba(60,40,20,0)', 'rgba(10,6,6,.62)'], horno: ['rgba(255,110,40,.07)', 'rgba(50,6,12,.56)'], glaciar: ['rgba(160,210,255,0)', 'rgba(10,24,60,.5)'], ruinas: ['rgba(200,230,255,0)', 'rgba(60,100,160,.2)'], interior: ['rgba(255,220,160,.06)', 'rgba(40,16,20,.34)'] }[m.biome] || BIOMA[m.biome]?.vig; if (v) cx.drawImage(Tiles.get(`vig${m.biome}${W}_${H}${EN_GUERRA()}`, W, H, c => { const g = c.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, Math.max(W, H) * .68); g.addColorStop(0, v[0]); g.addColorStop(1, v[1]); c.fillStyle = g; c.fillRect(0, 0, W, H); }), 0, 0);
  }
  hud(cx, W, H, T) {
    cx.save(); cx.translate(View.sl, 0); if (G.arsenal.length) { box(4, 4, 74, 12, 'rgba(24,28,44,.72)'); empunadas(G.arsenal, G.manos).filter(Boolean).forEach((w, i) => { box(6 + i * 7, 6, 6, 8, TYPES[w.t[0]].c); if (w.t[1]) box(9 + i * 7, 6, 3, 8, TYPES[w.t[1]].c); }); hpBar(22, 7, 53, G.vida, false); }
    if (G.repel > 0) { cx.drawImage(itemIcon('humo'), 60, 2); text(String(G.repel), 77, 4, '#ffffff', SH_L); } if (this.llama > 0) { const c = this.llama > 15 || T % 500 < 250 ? '#ffd870' : '#ff7048', x = G.repel > 0 ? 100 : 80; box(x + 1, 9, 5, 5, '#f08030'); box(x + 2, 6, 3, 6, c); box(x + 3, 4, 1, 3, '#fff4c0'); text(String(this.llama), x + 9, 4, c, SH_L); } cx.restore(); if (!View.touch && !this.busy) { const k = conTeclas() ? 62 : 41; buttonT(W - k - 4, 3, k, 17, 'Menú', false, { c: '#5c4c80' }, 'Esc'); zone(W - k - 6, 1, k + 4, 21, () => this.openMenu()); }
    if (this.banner != null) { const t = this.banner, k = Math.min(1, t / 260, Math.max(0, (2300 - t) / 260)); if (t > 2300) this.banner = null; else { const w = textW(this.map.name) + 34, x = (W - w) / 2, y = -26 + k * 48; win(x, y, w, 22, 'forja'); textC(this.map.name, W / 2, y + 5, '#fff0d0', '#281820'); } }
    if (this.show) { const s = this.show, X = W / 2, Y = H * .34, k = Math.min(1, (T - s.t) / 260); grueso(cx, cx => { for (let i = 0; i < 10; i++) { const a = i * .628 + T / 1300; cx.fillStyle = `rgba(255,240,170,${.28 * k})`; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(a) * 76 * k, Y + Math.sin(a) * 76 * k); cx.lineTo(X + Math.cos(a + .3) * 76 * k, Y + Math.sin(a + .3) * 76 * k); cx.fill(); } }); const im = s.w ? weaponSprite(s.w, 64) : s.id ? itemIcon(s.id) : orbeIcon(s.orbe), z = s.w ? 64 : s.id ? 32 : 48; cx.drawImage(im, Math.round(X - z * k / 2), Math.round(Y - z * k / 2 + Math.sin(T / 300) * 2), Math.round(z * k), Math.round(z * k)); }
  }
  wipe(cx, W, H, t) {
    if (OPTS.calm) { cx.globalAlpha = t; box(0, 0, W, H, '#0c0c18'); cx.globalAlpha = 1; return; } if (t < .4) { const f = Math.abs(Math.sin(t / .4 * Math.PI * 2)); cx.globalAlpha = f * .85; box(0, 0, W, H, '#ffffff'); cx.globalAlpha = 1; return; } const k = (t - .4) / .6, n = 9, h = Math.ceil(H / n); for (let i = 0; i < n; i++) { const w = Math.min(W, Math.max(0, k * 1.35 - i * .035) * W); box(i & 1 ? W - w : 0, i * h, w, h, '#0c0c18'); if (w > 0 && w < W) box(i & 1 ? W - w - 3 : w, i * h, 3, h, '#ffd860'); }
  }
}
/* Penumbra por zona: [luz junto al Portador, sombra a lo lejos] */
const NOCHE = { pradera: ['#ece0dc', '#a8a4c8'], bosque: ['#d8e0d4', '#8498ac'], volcan: ['#f0d8d0', '#a88498'], ruinas: ['#dce4f8', '#98a8d4'], bastion: ['#e8dcec', '#a094c0'], interior: ['#fff0e0', '#b8988c'], santuario: ['#ececff', '#9ca4d8'], puerto: ['#e8e4dc', '#98a0bc'], gruta: ['#f0e4d8', '#6c6478'], raices: ['#dce8cc', '#5c6c64'], anegado: ['#d8f4f0', '#5c7c9c'], canon: ['#f8e4d0', '#b88c90'], mina: ['#f8e4c8', '#645050'], horno: ['#f8dccc', '#7c5060'], glaciar: ['#e8f4ff', '#7890c0'] };
for (const z in BIOMA) NOCHE[z] = BIOMA[z].noche;
/* con Zaah en guerra, a cielo abierto oscurece de verdad: la luz la pones tú, las antorchas y las puertas */
const _pen = {}, penumbra = z => { const N = NOCHE[z] || NOCHE.pradera; if (!EN_GUERRA()) return N; return _pen[z] ??= z === 'interior' ? [N[0], mix(N[1], '#3c2c34', .34)] : AFUERA.has(z) ? [mix(N[0], '#b0a8b4', .1), mix(N[1], '#2a2848', .3)] : [N[0], mix(N[1], '#201c30', .22)]; };
const cobija = i => Tiles.fino('cobija' + i, 19, 13, P => { const C = i === 1 ? ['#8c7064', '#6c5048', '#4c3834', '#2c2022'] : ['#6c7484', '#4c5464', '#363c4c', '#20222e']; P.area(0, 2, 37, 23, (x, y) => { const e = (x < 2 || x > 34 ? 2 : 0) + vn(x / 5, 2) * 2; if (y < 2 + e || y > 24 - e) return 0; if (y < 3.2 + e || y > 23 - e || x < 1 || x > 35) return TINTA; const v = vn(x / 7, y / 3); return x % 12 < 2 ? C[3] : y < 8 ? C[0] : v > .62 ? C[0] : v < .32 ? C[2] : C[1]; }); });
/* los rivales también traen sus dos armas en las manos */
const armasDe = o => (tandas((TR[o.t]?.party || []).slice(0, 2).map(([f, t, lv, x]) => ({ f, t: x?.ley ? ['mito', LEY[x.ley].t2] : x?.fus ? [t, x.fus] : [t], st: x?.st ?? stageFor(lv), relic: !!x?.relic, ley: x?.ley, fus: x?.fus ? 1 : 0 })), TR[o.t]?.n_ || 1)[0] || []).filter(Boolean);
/* mezcla de árboles por zona: sobre todo verdes, algunos dorados, con fruta o en flor */
const arbol = (b, h) => EN_GUERRA() && ['pradera', 'bosque', 'puerto'].includes(b) ? h < (b === 'bosque' ? .22 : .42) ? 8 + Math.floor(h * 97) % 4 : Math.floor(h * 41) % 4 : b === 'pradera' ? h < .3 ? 0 : h < .58 ? 1 : h < .7 ? 4 : h < .78 ? 5 : h < .89 ? 6 : 7 : b === 'bosque' ? h < .8 ? Math.floor(h * 5) : 4 : Math.floor(h * 4);
const LUCES = { raiz: [22, '#e0a890'], pena: [24, '#f0c890'], brasero: [30, '#ffd098'], urna: [26, '#c8e8ff'], montacargas: [30, '#ffe0a0'], fiera: [46, '#ffe0c0'], palanca: [20, '#c8d8e8'], raizn: [26, '#e0a0b0'], forge: [58, '#ffd8a0'], anvil: [28, '#dcb498'], monolith: [40, '#c8f0ff'], rune: [22, '#c8f0ff'], brillo: [26, '#fff4c0'], gate: [26, '#ffe8b8'], throne: [44, '#fff0c8'] };
const halo = (col, r) => Tiles.get('halo' + col + r, r * 2, r * 2, c => { const n = 9; for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) { const d = Math.hypot(x + .5, y + .5) / r; if (d > 1) continue; const t = Math.min(1, (1 - d) * 1.5), k = Math.floor(t * n + (((x + r) + (y + r) & 1) ? .3 : -.1)) / n; if (k > 0) px(c, r + x, r + y, 1, 1, mix('#807898', col, Math.min(1, k))); } });
/* escarcha rayada sobre el hielo: se puede caminar sin resbalar */
const escarcha = () => Tiles.fino('escarcha', 16, 16, P => P.area(0, 0, 32, 32, (x, y) => { const v = vn(x / 7, y / 5), r = (x + y * 2) % 9; return r < 2 ? (v > .5 ? '#f4fcff' : '#dceef8') : v > .62 ? '#c8dcea' : v > .36 ? '#a8c0d4' : '#8ca8c0'; }));
const frozenTile = g => Tiles.hd('fz' + g, 16, 16, (c, cv) => { const p = g === 'w' ? ['#ffffff', '#c8ecfc', '#98d0f0', '#70acd8'] : ['#8c7c84', '#645860', '#4c4048', '#302830']; px(c, 0, 0, 16, 16, p[1]); px(c, 0, 0, 16, 1, p[0]); px(c, 0, 15, 16, 1, p[3]); for (let i = 0; i < 7; i++) { px(c, 2 + i, 10 - i, 2, 1, p[0]); px(c, 7 + i, 13 - i, 1, 1, p[2]); } if (g === 'l') { px(c, 3, 4, 4, 1, '#e86830'); px(c, 7, 5, 1, 3, '#e86830'); px(c, 11, 10, 3, 1, '#c84820'); } patina(cv); });
const cloudShade = i => Tiles.fino('cloud' + i, 180, 90, P => { const R = mulberry(i + 40), b = Array.from({ length: 6 }, () => [80 + R() * 200, 56 + R() * 68, 44 + R() * 40]), q = u32('#102848') & 0xffffff | 0x20000000; P.area(0, 0, 360, 180, (x, y) => b.some(([a, d, r]) => Math.hypot(x - a, (y - d) * 1.7) < r + vn(x / 9, y / 9) * 14) ? q : 0); });
