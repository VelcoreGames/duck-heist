// La vara de La banda: que nadie sea mucho más fácil ni más difícil que el pollito, y que se pueda jugar con los cinco.
//   NODE_PATH=$(npm root -g) node tools/banda_prueba.cjs vara  http://127.0.0.1:5199 [atracos] [quienes] [cel]
//   NODE_PATH=$(npm root -g) node tools/banda_prueba.cjs juega http://127.0.0.1:5199 [carpeta para capturas]
// "vara": el mismo piloto juega los mismos atracos con cada quien, en Normal. Se mueve, esquiva balas (no todas: se le va una de
// cada tres), guarda la distancia que pide su arma y usa su aparato. Se comparan golpes recibidos y tiempo de pelea por piso
// contra el pollito: ±20 %. "juega": con botones de verdad, en PC y en celular (en el archivo, más abajo).
const { chromium } = require('playwright');
const [, , QUE = 'vara', U = 'http://127.0.0.1:5199', N = '', SOLO = '', DONDE = 'pc'] = process.argv;
// La sala del celular mide distinto: se mide en las dos.
const CEL = DONDE === 'cel', PC = { viewport: { width: 1280, height: 720 } }, CELULAR = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
const TODOS = ['pollito', 'radio', 'bolillo', 'tupper', 'ganzua'];

