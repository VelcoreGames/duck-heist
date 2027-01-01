// La vara de los jefes: el mismo piloto pelea contra cada uno con el motor de verdad.
//   NODE_PATH=$(npm root -g) node tools/jefes_prueba.cjs dureza <dirección> [veces] [dificultad] [pc|cel] [mini,sub,boss | ids]
// Cada jefe sale en su piso, en su sala, con el arma y los objetos que se suelen llevar ahí. El piloto ve dos de cada tres avisos y balas,
// se quita de lo que ve y dispara sin parar. No muere: se apunta cuánto le pegan y cuánto tarda. GUARDA=archivo guarda la medida; CONTRA=archivo la compara.
const { chromium } = require('playwright'), fs = require('fs');
const [, , QUE = 'dureza', U = 'http://127.0.0.1:5199', N = '4', DIF = 'normal', DONDE = 'pc', CUALES = 'mini,sub,boss'] = process.argv;
const PC = { viewport: { width: 1280, height: 720 } }, CEL = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

const PELEA = async ({ ids, veces, dif }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), C = await import('/src/game/constants.ts'), M = await import('/src/game/mapgen.ts'), X = await import('/src/game/bossExpansion.ts'), J = await import('/src/tren/jefes.ts'), P = await import('/src/jefes/peligro.ts').catch(() => null);
  const AN = C.CANVAS_WIDTH, AL = C.CANVAS_HEIGHT, S = C.GameState, sale = [];
  // Con qué se suele llegar a cada piso.
  const ARMA = ['quack_blaster', 'feather_gun', 'bread_boomerang', 'quack_laser', 'quack_laser', 'plasma_baker'], GUSTO = { bread_boomerang: 120 };
  for (const id of ids) for (let n = 0; n < veces; n++) {
    let r0 = n * 7919 + 13 + id.length * 31, q0 = n * 104729 + 7; const dado = s => () => { const k = s === 0 ? (r0 = (r0 + 0x6d2b79f5) | 0) : (q0 = (q0 + 0x6d2b79f5) | 0); let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Math.random = dado(0); const suerte = dado(1), def = X.bossDef(id), tier = X.MINIBOSSES[id] ? 'mini' : X.SUBBOSSES[id] ? 'sub' : 'boss', piso = Math.min(5, def.floorBand);
    const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'JEFE' + n; e.difficulty = dif; G.startGame(e); e.lastInput = 'keyboard';
    e.map = M.generateMap(piso, e.run.seed); e.contents = new Map(); e.projectiles = []; e.seenRoomKeys = []; G.enterRoom(e, e.map.startKey, null);
    const tipo = { mini: 'MINIBOSS', sub: 'SUBBOSS', boss: 'BOSS' }[tier], k = [...e.map.rooms].find(([, r]) => r.type === tipo)?.[0] ?? e.map.bossKey; G.enterRoom(e, k, null);
    const c = G.getContentOf(e), s = e.map.rooms.get(k), viejo = c.enemies.find(q => q.isBoss), sc = G.floorScale(piso, s.distance); c.enemies.length = 0; const q = G.makeBossEnemy(def, id, tier, sc); if (viejo) { q.x = viejo.x + viejo.size / 2 - q.size / 2; } c.enemies.push(q); c.seDanCuenta = 0;
    const p = e.player, B = e.bindings; p.weapons = [{ ...D.WEAPONS[ARMA[piso]] }, null]; p.activeWeapon = 0; p.items = []; p.x = AN / 2 - 7; p.y = AL - 70; const w = p.weapons[0], gusto = GUSTO[w.id] ?? 150;
    const ojo = new WeakMap(), ve = o => { if (!ojo.has(o)) ojo.set(o, suerte() < .66); return ojo.get(o); }; let f = 0, golpes = 0, giro = 1, quieto = 0, ux = 0, uy = 0, antes = null; const de = {};
    for (; f < 60 * 150 && q.hp > 0 && c.enemies.includes(q); f++) {
      e.state = S.PLAYING; e.floorIntroTimer = 0; e.bossIntroTimer = 0; e.transition.active = false; const px = p.x + 7, py = p.y + 8, bx = q.x + q.size / 2, by = q.y + q.size / 2;
      const todos = c.enemies.filter(o => o.hp > 0 && !J.intocable(o)).map(o => ({ q: o, x: o.x + o.size / 2, y: o.y + o.size / 2 })).map(o => ({ ...o, d: Math.hypot(o.x - px, o.y - py) })).sort((a, b) => a.d - b.d), t = todos[0]; let mx = 0, my = 0; if (!t) break;
      const vuelo = w.rayo || w.cerca ? 0 : Math.min(30, t.d / w.projectileSpeed), v0 = antes?.get(t.q.id); e.mouseX = t.x + (v0 ? (t.x - v0[0]) * vuelo : 0); e.mouseY = t.y + (v0 ? (t.y - v0[1]) * vuelo : 0); antes = new Map(todos.map(o => [o.q.id, [o.x, o.y]]));
      if (f % 240 === 239) giro = -giro; const rx = (t.x - px) / (t.d || 1), ry = (t.y - py) / (t.d || 1), r = Math.max(-1, Math.min(1, (t.d - gusto - t.q.size / 2 + 8) / 45)); mx = -ry * giro + rx * r * 1.2; my = rx * giro + ry * r * 1.2;
      for (const o of todos) if (o.d < Math.min(62, gusto * .75) + o.q.size / 2 - 8) { mx -= (o.x - px) / 26; my -= (o.y - py) / 26; }
      mx += px < 60 ? 1 : px > AN - 60 ? -1 : 0; my += py < 60 ? 1 : py > AL - 60 ? -1 : 0; let urge = null;
      for (const b of e.projectiles) { if (b.friendly || !ve(b)) continue; const dx = px - b.x, dy = py - b.y, v2 = b.vx * b.vx + b.vy * b.vy || .01, tt = (dx * b.vx + dy * b.vy) / v2; if (tt < 0 || tt > 34) continue; const ax = dx - b.vx * tt, ay = dy - b.vy * tt, a = Math.hypot(ax, ay), R = 20 + Math.max(0, (b.radius ?? 4) - 4); if (a > R) continue;
        const v = Math.sqrt(v2), lado = a > 1 ? 1 : 0, qx = lado ? ax / a : -b.vy / v, qy = lado ? ay / a : b.vx / v, peso = 3.4 * (1 - tt / 44); mx += qx * peso; my += qy * peso; if (tt < 9 && a < R - 6) urge = [qx, qy]; }
      for (const a of c.airStrikes ?? []) { if (a.impacted || !ve(a)) continue; const d = Math.hypot(px - a.x, py - a.y); if (d > a.radius + 14) continue; mx += (px - a.x) / (d || 1) * 2.6; my += (py - a.y) / (d || 1) * 2.6; if (a.warning + a.fall < 9 && d < a.radius) urge = [(px - a.x) / (d || 1), (py - a.y) / (d || 1)]; }
      for (const o of P?.peligros(c, q, px, py) ?? []) { if (!ve(o.o)) continue; const h = o.huye(px, py); if (!h) continue; mx += h[0] * 3.2; my += h[1] * 3.2; if (o.falta < 9 && h[2]) urge = [h[0], h[1]]; }
      if (quieto > 12) { const z = f * 2.4; mx = Math.cos(z); my = Math.sin(z); }
      const anda = (x, y) => { const m = Math.hypot(x, y) || 1; e.keys[B.moveLeft] = x / m < -.38; e.keys[B.moveRight] = x / m > .38; e.keys[B.moveUp] = y / m < -.38; e.keys[B.moveDown] = y / m > .38; };
      if (p.dashCooldown <= 0) { if (urge) { anda(...urge); G.handleDash(e); } else if (t.d < 26) { anda(px - t.x, py - t.y); G.handleDash(e); } }
      if (Math.hypot(mx, my) < .15) for (const k of [B.moveLeft, B.moveRight, B.moveUp, B.moveDown]) e.keys[k] = false; else anda(mx, my); e.mouseDown = true;
      p.hp = p.maxHp; const g = e.run.dmgTaken, balas = e.projectiles.filter(b => !b.friendly).map(b => [b.x + b.vx, b.y + b.vy, b.type]); G.updateEngine(e);
      const quita = e.run.dmgTaken - g; if (quita > 0) { golpes++; const X = p.x + 7, Y = p.y + 8, b = balas.find(b => Math.hypot(b[0] - X, b[1] - Y) < 22), que = b ? 'bala' : (c.airStrikes ?? []).some(a => a.impacted && Math.hypot(a.x - X, a.y - Y) < a.radius + 4) ? 'bomba' : P?.quePego?.(c, q, X, Y) ?? (Math.hypot(bx - X, by - Y) < q.size / 2 + 18 ? 'cuerpo' : 'otra'); de[que] = (de[que] ?? 0) + 1; }
      quieto = Math.abs(p.x - ux) + Math.abs(p.y - uy) < .3 ? quieto + 1 : 0; ux = p.x; uy = p.y;
    }
    sale.push({ id, tier, piso, seg: f / 60, golpes, de, acabo: q.hp <= 0 });
  }
  return sale;
};

