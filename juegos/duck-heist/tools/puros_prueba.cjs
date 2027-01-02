// Cuánto aguanta una partida completa de Puros jefes: el mismo piloto de los jefes, pero aquí sí muere, escoge cajas y compra en el mercado.
//   NODE_PATH=$(npm root -g) node tools/puros_prueba.cjs <dirección> [partidas] [dificultad] [pc|cel]
// Ve dos de cada tres avisos y balas, se quita de lo que ve y dispara sin parar. Dice hasta qué pelea llega, cuánto dura cada una y quién lo tumba.
const { chromium } = require('playwright');
const [, , U = 'http://127.0.0.1:5199', N = '24', DIF = 'normal', DONDE = 'pc'] = process.argv;
const PC = { viewport: { width: 1280, height: 720 } }, CEL = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

const PARTIDAS = async ({ cuales, dif, tope }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), C = await import('/src/game/constants.ts'), J = await import('/src/tren/jefes.ts'), P = await import('/src/jefes/peligro.ts');
  const AN = C.CANVAS_WIDTH, AL = C.CANVAS_HEIGHT, S = C.GameState, sale = [];
  const FUERZA = { quack_blaster: 22, breadcrumb_shotgun: 43, feather_gun: 38, bread_boomerang: 50, rubber_duck_cannon: 51, baguette_launcher: 50, quack_laser: 52, golden_egg_revolver: 48, tactical_toaster: 42, egg_cannon: 51, baguette_sniper: 53, plasma_baker: 55, homing_crumbs: 38, bread_sword: 52, quack_katana: 56, dough_hammer: 50, rolling_bat: 47, butter_knives: 46, giant_fork: 54, mixer_saw: 49, toothpick_crossbow: 46, brulee_torch: 44, popcorn_pot: 47, zap_microwave: 56 }, GUSTO = { breadcrumb_shotgun: 90, bread_boomerang: 120, bread_sword: 34, quack_katana: 42, dough_hammer: 44, rolling_bat: 34, butter_knives: 28, giant_fork: 60, mixer_saw: 32, brulee_torch: 58 };
  for (const n of cuales) {
    let r0 = n * 7919 + 13, q0 = n * 104729 + 7; const dado = s => () => { const k = s === 0 ? (r0 = (r0 + 0x6d2b79f5) | 0) : (q0 = (q0 + 0x6d2b79f5) | 0); let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Math.random = dado(0); const suerte = dado(1), l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.difficulty = dif; e.soloJefes = true; G.startEndlessGame(e); e.lastInput = 'keyboard';
    const B = e.bindings, peleas = []; let ojo = new WeakMap(), f = 0, giro = 1, quieto = 0, ux = 0, uy = 0, antes = null, va = null, desde = 0; const ve = o => { if (!ojo.has(o)) ojo.set(o, suerte() < .66); return ojo.get(o); };
    for (; f < 60 * 60 * 60 && e.state !== S.GAME_OVER && e.endless.round <= tope; f++) {
      const p = e.player, c = G.getContentOf(e), fuerza = i => p.weapons[i] ? FUERZA[p.weapons[i].id] ?? 20 : 0;
      if (e.state === S.ENDLESS_REWARD) {
        const falta = p.maxHp - p.hp;
        if (e.endless.marketOpen) { const o = G.endlessMarketOptions(e); if (falta >= 1 && p.crumbs >= o[0].cost) { e.endless.marketIndex = 0; G.buyEndlessMarket(e); } else if (p.crumbs >= o[1].cost) { e.endless.marketIndex = 1; G.buyEndlessMarket(e); } else G.skipEndlessMarket(e); }
        else { const o = e.endless.rewardOptions, pan = o.findIndex(r => r.kind === 'heal'), arma = o.findIndex(r => r.kind === 'weapon' && (FUERZA[r.itemId] ?? 0) > Math.max(fuerza(0), fuerza(1))), cosa = o.findIndex(r => r.kind === 'item'); e.endless.rewardIndex = pan >= 0 && p.hp <= p.maxHp * .5 ? pan : arma >= 0 ? arma : Math.max(0, cosa); if (arma === e.endless.rewardIndex) p.activeWeapon = fuerza(0) < fuerza(1) ? 0 : 1; G.confirmEndlessReward(e); }
        G.updateEngine(e); continue;
      }
      if (fuerza(1 - p.activeWeapon) > fuerza(p.activeWeapon)) p.activeWeapon = 1 - p.activeWeapon;
      const vivos = c.enemies.filter(o => o.isBoss && o.hp > 0);
      if (vivos.length && va?.n !== e.endless.round) { va = { n: e.endless.round, quien: vivos.map(o => o.bossType), golpes: 0, hp: p.hp, de: {} }; desde = f; peleas.push(va); }
      if (va && !vivos.length && !va.seg) va.seg = (f - desde) / 60;
      const w = p.weapons[p.activeWeapon], gusto = GUSTO[w.id] ?? 150, px = p.x + 7, py = p.y + 8;
      const todos = c.enemies.filter(o => o.hp > 0 && !J.intocable(o)).map(o => ({ q: o, x: o.x + o.size / 2, y: o.y + o.size / 2 })).map(o => ({ ...o, d: Math.hypot(o.x - px, o.y - py) })).sort((a, b) => a.d - b.d), t = todos[0]; let mx = 0, my = 0;
      if (!t) { e.mouseDown = false; for (const k of [B.moveLeft, B.moveRight, B.moveUp, B.moveDown]) e.keys[k] = false; G.updateEngine(e); continue; }
      const vuelo = w.rayo || w.cerca ? 0 : Math.min(30, t.d / w.projectileSpeed), v0 = antes?.get(t.q.id); e.mouseX = t.x + (v0 ? (t.x - v0[0]) * vuelo : 0); e.mouseY = t.y + (v0 ? (t.y - v0[1]) * vuelo : 0); antes = new Map(todos.map(o => [o.q.id, [o.x, o.y]]));
      if (f % 240 === 239) giro = -giro; const rx = (t.x - px) / (t.d || 1), ry = (t.y - py) / (t.d || 1), r = Math.max(-1, Math.min(1, (t.d - gusto - t.q.size / 2 + 8) / 45)); mx = -ry * giro + rx * r * 1.2; my = rx * giro + ry * r * 1.2;
      for (const o of todos) if (o.d < Math.min(62, gusto * .75) + o.q.size / 2 - 8) { mx -= (o.x - px) / 26; my -= (o.y - py) / 26; }
      mx += px < 60 ? 1 : px > AN - 60 ? -1 : 0; my += py < 60 ? 1 : py > AL - 60 ? -1 : 0; let urge = null;
      for (const b of e.projectiles) { if (b.friendly || !ve(b)) continue; const dx = px - b.x, dy = py - b.y, v2 = b.vx * b.vx + b.vy * b.vy || .01, tt = (dx * b.vx + dy * b.vy) / v2; if (tt < 0 || tt > 34) continue; const ax = dx - b.vx * tt, ay = dy - b.vy * tt, a = Math.hypot(ax, ay), R = 20 + Math.max(0, (b.radius ?? 4) - 4); if (a > R) continue;
        const v = Math.sqrt(v2), lado = a > 1 ? 1 : 0, qx = lado ? ax / a : -b.vy / v, qy = lado ? ay / a : b.vx / v, peso = 3.4 * (1 - tt / 44); mx += qx * peso; my += qy * peso; if (tt < 9 && a < R - 6) urge = [qx, qy]; }
      for (const a of c.airStrikes ?? []) { if (a.impacted || !ve(a)) continue; const d = Math.hypot(px - a.x, py - a.y); if (d > a.radius + 14) continue; mx += (px - a.x) / (d || 1) * 2.6; my += (py - a.y) / (d || 1) * 2.6; if (a.warning + a.fall < 9 && d < a.radius) urge = [(px - a.x) / (d || 1), (py - a.y) / (d || 1)]; }
      for (const o of vivos.flatMap(b => P.peligros(c, b, px, py)) ?? []) { if (!ve(o.o)) continue; const h = o.huye(px, py); if (!h) continue; mx += h[0] * 3.2; my += h[1] * 3.2; if (o.falta < 9 && h[2]) urge = [h[0], h[1]]; }
      if (quieto > 12) { const z = f * 2.4; mx = Math.cos(z); my = Math.sin(z); }
      const anda = (x, y) => { const m = Math.hypot(x, y) || 1; e.keys[B.moveLeft] = x / m < -.38; e.keys[B.moveRight] = x / m > .38; e.keys[B.moveUp] = y / m < -.38; e.keys[B.moveDown] = y / m > .38; };
      if (p.dashCooldown <= 0) { if (urge) { anda(...urge); G.handleDash(e); } else if (t.d < 26) { anda(px - t.x, py - t.y); G.handleDash(e); } }
      if (Math.hypot(mx, my) < .15) for (const k of [B.moveLeft, B.moveRight, B.moveUp, B.moveDown]) e.keys[k] = false; else anda(mx, my); e.mouseDown = true;
      const g = e.run.dmgTaken, balas = e.projectiles.filter(b => !b.friendly).map(b => [b.x + b.vx, b.y + b.vy]); G.updateEngine(e);
      if (e.run.dmgTaken > g) { va.golpes++; const X = p.x + 7, Y = p.y + 8, que = balas.some(b => Math.hypot(b[0] - X, b[1] - Y) < 22) ? 'bala' : (c.airStrikes ?? []).some(a => a.impacted && Math.hypot(a.x - X, a.y - Y) < a.radius + 4) ? 'bomba' : vivos.map(b => P.quePego?.(c, b, X, Y)).find(Boolean) ?? 'cuerpo'; va.de[que] = (va.de[que] ?? 0) + 1; }
      quieto = Math.abs(p.x - ux) + Math.abs(p.y - uy) < .3 ? quieto + 1 : 0; ux = p.x; uy = p.y;
    }
    if (va && !va.seg) va.seg = (f - desde) / 60; sale.push({ n, llego: e.endless.round, min: f / 3600, peleas, arma: e.player.weapons.map(w => w?.id), items: e.player.items.length, cosas: [...e.player.items] });
  }
  return sale;
};