const VARA = async ({ quien, desde, cuantos }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), M = await import('/src/game/mapgen.ts'), C = await import('/src/game/constants.ts'), At = await import('/src/atraco/alerta.ts'), S = C.GameState;
  // A qué distancia se pelea con cada arma.
  const GUSTO = { breadcrumb_shotgun: 90, bread_boomerang: 120 };
  const pisos = [0, 1, 2, 3, 4, 5].map(() => ({ salas: 0, cuadros: 0, golpes: 0 })), atoradas = [], porAtraco = [];
  for (let n = desde; n < desde + cuantos; n++) {
    // La suerte sale del número de atraco: la misma versión del juego da siempre la misma medida.
    let r = n * 7919 + 13; Math.random = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'BANDA' + n; e.difficulty = 'normal';
    e.banda = { liberados: ['radio', 'bolillo', 'tupper', 'ganzua'], escogido: quien, marcas: [] }; G.startGame(e, quien); const gusto = GUSTO[e.player.weapons[0].id] ?? 150, todo = [0, 0];
    for (let piso = 0; piso < 6; piso++) {
      const P = pisos[piso]; if (piso) { e.map = M.generateMap(piso, e.run.seed); e.contents = new Map(); e.projectiles = []; At.subeAlerta(e, 'piso'); G.enterRoom(e, e.map.startKey, null); }
      e.state = S.PLAYING; e.floorIntroTimer = 0;
      for (const [k, s] of [...e.map.rooms].sort((a, b) => a[1].distance - b[1].distance)) {
        if (!['COMBAT', 'CHALLENGE', 'MINIBOSS', 'SUBBOSS', 'BOSS'].includes(s.type)) continue;
        G.enterRoom(e, k, null); e.transition.active = false; e.projectiles = []; const c = G.getContentOf(e), jefe = ['MINIBOSS', 'SUBBOSS', 'BOSS'].includes(s.type), g0 = e.run.dmgTaken, antes = new Map(), ojo = new WeakMap();
        e.player.damageMultiplier = (1 + piso * .22) * (jefe ? 3 : 1); let f = 0, fin = 0, quieto = 0, ux = 0, uy = 0, giro = 1; const tope = 60 * 80;
        for (; f < tope && !s.cleared; f++) {
          const p = e.player, px = p.x + 7, py = p.y + 8; if (p.hp < 3) p.hp = p.maxHp;
          const vivos = c.enemies.filter(q => q.hp > 0).map(q => ({ q, x: q.x + q.size / 2, y: q.y + q.size / 2 })).map(o => ({ ...o, d: Math.hypot(o.x - px, o.y - py) })).sort((a, b) => a.d - b.d), t = vivos[0]; let mx = 0, my = 0; if (t) fin = f;
          e.mouseDown = !!t;
          if (t) {
            // Apunta a donde va a estar.
            const w = e.player.weapons[e.player.activeWeapon], v0 = antes.get(t.q.id), vuelo = w.rayo ? 0 : Math.min(30, t.d / w.projectileSpeed); e.mouseX = t.x + (v0 ? (t.x - v0[0]) * vuelo : 0); e.mouseY = t.y + (v0 ? (t.y - v0[1]) * vuelo : 0);
            if (f % 240 === 239) giro = -giro; const rx = (t.x - px) / (t.d || 1), ry = (t.y - py) / (t.d || 1), r = Math.max(-1, Math.min(1, (t.d - gusto - t.q.size / 2 + 8) / 45)); mx = -ry * giro + rx * r * 1.2; my = rx * giro + ry * r * 1.2;
            for (const o of vivos) if (o.d < Math.min(62, gusto * .75) + o.q.size / 2 - 8) { mx -= (o.x - px) / 26; my -= (o.y - py) / 26; }
          }
          antes.clear(); for (const o of vivos) antes.set(o.q.id, [o.x, o.y]);
          mx += px < 60 ? 1 : px > C.CANVAS_WIDTH - 60 ? -1 : 0; my += py < 60 ? 1 : py > C.CANVAS_HEIGHT - 60 ? -1 : 0;
          let urge = null;
          for (const b of e.projectiles) { if (b.friendly) continue; if (!ojo.has(b)) ojo.set(b, Math.random() < .66); if (!ojo.get(b)) continue;
            const dx = px - b.x, dy = py - b.y, v2 = b.vx * b.vx + b.vy * b.vy || .01, tt = (dx * b.vx + dy * b.vy) / v2; if (tt < 0 || tt > 34) continue; const ax = dx - b.vx * tt, ay = dy - b.vy * tt, a = Math.hypot(ax, ay); if (a > 20) continue;
            const v = Math.sqrt(v2), lado = a > 1 ? 1 : 0, qx = lado ? ax / a : -b.vy / v, qy = lado ? ay / a : b.vx / v, peso = 3.4 * (1 - tt / 44); mx += qx * peso; my += qy * peso; if (tt < 9 && a < 14) urge = [qx, qy]; }
          if (quieto > 12) { const z = f * 2.4; mx = Math.cos(z); my = Math.sin(z); }
          const K = e.bindings, anda = (x, y) => { const m = Math.hypot(x, y) || 1; e.keys[K.moveLeft] = x / m < -.38; e.keys[K.moveRight] = x / m > .38; e.keys[K.moveUp] = y / m < -.38; e.keys[K.moveDown] = y / m > .38; };
          // El esquive: de una bala que ya llega. Bolillo lo usa para lo suyo, embestir al que tenga a mano si no vienen balas; de una bala también se quita.
          if (p.dashCooldown <= 0 && t) { if (urge) { anda(...urge); G.handleDash(e); } else if (quien === 'bolillo' && t.d > 24 && t.d < 84 && !t.q.isBoss && !e.projectiles.some(b => !b.friendly && Math.hypot(b.x - px, b.y - py) < 70)) { anda(t.x - px, t.y - py); G.handleDash(e); } else if (quien !== 'bolillo' && t.d < 26) { anda(px - t.x, py - t.y); G.handleDash(e); } }
          anda(mx, my);
          const cerca = vivos.filter(o => o.d < 130).length, balas = e.projectiles.filter(b => !b.friendly && Math.hypot(b.x - px, b.y - py) < 84).length; if (p.activeItemCooldown <= 0 && (quien === 'radio' ? vivos.length > 1 || jefe : cerca > 2 || balas > 2)) G.handleActiveItem(e);
          e.keys[K.interact] = false; e.swap = e.activeSwap = null; G.updateEngine(e); if (e.state !== S.PLAYING) e.state = S.PLAYING; e.transition.active = false; if (e.currentKey !== k) break;
          quieto = Math.abs(p.x - ux) + Math.abs(p.y - uy) < .3 ? quieto + 1 : 0; ux = p.x; uy = p.y;
          if (f % 900 === 899) { p.x = C.CANVAS_WIDTH / 2; p.y = 200; }
        }
        if (f >= tope) { atoradas.push(`${n}:${piso + 1}:${s.type}:${c.enemies.map(q => q.type)}`); c.enemies.length = 0; s.cleared = true; }
        P.salas++; P.cuadros += fin; P.golpes += e.run.dmgTaken - g0; todo[0] += e.run.dmgTaken - g0; todo[1] += fin;
      }
    }
    porAtraco.push(todo);
  }
  return { pisos, atoradas, porAtraco };
};

