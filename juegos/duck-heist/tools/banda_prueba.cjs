// La vara de La banda: que nadie sea mucho más fácil ni más difícil que el pollito, y que se pueda jugar con los cinco.
//   NODE_PATH=$(npm root -g) node tools/banda_prueba.cjs vara  http://127.0.0.1:5199 [atracos] [quienes] [cel]
//   NODE_PATH=$(npm root -g) node tools/banda_prueba.cjs niveles http://127.0.0.1:5199 [atracos] [cuáles] [cel]
//   NODE_PATH=$(npm root -g) node tools/banda_prueba.cjs juega http://127.0.0.1:5199 [carpeta para capturas] [quienes] [pc|cel]
// "vara": el mismo piloto juega los mismos atracos con cada quien, en Normal. Se mueve, esquiva balas (no todas: se le va una de
// cada tres), guarda la distancia que pide su arma y usa su aparato. Se comparan golpes recibidos y tiempo de pelea por piso
// contra el pollito: ±20 %. "juega": con teclas y dedos de verdad, en PC y en celular: baja al piso donde está cada quien, abre su
// jaula, lo escoge en La banda, empieza otro atraco, usa lo suyo, guarda, recarga la página y sigue. Los guardias se quitan solos.
const { chromium } = require('playwright');
const [, , QUE = 'vara', U = 'http://127.0.0.1:5199', N = '', SOLO = '', DONDE = 'pc'] = process.argv;
// La sala del celular mide distinto: se mide en las dos.
const CEL = DONDE === 'cel', PC = { viewport: { width: 1280, height: 720 } }, CELULAR = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
const TODOS = ['pollito', 'radio', 'bolillo', 'tupper', 'ganzua'];