(async () => {
  const b = await chromium.launch(), abre = async cel => { const x = await b.newContext(cel ? CEL : PC), p = await x.newPage(); p.on('pageerror', e => console.log('FALLA', String(e).slice(0, 300))); await p.route('**/*supabase*/**', r => r.abort()); await p.goto(U + '/duck-heist'); await p.waitForTimeout(900); return p; };
  if (QUE === 'dureza') {
    const p = await abre(DONDE === 'cel'), todos = await p.evaluate(async () => { const X = await import('/src/game/bossExpansion.ts'); return { mini: Object.keys(X.MINIBOSSES), sub: Object.keys(X.SUBBOSSES), boss: Object.keys(X.BOSSES).filter(id => X.BOSSES[id].tren === undefined) }; }); await p.close();
    const ids = CUALES.split(',').flatMap(c => todos[c] ?? [c]), HILOS = +(process.env.HILOS ?? 3), lotes = []; for (let i = 0; i < ids.length; i += 6) lotes.push(ids.slice(i, i + 6)); const r = [];
    await Promise.all(Array.from({ length: HILOS }, async () => { const p = await abre(DONDE === 'cel'); for (let l; (l = lotes.shift());) r.push(...await p.evaluate(PELEA, { ids: l, veces: +N, dif: DIF })); }));
    if (process.env.GUARDA) fs.writeFileSync(process.env.GUARDA, JSON.stringify(r)); const antes = process.env.CONTRA ? JSON.parse(fs.readFileSync(process.env.CONTRA)) : null;
    const junta = l => { const s = (f, d = l) => d.reduce((a, x) => a + f(x), 0) / (d.length || 1); return { golpes: s(x => x.golpes), seg: s(x => x.seg), acabo: s(x => +x.acabo) }; }, n2 = v => v.toFixed(2);
    const linea = (t, f) => { const x = junta(r.filter(f)), a = antes && junta(antes.filter(f)); console.log(`${t.padEnd(16)} golpes ${n2(x.golpes)}${a ? ` (antes ${n2(a.golpes)}, ×${n2(x.golpes / (a.golpes || 1))})` : ''} · ${x.seg.toFixed(0)} s${a ? ` (antes ${a.seg.toFixed(0)})` : ''} · por minuto ${n2(x.golpes / x.seg * 60)}${a ? ` (antes ${n2(a.golpes / a.seg * 60)})` : ''}${x.acabo < 1 ? ` · sin acabar ${Math.round((1 - x.acabo) * 100)}%` : ''}`); };
    for (const t of ['mini', 'sub', 'boss']) { if (!r.some(x => x.tier === t)) continue; linea(t, x => x.tier === t); for (let i = 0; i < 6; i++) if (r.some(x => x.tier === t && x.piso === i)) linea(`  piso ${i + 1}`, x => x.tier === t && x.piso === i); }
    if (process.env.ESTILOS) for (const [k, l] of Object.entries(JSON.parse(process.env.ESTILOS))) linea(k, x => l.includes(x.id));
    const de = {}; for (const x of r) for (const [k, v] of Object.entries(x.de)) de[k] = (de[k] ?? 0) + v; console.log('qué pega:', de); if (process.env.UNO) for (const id of ids) linea(id.slice(0, 15), x => x.id === id);
  }
  await b.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