(async () => {
  if (/\/src\/game\/constants\.ts\?t=/.test(await (await fetch(U + '/src/game/engine.ts')).text())) { console.log(`${U}: reinicia el servidor de pruebas, tiene cambios a medias`); process.exit(2); }
  const nav = await chromium.launch(); let mal = 0;
  if (QUE === 'vara') {
    const cuantos = +(N || 12), quienes = SOLO && SOLO !== 'todos' ? ['pollito', ...SOLO.split(',').filter(q => q !== 'pollito')] : TODOS, t0 = Date.now(), tramo = 4, pide = [];
    for (let i = 0; i < cuantos; i += tramo) for (const q of quienes) pide.push([q, i]); const da = Object.fromEntries(quienes.map(q => [q, []]));
    await Promise.all([0, 1, 2, 3].map(async () => { const c = await nav.newContext(CEL ? CELULAR : PC), p = await c.newPage(); p.on('pageerror', x => { mal++; console.log('error:', x.message.slice(0, 200)); }); await p.addInitScript(() => { window.AudioContext = window.webkitAudioContext = undefined; }); await p.goto(U + '/src/game/constants.ts'); for (let x; (x = pide.shift());) da[x[0]].push(await p.evaluate(VARA, { quien: x[0], desde: x[1], cuantos: Math.min(tramo, cuantos - x[1]) })); }));
    const R = Object.fromEntries(quienes.map(q => [q, { pisos: [0, 1, 2, 3, 4, 5].map(i => ['cuadros', 'golpes'].map(k => da[q].reduce((o, r) => o + r.pisos[i][k], 0) / cuantos)), atoradas: da[q].flatMap(r => r.atoradas), por: da[q].flatMap(r => r.porAtraco) }])), base = R.pollito, suma = (r, j) => r.pisos.reduce((o, p) => o + p[j], 0), pc = v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`.padStart(5);
    for (const q of quienes) {
      const r = R[q], dg = suma(r, 1) / suma(base, 1) - 1, dt = suma(r, 0) / suma(base, 0) - 1, ok = Math.abs(dg) <= .2 && Math.abs(dt) <= .2 && r.atoradas.length < cuantos / 4, m = r.por.map(x => x[0]), media = m.reduce((a, b) => a + b, 0) / m.length, error = Math.sqrt(m.reduce((a, b) => a + (b - media) ** 2, 0) / m.length / m.length) / media; if (!ok) mal++;
      console.log(`${ok ? '✓' : '✗'} ${q.padEnd(8)} golpes por piso ${(suma(r, 1) / 6).toFixed(1)} ${pc(dg)} (±${Math.round(error * 100)}) · pelea por piso ${(suma(r, 0) / 360).toFixed(0)} s ${pc(dt)} · por piso: ${r.pisos.map(([t, g]) => `${g.toFixed(1)}/${(t / 60).toFixed(0)}s`).join(' ')}${r.atoradas.length ? ` · sin terminar ${r.atoradas.length}: ${r.atoradas.slice(0, 3).join(' | ')}` : ''}`);
    }
    console.log(`${cuantos} atracos por cabeza · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await nav.close(); process.exitCode = mal ? 1 : 0;
})();