const VARA = async ({ quien, desde, cuantos, nivel = 0, dif = 'normal' }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), M = await import('/src/game/mapgen.ts'), C = await import('/src/game/constants.ts'), At = await import('/src/atraco/alerta.ts'), { FOODS } = await import('/src/game/itemRules.ts'), S = C.GameState;
  // A qué distancia se pelea con cada arma.
  const GUSTO = { breadcrumb_shotgun: 90, bread_boomerang: 120 };
  const pisos = [0, 1, 2, 3, 4, 5].map(() => ({ salas: 0, cuadros: 0, golpes: 0 })), atoradas = [], porAtraco = []; let vida = 0, cura = 0;
  for (let n = desde; n < desde + cuantos; n++) {
    // La suerte sale del número de atraco: la misma versión del juego da siempre la misma medida.
    let r = n * 7919 + 13; Math.random = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'BANDA' + n; e.difficulty = dif;
    e.banda = { liberados: ['radio', 'bolillo', 'tupper', 'ganzua'], escogido: quien, marcas: [] }; G.startGame(e, quien, nivel); vida = e.player.maxHp; const gusto = GUSTO[e.player.weapons[0].id] ?? 150, todo = [0, 0];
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
            const w = e.player.weapons[e.player.activeWeapon], v0 = antes.get(t.q.id), vuelo = w.rayo || w.cerca ? 0 : Math.min(30, t.d / w.projectileSpeed); e.mouseX = t.x + (v0 ? (t.x - v0[0]) * vuelo : 0); e.mouseY = t.y + (v0 ? (t.y - v0[1]) * vuelo : 0);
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
          e.keys[K.interact] = false; e.swap = e.activeSwap = null; const h0 = p.hp, g1 = e.run.dmgTaken; G.updateEngine(e); cura += Math.max(0, p.hp - h0 + e.run.dmgTaken - g1); if (e.state !== S.PLAYING) e.state = S.PLAYING; e.transition.active = false; if (e.currentKey !== k) break;
          quieto = Math.abs(p.x - ux) + Math.abs(p.y - uy) < .3 ? quieto + 1 : 0; ux = p.x; uy = p.y;
          if (f % 900 === 899) { p.x = C.CANVAS_WIDTH / 2; p.y = 200; }
        }
        if (f >= tope) { atoradas.push(`${n}:${piso + 1}:${s.type}:${c.enemies.map(q => q.type)}`); c.enemies.length = 0; s.cleared = true; }
        cura += c.pickups.reduce((a, q) => a + (FOODS[q.type]?.heal < 9 ? FOODS[q.type].heal : 0), 0); P.salas++; P.cuadros += fin; P.golpes += e.run.dmgTaken - g0; todo[0] += e.run.dmgTaken - g0; todo[1] += fin;
      }
    }
    porAtraco.push(todo);
  }
  return { pisos, atoradas, porAtraco, vida: vida + 5 * (nivel >= 5 ? 0 : G.DIFFICULTIES[dif].floorHeal), cura };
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
  if (QUE === 'niveles') {
    // Se busca: el pollito juega los mismos atracos en Normal, Difícil, Loco por el pan y los diez niveles. Lo que se compara son los golpes
    // que recibe por cada corazón que tiene en todo el atraco: con los que entra, lo que cura bajar de piso y la comida que sueltan.
    const cuantos = +(N || 12), va = [['Normal', { dif: 'normal' }], ['Difícil', { dif: 'hard' }], ['Loco por el pan', { dif: 'mad' }], ...Array.from({ length: 10 }, (_, i) => [`Nivel ${i + 1}`, { nivel: i + 1 }])].filter(([n]) => !SOLO || SOLO === 'todos' || SOLO.split(',').some(q => n.toLowerCase().includes(q.toLowerCase())) || n === 'Normal'), t0 = Date.now(), pide = [], tramo = 4;
    for (let i = 0; i < cuantos; i += tramo) for (const [n, c] of va) pide.push([n, i, c]); const da = Object.fromEntries(va.map(([n]) => [n, []]));
    await Promise.all([0, 1, 2, 3].map(async () => { const c = await nav.newContext(CEL ? CELULAR : PC), p = await c.newPage(); p.on('pageerror', x => { mal++; console.log('error:', x.message.slice(0, 200)); }); await p.addInitScript(() => { window.AudioContext = window.webkitAudioContext = undefined; }); await p.goto(U + '/src/game/constants.ts'); for (let x; (x = pide.shift());) da[x[0]].push(await p.evaluate(VARA, { quien: 'pollito', desde: x[1], cuantos: Math.min(tramo, cuantos - x[1]), ...x[2] })); }));
    const mide = n => { const por = da[n].flatMap(r => r.porAtraco), g = por.map(x => x[0]), media = g.reduce((a, b) => a + b, 0) / g.length, error = Math.sqrt(g.reduce((a, b) => a + (b - media) ** 2, 0)) / g.length; const vida = da[n][0].vida + da[n].reduce((a, r) => a + r.cura, 0) / g.length; return { golpes: media, vida, dureza: media / vida, error: error / media, pelea: por.reduce((a, x) => a + x[1], 0) / g.length / 3600, atoradas: da[n].flatMap(r => r.atoradas) }; }, base = mide('Normal').dureza;
    const R = Object.fromEntries(va.map(([n]) => [n, mide(n)])); let antes = 0;
    for (const [n] of va) { const r = R[n]; console.log(`${n.padEnd(16)} dureza ×${(r.dureza / base).toFixed(2)} (±${Math.round(r.error * 100)}%) · golpes ${r.golpes.toFixed(0)} · corazones ${r.vida.toFixed(0)} · pelea ${r.pelea.toFixed(1)} min${r.atoradas.length ? ` · sin terminar ${r.atoradas.length}: ${r.atoradas.slice(0, 2).join(' | ')}` : ''}`); }
    // Ningún nivel puede salir más fácil que el de abajo; el margen es el error de la medida.
    for (const [n] of va) if (/^Nivel/.test(n)) { if (R[n].dureza < antes * .93) { mal++; console.log(`✗ ${n} sale más fácil que el anterior`); } antes = Math.max(antes, R[n].dureza); }
    if (R['Nivel 10'] && R['Loco por el pan'] && R['Nivel 10'].dureza > R['Loco por el pan'].dureza * 1.25) { mal++; console.log('✗ el nivel 10 pasa por más de un cuarto a Loco por el pan'); }
    console.log(`${cuantos} atracos por fila · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  if (QUE === 'juega') {
    const T = { izq: 'a', der: 'd', arr: 'w', aba: 's' }, V = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] }, t0 = Date.now();
    const PIEZA = { pollito: [5, 'quack_blaster'], radio: [5, 'homing_crumbs'], bolillo: [6, 'breadcrumb_shotgun'], tupper: [7, 'bread_boomerang'], ganzua: [4, 'tactical_toaster'] }, NOMBRE = { pollito: 'Pollito', radio: 'Radio', bolillo: 'Bolillo', tupper: 'Doña Tupper', ganzua: 'Ganzúa' };
    const recorre = async (quien, cel) => {
      const c = await nav.newContext(cel ? CELULAR : PC), p = await c.newPage(), fallas = [], quienes = N ? `${N}/${cel ? 'cel' : 'pc'}-${quien}` : '', foto = n => N ? p.screenshot({ path: `${quienes}-${n}.png` }) : null, es = (que, va, debe) => { if (JSON.stringify(va) !== JSON.stringify(debe)) fallas.push(`${que}: sale ${JSON.stringify(va)} y debe ser ${JSON.stringify(debe)}`); };
      p.on('pageerror', x => fallas.push('error: ' + x.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') fallas.push('consola: ' + m.text().slice(0, 200)); });
      // La auditoría del juego tiene su propia prueba; aquí solo se usa su puerta al motor.
      await p.route('**/src/game/selftest.ts*', r => r.fulfill({ contentType: 'text/javascript', body: 'export const runSelfChecks = () => ({ passed: 0, failures: [], manifest: { count: 0, entries: [] } });' }));
      await p.addInitScript(() => (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))));
      const abre = async () => { await p.waitForSelector('.mn-guarida', { timeout: 20000 }); await p.addStyleTag({ content: 'details{display:none!important}' }); await p.evaluate(() => { window.duckHeistEngine.testing = false; }); };
      const cdp = cel ? await c.newCDPSession(p) : null, dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
      const centro = async l => { const r = await l.boundingBox(); if (!r) throw new Error('no se ve el botón'); return [r.x + r.width / 2, r.y + r.height / 2]; };
      const boton = async id => { const l = p.locator('[data-capa]').last().locator(`[data-id="${id}"]`).first(); await l.waitFor({ timeout: 6000 }).catch(() => { throw new Error(`no está el botón ${id}`); }); await p.waitForTimeout(120); const [x, y] = await centro(l); if (cel) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(260); };
      const dice = () => p.evaluate(() => [...document.querySelectorAll('[data-capa]')].pop()?.innerText.replace(/\s+/g, ' ') ?? '');
      const motor = (f, a) => p.evaluate(`(async () => { const G = await import('/src/game/engine.ts'), C = await import('/src/game/constants.ts'), e = window.duckHeistEngine; return (${f})(e, G, C, ${JSON.stringify(a ?? null)}); })()`);
      const hasta = async (f, que, ms = 6000) => { await p.waitForFunction(f, null, { timeout: ms }).catch(async () => { throw new Error(`${que} (${await motor('e => `${e.state} piso ${e.map.floorIndex + 1} vida ${e.player.hp}`')})`); }); };
      const camina = async (d, ms) => { if (!cel) { await p.keyboard.down(T[d]); await p.waitForTimeout(ms); await p.keyboard.up(T[d]); return; } const [x, y] = await centro(p.locator('.pt-palanca')); await dedo('touchStart', x, y); await dedo('touchMove', x + V[d][0] * 46, y + V[d][1] * 46); await p.waitForTimeout(ms); await dedo('touchEnd'); };
      const aprieta = async q => { if (!cel) { await p.keyboard.press({ usar: 'e', esquivar: 'Shift', aparato: ' ' }[q], { delay: 70 }); return; } const [x, y] = await centro(p.locator({ usar: '.pt-usar', esquivar: '.pt-esquivar', aparato: '.pt-cuac' }[q])); await dedo('touchStart', x, y); await p.waitForTimeout(70); await dedo('touchEnd'); };
      const salta = async () => { for (let i = 0; i < 30; i++) { if (await motor('e => e.state') === 'PLAYING') { await p.waitForTimeout(500); return; } if (cel) await p.touchscreen.tap(420, 110); else await p.keyboard.press('Enter'); await p.waitForTimeout(250); } throw new Error('la entrada no terminó'); };
      // Deja la sala sin guardias y a quien juega en su lugar; lo demás lo hacen los botones.
      const baja = async () => { await motor(`(e, G) => { G.enterRoom(e, e.map.bossKey, null); e.transition.active = false; const c = G.getContentOf(e), s = e.map.rooms.get(e.currentKey); c.enemies.length = 0; s.cleared = true; e.projectiles.length = 0; c.stairs = { x: 300, y: 250, unlocked: true, glow: 1 }; e.player.x = 240; e.player.y = 252; e.player.iFrames = 1e6; e.state = 'PLAYING'; e.onStateChange?.(e.state); }`); await p.waitForTimeout(400);
        const antes = await motor('e => e.map.floorIndex'); for (let i = 0; i < 12 && await motor('e => e.state') === 'PLAYING' && await motor('e => e.map.floorIndex') === antes; i++) { await camina('der', 110); if (cel ? await p.locator('.pt-usar').count() : true) await aprieta('usar'); await p.waitForTimeout(150); }
        await hasta(`window.duckHeistEngine.map.floorIndex === ${antes + 1}`, 'no bajó de piso', 9000); await salta(); };
      const pausaYSal = async () => { if (cel) { const [x, y] = await centro(p.locator('.pt-pausa')); await p.touchscreen.tap(x, y); } else await p.keyboard.press('Escape'); await p.waitForTimeout(450); await boton('salir'); await boton('aceptar'); await p.waitForSelector('.mn-guarida', { timeout: 6000 }); };
      try {
        await p.goto(U + (cel ? '/duck-heist-movil' : '/duck-heist') + '?auditoria=1'); await abre();
        await boton('atraco'); es('el plan empieza con el pollito', /Entra Pollito/.test(await dice()), true);
        const piso = { radio: 1, bolillo: 2, tupper: 3, ganzua: 4 }[quien];
        if (piso) {
          await boton('entrar'); await salta(); await motor(`(e) => { e.map.floorIndex = ${piso - 1}; }`); await baja();
          const celda = await motor(`(e, G) => { const k = [...e.map.rooms].find(([, r]) => r.preso); if (!k) return null; G.enterRoom(e, k[0], null); e.transition.active = false; const c = G.getContentOf(e), j = c.jaula, d = k[1].doors[0]; c.enemies.length = 0; k[1].cleared = true; e.projectiles.length = 0; const v = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[d]; e.player.x = j.x - 7 + v[0] * 110; e.player.y = j.y - 30 + v[1] * 100; e.player.iFrames = 1e6; e.state = 'PLAYING'; e.onStateChange?.(e.state); return [k[1].preso, d]; }`);
          es('en la celda está', celda?.[0], quien); await p.waitForTimeout(500); await foto('1-celda'); const rumbo = { N: 'aba', S: 'arr', W: 'der', E: 'izq' }[celda[1]];
          for (let i = 0; i < 12 && !await motor('(e, G) => G.getContentOf(e).jaula.abierta'); i++) { await camina(rumbo, 130); if (cel ? await p.locator('.pt-usar').count() : true) await aprieta('usar'); await p.waitForTimeout(120); }
          es('abrió la jaula', await motor('(e, G) => G.getContentOf(e).jaula.abierta > 0'), true); await p.waitForTimeout(350); await foto('2-libre'); es('quedó guardado al momento', await p.evaluate(() => JSON.parse(localStorage.duckheist_banda ?? 'null')?.liberados), [quien]);
          await p.waitForTimeout(2200); await motor('e => { e.swap = e.activeSwap = null; }'); await pausaYSal();
          await boton('banda'); await boton('compa-' + quien); await p.waitForTimeout(700); await foto('3-banda'); await boton('escoger'); es('dice que va a entrar', /Ya va a entrar/.test(await dice()), true); await boton('volver');
          await boton('atraco'); es('sigue ofreciendo el atraco guardado', /a medias/.test(await dice()), true); await boton('otro'); if (await p.locator('[data-id="aceptar"]').count()) await boton('aceptar'); es('el plan dice quién entra', (await dice()).includes('Entra ' + NOMBRE[quien]), true);
        }
        await boton('entrar'); await p.waitForTimeout(900); await foto('4-entrada'); await salta(); es('juega', await motor('e => [e.player.quien ?? "pollito", e.player.maxHp, e.player.weapons[0].id]'), [quien, ...PIEZA[quien]]);
        const x0 = await motor(`(e) => { e.player.x = 200; e.player.y = 190; return e.player.x; }`); await camina('der', 400); es('camina', await motor('e => e.player.x') > x0 + 15, true); await foto('5-juega');
        // Lo suyo, en una pelea.
        const pelea = extra => motor(`(e, G, C) => { const k = [...e.map.rooms].find(([, r]) => r.type === 'COMBAT' && !r.preso); G.enterRoom(e, k[0], null); e.transition.active = false; const c = G.getContentOf(e), s = k[1]; for (const f of s.layout) for (let i = 0; i < f.length; i++) if (f[i] >= C.OBSTACLE_BASE) f[i] = 0; e.projectiles.length = 0; e.player.x = 200; e.player.y = 190; e.player.iFrames = 0; const uno = c.enemies[0]; c.enemies.length = 0; (${extra})(e, G, C, c, s, uno); e.state = 'PLAYING'; e.onStateChange?.(e.state); }`), quieto = `Object.assign(uno, { spawnAnim: 0, hp: 400, maxHp: 400, speed: 0, fireCooldown: 9e9, attackTimer: 9e9, isBoss: false })`;
        if (quien === 'pollito') { await pelea(`(e, G, C, c, s, uno) => { c.enemies.push(${quieto}); uno.x = 260; uno.y = 190; }`); await p.waitForTimeout(250); await aprieta('aparato'); await p.waitForTimeout(150); es('el cuac se usa', await motor('e => e.player.activeItemCooldown > 0'), true); }
        if (quien === 'radio') { await pelea(`(e, G, C, c, s, uno) => { c.enemies.push(${quieto}); Object.assign(uno, { type: 'toaster_turret', x: 300, y: 190 }); }`); await p.waitForTimeout(250); await aprieta('aparato'); await p.waitForTimeout(200); await foto('6-suyo'); es('se fue la luz y salió su dron', await motor('e => [e.interferencia > 200, !!e.drone]'), [true, true]); }
        if (quien === 'bolillo') { await pelea(`(e, G, C, c, s, uno) => { c.enemies.push(${quieto}); Object.assign(uno, { type: 'policia_pato', x: 250, y: 190, stunned: 0 }); }`); await p.waitForTimeout(250); if (cel) { const [x, y] = await centro(p.locator('.pt-palanca')); await dedo('touchStart', x, y); await dedo('touchMove', x + 46, y); const [a, b] = await centro(p.locator('.pt-esquivar')); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x: x + 46, y }, { id: 2, x: a, y: b }] }); await p.waitForTimeout(160); await foto('6-suyo'); await p.waitForTimeout(150); await dedo('touchEnd'); } else { await p.keyboard.down('d'); await p.keyboard.press('Shift', { delay: 60 }); await p.waitForTimeout(90); await foto('6-suyo'); await p.waitForTimeout(150); await p.keyboard.up('d'); } es('embistió', await motor('(e, G) => { const q = G.getContentOf(e).enemies[0]; return [q.hp < 400, q.stunned > 0]; }'), [true, true]); }
        if (quien === 'tupper') { await pelea(`(e, G, C, c, s, uno) => { c.enemies.push(${quieto}); uno.x = 420; uno.y = 80; c.pickups.push({ x: 240, y: 196, type: 'baguette', value: 1, lifetime: 99999 }); }`); await p.waitForTimeout(200); await camina('der', 450); es('guardó la comida', await motor('e => e.player.tupper'), ['baguette']); await foto('6-suyo'); await motor(`(e, G) => { e.player.hp = 2; e.player.iFrames = 0; G.damagePlayer(e, 1, 'contact'); }`); await p.waitForTimeout(200); es('se la comió al quedar en un corazón', await motor('e => [e.player.tupper.length, e.player.hp > 1]'), [0, true]); }
        if (quien === 'ganzua') { const d = await motor(`(e, G, C) => { const k = [...e.map.rooms].find(([, r]) => r.type === 'COMBAT'); G.enterRoom(e, k[0], null); e.transition.active = false; const c = G.getContentOf(e), r = k[1]; c.enemies.length = 0; c.pickups.length = 0; r.cleared = true; const d = r.doors[0], v = C.DIR_VECTORS[d], t = C.DOOR_TILE[d], q = e.map.rooms.get((r.gx + v.x) + ',' + (r.gy + v.y)); q.type = 'SHOP'; q.keyUnlocked = false; e.player.bankKeys = 0; e.player.x = t.x * 32 + 9 - v.x * 60; e.player.y = t.y * 32 + 8 - v.y * 60; e.state = 'PLAYING'; e.onStateChange?.(e.state); window.__puerta = q; return d; }`); await p.waitForTimeout(400); await foto('6-suyo'); for (let i = 0; i < 10 && !await p.evaluate(() => window.__puerta.keyUnlocked); i++) { await camina({ N: 'arr', S: 'aba', W: 'izq', E: 'der' }[d], 120); if (cel ? await p.locator('.pt-usar').count() : true) await aprieta('usar'); await p.waitForTimeout(100); } es('abrió gratis la primera puerta', await motor('e => [window.__puerta.keyUnlocked, e.player.bankKeys, !!e.player.manoFina]'), [true, 0, false]); }
        // Guardar, escoger a otro, recargar y seguir: el atraco es de quien lo empezó.
        await baja(); await motor('e => { e.player.iFrames = 1e6; }'); await pausaYSal(); if (piso) { await boton('banda'); await boton('compa-pollito'); await boton('escoger'); await boton('volver'); }
        await p.reload(); await abre(); await boton('atraco'); es('el guardado dice quién va', piso ? (await dice()).includes('Quién va ' + NOMBRE[quien]) : !(await dice()).includes('Quién va'), true); await boton('seguir'); await salta(); es('sigue quien lo empezó', await motor('e => [e.player.quien ?? "pollito", e.map.floorIndex]'), [quien, 1]); await foto('7-sigue');
      } catch (x) { fallas.push(x.message.split('\n')[0]); await p.screenshot({ path: `${N || require('os').tmpdir()}/falla-${quien}-${cel ? 'cel' : 'pc'}.png` }).catch(() => {}); }
      mal += fallas.length; console.log(`${fallas.length ? '✗' : '✓'} ${cel ? 'celular' : 'PC'} ${NOMBRE[quien]}${[...new Set(fallas)].slice(0, 6).map(x => '\n    ' + x).join('')}`); await c.close();
    };
    const lista = (SOLO && SOLO !== 'todos' ? SOLO.split(',') : TODOS).flatMap(q => process.argv[6] ? [[q, CEL]] : [[q, false], [q, true]]); await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = lista.shift());) await recorre(...x); })); console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await nav.close(); process.exitCode = mal ? 1 : 0;
})();