(async () => {
  const b = await chromium.launch(), r = [], lotes = []; for (let i = 0; i < +N; i += 2) lotes.push([i, i + 1].filter(x => x < +N).map(x => x + +(process.env.DESDE ?? 0)));
  await Promise.all(Array.from({ length: +(process.env.HILOS ?? 3) }, async () => { const x = await b.newContext(DONDE === 'cel' ? CEL : PC), p = await x.newPage(); p.on('pageerror', e => console.log('FALLA', String(e).slice(0, 300))); await p.route('**/*supabase*/**', r => r.abort()); await p.goto(U + '/duck-heist'); await p.waitForTimeout(900); for (let l; (l = lotes.shift());) r.push(...await p.evaluate(PARTIDAS, { cuales: l, dif: DIF, tope: +(process.env.TOPE ?? 60) })); }));
  const l = r.map(x => x.llego).sort((a, b) => a - b), en = q => l[Math.min(l.length - 1, Math.floor(l.length * q))], media = (v, f) => v.reduce((a, x) => a + f(x), 0) / (v.length || 1);
  console.log(`${DIF} ${DONDE}: llega a la pelea ${en(.5)} (de ${en(.1)} a ${en(.9)}, la mejor ${l.at(-1)}) · ${media(r, x => x.min).toFixed(1)} min`);
  const por = new Map(); for (const x of r) for (const q of x.peleas) por.set(q.n, [...(por.get(q.n) ?? []), { ...q, murio: q.n === x.llego }]);
  for (const [n, v] of [...por].sort((a, b) => a[0] - b[0])) if (v.length >= 3) console.log(`  ${String(n).padStart(2)} ${v[0].quien.length > 1 ? 'dos' : 'uno'} · ${media(v, q => q.seg).toFixed(0).padStart(3)} s · golpes ${media(v, q => q.golpes).toFixed(1)} · con ${media(v, q => q.hp).toFixed(1)} de vida · cae ${Math.round(media(v, q => +q.murio) * 100)}% de ${v.length}`);
  if (process.env.LARGA) { const x = [...r].sort((a, b) => b.llego - a.llego)[0]; console.log(`la más larga (${x.n}): ${x.arma.join(' y ')}, ${x.items} objetos: ${x.cosas.join(' ')}`); console.log('  ' + x.peleas.map(q => `${q.n}:${q.seg.toFixed(0)}s/${q.golpes}/${q.hp}`).join(' ')); }
  const tumba = {}; for (const x of r) { const k = x.peleas.at(-1)?.quien.join('+'); tumba[k] = (tumba[k] ?? 0) + 1; } console.log('lo tumban:', Object.entries(tumba).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x.join(' ')).join(' · '));
  const de = {}; for (const x of r) for (const q of x.peleas) for (const [k, v] of Object.entries(q.de)) de[k] = (de[k] ?? 0) + v; console.log('qué pega:', de); await b.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
