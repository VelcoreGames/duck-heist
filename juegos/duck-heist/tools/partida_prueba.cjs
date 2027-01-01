// Compara dos versiones del juego (la publicada y la de trabajo) para comprobar que se juega igual.
//   NODE_PATH=$(npm root -g) node tools/partida_prueba.cjs igual  http://127.0.0.1:5211 http://127.0.0.1:5199 [cuadros]
//   NODE_PATH=$(npm root -g) node tools/partida_prueba.cjs tiempo http://127.0.0.1:5211 http://127.0.0.1:5199 [cel|pc]
//   NODE_PATH=$(npm root -g) node tools/partida_prueba.cjs mira   http://127.0.0.1:5199
//   NODE_PATH=$(npm root -g) node tools/partida_prueba.cjs toca   http://127.0.0.1:5199 [carpeta para capturas]
//   NODE_PATH=$(npm root -g) node tools/partida_prueba.cjs salta  http://127.0.0.1:5199
// "toca": el juego corre solo y se maneja con teclas y dedos de verdad (varios a la vez) sobre la pantalla de juego.
// "salta": salta cada presentación con tecla, clic, control y dedo, los deja apretados y comprueba que nada de eso llegue a la partida.
// "mira": mueve el ratón de verdad por toda la ventana, le cambia el tamaño a media pelea y comprueba que se apunte justo ahí.
// "igual": un piloto automático juega el mismo atraco en las dos, cuadro por cuadro, y se comparan pollito, enemigos,
// balas y cuentas. "tiempo": mide cuánto tarda un cuadro en la sala más llena con el procesador frenado cuatro veces.
const { chromium } = require('playwright');
const [, , QUE = 'igual', A, B, N = '5400'] = process.argv;

/** El juego espera a que le digan cuándo pasa cada cuadro: así las dos versiones viven los mismos. */
const RELOJ = () => {
  (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now())));
  window.AudioContext = window.webkitAudioContext = undefined; // el sonido también tira dados y su reloj no se puede frenar
  let semilla = 7; Math.random = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__siembra = n => { semilla = n; };
  const real = window.requestAnimationFrame.bind(window); let cola = null, ahora = 0;
  window.__ahora = performance.now.bind(performance);
  window.__toma = () => { cola = []; performance.now = () => ahora; Date.now = () => 1.8e12 + ahora; window.requestAnimationFrame = f => { cola.push(f); return cola.length; }; };
  window.__cuadro = t => { const c = cola; cola = []; ahora = t; for (const f of c) f(t); };
  window.__real = real;
};

const JUEGA = async ({ modo, semilla, cuadros }) => {
  const G = await import('/src/game/engine.ts'), C = await import('/src/game/constants.ts'), e = window.duckHeistEngine, S = C.GameState, T = 32;
  window.__siembra(semilla.length * 7919);
  await new Promise(r => { window.__toma(); window.__real(() => window.__real(r)); });
  window.__cuadro(1e6); window.__siembra(semilla.length * 7919); e.frame = 0; // brinco largo: el juego olvida el tiempo que traía a medias
  e.seedInput = semilla; if (modo === 'endless') G.startEndlessGame(e); else G.startGame(e);
  let huella = 2166136261; const marca = s => { for (let i = 0; i < s.length; i++) huella = Math.imul(huella ^ s.charCodeAt(i), 16777619); };
  const huellas = [], visto = { salas: new Set(), pisos: new Set(), jefes: 0, tiendas: 0 }; let t = 1e6, quieto = 0, antes = '', enSala = 0, rumbo = 0;
  const tecla = k => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
  for (let n = 0; n < cuadros; n++) {
    const p = e.player, c = e.contents.get(e.currentKey), sala = e.map.rooms.get(e.currentKey), k = e.bindings;
    if (p.hp < 2) p.hp = p.maxHp;
    if (e.state === S.PLAYING && !e.swap && !e.activeSwap && c && sala) {
      visto.salas.add(e.map.floorIndex + ':' + e.currentKey); visto.pisos.add(e.map.floorIndex);
      const aqui = `${e.map.floorIndex}:${e.currentKey}`; enSala = aqui === antes ? enSala + 1 : 0; antes = aqui;
      const vivos = c.enemies.filter(q => q.hp > 0), px = p.x + 7, py = p.y + 8;
      let mx = 0, my = 0; const hacia = (x, y) => { mx = x - px; my = y - py; };
      const cerca = vivos.map(q => [q, Math.hypot(q.x - px, q.y - py)]).sort((a, b) => a[1] - b[1])[0];
      e.mouseDown = !!cerca;
      if (cerca) {
        const q = cerca[0]; e.mouseX = q.x + q.size / 2; e.mouseY = q.y + q.size / 2;
        const a = n / 70 + (n % 420 > 210 ? 2 : 0); mx = Math.cos(a) - (cerca[1] < 90 ? (q.x - px) / 90 : 0); my = Math.sin(a) - (cerca[1] < 90 ? (q.y - py) / 90 : 0);
        if (n % 97 === 0) tecla(k.dash); if (n % 311 === 0) tecla(k.active);
      } else {
        const cosa = [c.chest && !c.chest.opened && { x: c.chest.x + 10, y: c.chest.y + 16 }, c.pedestal && !c.pedestal.taken && { x: c.pedestal.x + 12, y: c.pedestal.y + 30 }, ...(c.shopItems ?? []).filter(s => !s.sold && p.crumbs >= s.cost).map(s => ({ x: s.x, y: s.y + 16 })), c.stairs?.unlocked && { x: c.stairs.x + 16, y: c.stairs.y + 14 }].filter(Boolean)[0];
        if (cosa && enSala < 700) hacia(cosa.x, cosa.y);
        else {
          const d = [...sala.doors].map(d => { const v = C.DIR_VECTORS[d], r = e.map.rooms.get(`${sala.gx + v.x},${sala.gy + v.y}`); return { d, r }; }).filter(o => o.r && (o.r.type !== 'SECRET' || o.r.revealed)).sort((a, b) => a.r.visited - b.r.visited)[(rumbo >> 2) % 2 ? 0 : 0];
          const q = d && C.DOOR_TILE[d.d]; if (q) hacia(q.x * T + 16, q.y * T + 16);
        }
        e.keys[k.interact] = n % 24 < 3;
        if (enSala > 900) { // se atoró: sigue en la sala sin visitar que esté más a la mano
          const f = [...e.map.rooms].filter(([, r]) => !r.visited && r.type !== 'SECRET')[0]; rumbo++; enSala = 0;
          if (f) G.enterRoom(e, f[0], null); else { const j = [...e.map.rooms].find(([, r]) => r.type === 'BOSS'); if (j) G.enterRoom(e, j[0], null); }
        }
      }
      const pos = Math.round(p.x) + ',' + Math.round(p.y); quieto = pos === e.__pos ? quieto + 1 : 0; e.__pos = pos;
      if (quieto > 14) { const a = n * 2.4; mx = Math.cos(a) * 9; my = Math.sin(a) * 9; }
      e.keys[k.moveLeft] = mx < -2 || (cerca && mx < -.35); e.keys[k.moveRight] = mx > 2 || (cerca && mx > .35); e.keys[k.moveUp] = my < -2 || (cerca && my < -.35); e.keys[k.moveDown] = my > 2 || (cerca && my > .35);
      if (sala.type === 'SHOP') visto.tiendas++; if (vivos.some(q => q.isBoss)) visto.jefes++;
    } else if (e.swap || e.activeSwap) { n % 2 && e.swap ? G.confirmSwap(e) : G.cancelSwap(e); }
    else if (e.state === S.ENDLESS_REWARD) { if (e.endless.marketOpen) G.skipEndlessMarket(e); else G.confirmEndlessReward(e); }
    else if (e.state === S.GAME_OVER || e.state === S.VICTORY) break;
    t += 16.667; window.__siembra(n * 31 + 7); window.__cuadro(t);
    const r = v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v, h = e.contents.get(e.currentKey);
    marca([e.state, e.map.floorIndex, e.currentKey, r(p.x), r(p.y), r(e.player.hp), e.player.crumbs, e.player.bankKeys, e.player.items.length, e.player.weapons.map(w => w?.id), e.player.activeWeapon, r(e.player.activeItemCooldown), r(e.player.dashCooldown), r(e.alert),
      e.projectiles.map(q => [r(q.x), r(q.y), q.type]), (h?.enemies ?? []).map(q => [q.id, q.type, r(q.x), r(q.y), r(q.hp)]), (h?.pickups ?? []).map(q => [q.type, r(q.x), r(q.y)]), (h?.items ?? []).map(q => q.itemId), e.stats, e.endless?.round, r(e.endless?.pressure ?? 0)].map(x => JSON.stringify(x)).join('|'));
    if (n % 30 === 29) { huellas.push(huella >>> 0); await new Promise(r => setTimeout(r, 0)); }
  }
  return { huellas, resumen: { salas: visto.salas.size, pisos: visto.pisos.size, cuadrosConJefe: visto.jefes, cuadrosEnTienda: visto.tiendas, enemigos: e.stats.enemiesDefeated, objetos: e.player.items.length, estado: e.state } };
};

// Las dos versiones se turnan por tramos cortos: así lo que estorbe a la máquina en ese momento les toca a las dos.
const MIDE = async ({ pisos, tramo }) => {
  const G = await import('/src/game/engine.ts'), C = await import('/src/game/constants.ts'), M = await import('/src/game/mapgen.ts'), e = window.duckHeistEngine;
  if (!window.__t) { await new Promise(r => { window.__toma(); window.__real(() => window.__real(r)); }); window.__t = 1e6; window.__cuadro(window.__t); e.frame = 0; e.seedInput = 'GALERIA1'; G.startGame(e); }
  const sale = {};
  for (const piso of pisos) {
    if (window.__piso !== piso) { window.__piso = piso; e.map = M.generateMap(piso, e.run.seed); e.contents = new Map(); G.enterRoom(e, e.map.startKey, null);
    const lleno = r => r.layout.flat().filter(q => q >= C.OBSTACLE_BASE).length, k = [...e.map.rooms].filter(([, r]) => r.type === C.RoomType.COMBAT).sort((a, b) => lleno(b[1]) - lleno(a[1]))[0];
    G.enterRoom(e, k[0], null); e.state = C.GameState.PLAYING; e.onStateChange?.(e.state); }
    const c = e.contents.get(e.currentKey);
    // Los mismos catorce guardias en las dos versiones: así se compara el juego y no quién salió en la sala.
    if (!window.__base) { const aqui = e.currentKey; for (const [k] of [...e.map.rooms].filter(([, r]) => r.type === C.RoomType.COMBAT)) { G.enterRoom(e, k, null); const q = e.contents.get(k).enemies.find(x => x.type === 'policia_pato'); if (q) { window.__base = structuredClone(q); break; } } G.enterRoom(e, aqui, null); e.state = C.GameState.PLAYING; }
    const base = window.__base; for (let i = c.enemies.length; i--;) if (c.enemies[i].type !== base.type) c.enemies.splice(i, 1); const ms = [], todo = [];
    for (let n = 0; n < tramo; n++) {
      while (c.enemies.length < 14) c.enemies.push({ ...structuredClone(base), id: 900 + c.enemies.length, x: 60 + (c.enemies.length * 53) % (C.CANVAS_WIDTH - 140), y: 60 + (c.enemies.length * 37) % 220 });
      for (const q of c.enemies) { q.hp = q.maxHp; q.spawnAnim = 0; } e.player.hp = e.player.maxHp;
      while (e.projectiles.length < 90) { const i = e.projectiles.length + n; e.projectiles.push({ x: 50 + (i * 71) % (C.CANVAS_WIDTH - 100), y: 50 + (i * 43) % 250, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, type: i % 3 === 0 ? 'crumb' : 'enemy_bullet', damage: 0, friendly: i % 3 === 0, lifetime: 0, maxLifetime: 200, bounces: 0, piercing: true, boomerang: false, boomerangPhase: 0, hitEnemies: new Set(), burning: false, explode: 0, focusTarget: 0, focusTime: 0 }); }
      const t = window.__t += 16.667; const a = window.__ahora(); window.__cuadro(t); const b = window.__ahora(); e.ctx.getImageData(0, 0, 1, 1); const d = window.__ahora();
      if (n > 11) { ms.push(b - a); todo.push(d - a); } if (n % 10 === 0) await new Promise(r => setTimeout(r, 0));
    }
    sale[piso] = [ms, todo];
  }
  return sale;
};

(async () => {
  // Con el servidor abierto desde antes de una edición, la página carga unos módulos y la prueba otros: hay que reiniciarlo.
  for (const u of [A, B].filter(x => /^http/.test(x ?? ''))) if (/\/src\/game\/constants\.ts\?t=/.test(await (await fetch(u + '/src/game/engine.ts')).text())) { console.log(`${u}: reinicia el servidor de pruebas, tiene cambios a medias`); process.exit(2); }
  const nav = await chromium.launch(); const abre = async (base, movil) => {
    const c = await nav.newContext({ viewport: movil ? { width: 844, height: 390 } : { width: 1280, height: 720 }, hasTouch: movil, isMobile: movil }), p = await c.newPage(); p.fallas = [];
    p.on('pageerror', x => p.fallas.push(x.message.slice(0, 200))); await p.addInitScript(RELOJ); await p.goto(base + (movil ? '/duck-heist-movil' : '/duck-heist') + '?auditoria=1');
    await p.waitForFunction(() => window.duckHeistEngine && window.duckHeistAudit, null, { timeout: 60000 });
    await p.addStyleTag({ content: 'details{display:none!important}' }); return p; // el cuadro de la auditoría tapa una esquina
  };
  if (QUE === 'igual') {
    const L = [['heist', 'GALERIA1'], ['heist', 'MIGAJA77'], ['endless', 'SINFIN']]; let mal = 0;
    await Promise.all(L.map(async ([modo, semilla]) => {
      const [a, b] = await Promise.all([A, B].filter(Boolean).map(async u => { const p = await abre(u, false), r = await p.evaluate(JUEGA, { modo, semilla, cuadros: +N }); r.fallas = p.fallas; await p.close(); return r; }));
      const i = b ? a.huellas.findIndex((h, j) => h !== b.huellas[j]) : -1, ok = i < 0 && (!b || a.huellas.length === b.huellas.length); if (!ok) mal++;
      console.log(`${semilla}: ${b ? ok ? 'IGUAL' : `DISTINTO desde el cuadro ${i * 30}` : 'una sola versión'} · ${a.huellas.length * 30} cuadros · ${JSON.stringify(a.resumen)}${b && !ok ? ' vs ' + JSON.stringify(b.resumen) : ''}${(b ?? a).fallas.length ? ' · errores: ' + (b ?? a).fallas[0] : ''}`);
    }));
    process.exitCode = mal ? 1 : 0;
  } else if (QUE === 'mira') {
    // El juego corre solo; se lee el lienzo en pantalla y se compara con lo que el motor cree que señala el ratón.
    const lee = p => p.evaluate(async () => {
      const C = await import('/src/game/constants.ts'), e = window.duckHeistEngine, c = document.querySelector('.duck-mundo'), r = c.getBoundingClientRect(), z = r.width / (c.width / 2);
      await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      return { mx: e.mouseX, my: e.mouseY, izq: r.left, arr: r.top, z, W: C.CANVAS_WIDTH, H: C.CANVAS_HEIGHT, estado: e.state };
    });
    let mal = 0, bien = 0;
    await Promise.all([[1280, 720, 1024, 768], [1920, 1080, 900, 900], [1024, 768, 2560, 1080]].map(async ([w, h, w2, h2]) => {
      const p = await abre(A, false); await p.setViewportSize({ width: w, height: h });
      await p.evaluate(async () => { const G = await import('/src/game/engine.ts'), e = window.duckHeistEngine; e.seedInput = 'GALERIA1'; G.startGame(e); e.state = 'PLAYING'; e.onStateChange?.(e.state); e.player.iFrames = 1e9; });
      const revisa = async (x, y, w, h, que) => { const r = await lee(p), z = Math.min(w / r.W, h / r.H), bx = (x - (w - r.W * z) / 2) / z, by = (y - (h - r.H * z) / 2) / z, d = Math.hypot(r.mx - bx, r.my - by); if (d > .6 || r.estado !== 'PLAYING') { mal++; console.log(`  ✗ ${w}×${h} ${que} en ${x},${y}: apunta a ${r.mx.toFixed(1)},${r.my.toFixed(1)} y debía ser ${bx.toFixed(1)},${by.toFixed(1)} (${r.estado})`); } else bien++; };
      for (const [fx, fy] of [[.01, .01], [.99, .01], [.01, .99], [.99, .99], [.5, .5], [.31, .77]]) { const x = Math.round(w * fx), y = Math.round(h * fy); await p.mouse.move(x, y); await revisa(x, y, w, h, 'con el ratón'); }
      const x = Math.round(w2 * .3), y = Math.round(h2 * .3); await p.mouse.move(x, y); await p.setViewportSize({ width: w2, height: h2 }); await p.waitForTimeout(200); await revisa(x, y, w2, h2, 'tras cambiar la ventana sin mover el ratón');
      if (p.fallas.length) { mal++; console.log('  error', p.fallas[0]); } await p.close();
    }));
    console.log(`mira: ${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
  } else if (QUE === 'salta') {
    let mal = 0, bien = 0; const es = (que, va, debe) => { if (JSON.stringify(va) === JSON.stringify(debe)) bien++; else { mal++; console.log(`  ✗ ${que}: sale ${JSON.stringify(va)} y debe ser ${JSON.stringify(debe)}`); } };
    // Todo lo que un botón apretado de más podría gastar: balas, objeto activo, esquive y migajas (hay algo a la venta enfrente).
    const PON = async cual => {
      const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), e = window.duckHeistEngine; e.seedInput = 'GALERIA1'; e.pendingMode = 'heist'; e.keys = {}; e.mouseDown = false;
      if (cual === 'atraco') { e.state = 'HEIST_INTRO'; e.heistIntroTimer = 138; } else {
        G.startGame(e); const k = [...e.map.rooms].find(([, r]) => r.type === (cual === 'jefe' ? 'BOSS' : 'SHOP'))[0]; e.state = 'PLAYING'; G.enterRoom(e, k, null); const it = e.contents.get(k).shopItems?.find(q => !q.sold); if (it) { e.player.x = it.x - 7; e.player.y = it.y + 8; }
        if (cual === 'piso') { e.state = 'FLOOR_INTRO'; e.floorIntroTimer = 110; } if (cual === 'limpio') { e.state = 'FLOOR_CLEAR'; e.floorClearTimer = 120; }
        e.player.crumbs = 900; e.player.activeItem = Object.keys(D.ACTIVE_ITEMS)[0]; e.player.activeItemCooldown = 0;
      }
      e.onStateChange?.(e.state); return [e.state, e.frame];
    }, LEE = () => { const e = window.duckHeistEngine, p = e.player; return { estado: e.state, cuadro: e.frame, gasto: [e.projectiles.filter(q => q.friendly).length, p.activeItemCooldown > 0, p.dashCooldown > 0, p.crumbs, !!(e.swap || e.activeSwap)] }; };
    const cuadros = (p, n) => p.waitForFunction(n => window.duckHeistEngine.frame >= n, n, { polling: 'raf', timeout: 9000 });
    const prueba = async (movil, como, aprieta, suelta) => {
      const p = await abre(A, movil); await aprieta(p, 'prepara');
      for (const cual of ['atraco', 'piso', 'limpio', 'jefe']) {
        const [estado, c0] = await p.evaluate(PON, cual), que = `${como}, ${cual}`; await cuadros(p, c0 + 30); const antes = await p.evaluate(LEE); await aprieta(p);
        await p.waitForFunction(s => window.duckHeistEngine.state !== s, estado, { polling: 'raf', timeout: 4000 }).catch(() => {}); const d = await p.evaluate(LEE);
        es(`${que}: se salta`, d.estado !== estado && d.cuadro - antes.cuadro < 24, true);
        // Después del atraco y del piso limpio viene la ficha del piso: el mismo dedo no debe saltarla también.
        if (d.estado === 'FLOOR_INTRO') { await cuadros(p, d.cuadro + 60); es(`${que}: no salta la que sigue`, (await p.evaluate(LEE)).estado, 'FLOOR_INTRO'); }
        await p.waitForFunction(() => window.duckHeistEngine.state === 'PLAYING', null, { polling: 'raf', timeout: 9000 }); const j = await p.evaluate(LEE); await cuadros(p, j.cuadro + 30); const f = await p.evaluate(LEE);
        es(`${que}: 30 cuadros después no gastó nada`, [f.estado, ...f.gasto], ['PLAYING', 0, false, false, j.gasto[3], false]); await suelta(p); await cuadros(p, f.cuadro + 12); es(`${que}: al soltar tampoco`, (await p.evaluate(LEE)).gasto, [0, false, false, j.gasto[3], false]);
      }
      es(`${como}: sin errores`, p.fallas, []); await p.close();
    };
    const tecla = k => [(p, q) => q || p.keyboard.down(k), p => p.keyboard.up(k)], A_ = v => p => p.evaluate(v => { window.__a = v; }, v);
    const dedo = (p, type, touchPoints) => (p.cdp ??= p.context().newCDPSession(p)).then(c => c.send('Input.dispatchTouchEvent', { type, touchPoints }));
    // El dedo cae justo donde después sale el botón de disparar.
    const tandas = [['Espacio', false, ...tecla('Space')], ['Enter', false, ...tecla('Enter')], ['clic', false, async (p, q) => { await p.mouse.move(700, 300); if (!q) await p.mouse.down(); }, p => p.mouse.up()],
      ['control', false, (p, q) => q ? p.evaluate(() => { navigator.getGamepads = () => [{ connected: true, index: 0, id: 'x', mapping: 'standard', axes: [0, 0, 0, 0], timestamp: performance.now(), buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0 && !!window.__a, touched: false, value: i === 0 && window.__a ? 1 : 0 })) }]; }) : A_(true)(p), A_(false)],
      ['dedo', true, (p, q) => q || dedo(p, 'touchStart', [{ id: 1, x: 763, y: 313 }]), p => dedo(p, 'touchEnd', [{ id: 1, x: 763, y: 313 }])]];
    for (let i = 0; i < tandas.length; i += 3) await Promise.all(tandas.slice(i, i + 3).map(([c, m, a, s]) => prueba(m, c, a, s)));
    console.log(`salta: ${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
  } else if (QUE === 'toca') {
    let mal = 0, bien = 0; const es = (que, va, debe) => { if (JSON.stringify(va) === JSON.stringify(debe)) bien++; else { mal++; console.log(`  ✗ ${que}: sale ${JSON.stringify(va)} y debe ser ${JSON.stringify(debe)}`); } };
    const foto = (p, n) => B ? p.screenshot({ path: `${B}/${n}.png` }) : null, espera = (p, ms) => p.waitForTimeout(ms), de = (p, f, a) => p.evaluate(f, a);
    const arranca = async (p, piso = 0) => { await de(p, async () => { const G = await import('/src/game/engine.ts'), e = window.duckHeistEngine; e.seedInput = 'GALERIA1'; G.startGame(e); }); };
    const juega = p => de(p, () => { const e = window.duckHeistEngine; e.state = 'PLAYING'; e.onStateChange?.(e.state); e.player.iFrames = 1e9; });
    const entra = (p, tipo) => de(p, async t => { const G = await import('/src/game/engine.ts'), e = window.duckHeistEngine, k = [...e.map.rooms].find(([, r]) => r.type === t); G.enterRoom(e, k[0], null); e.state = 'PLAYING'; e.onStateChange?.(e.state); e.player.iFrames = 1e9; }, tipo);
    const limpia = p => de(p, () => { const e = window.duckHeistEngine; e.contents.get(e.currentKey).enemies.length = 0; e.map.rooms.get(e.currentKey).cleared = true; e.projectiles.length = 0; });
    const hay = (p, q) => p.locator(q).count();
    await Promise.all([(async () => { // PC
      const p = await abre(A, false); await arranca(p); await espera(p, 150); es('PC: en la presentación no sale la pantalla de juego', await hay(p, '.pt-izq'), 0);
      await juega(p); await espera(p, 250); es('PC: jugando sí sale', [await hay(p, '.pt-izq'), await hay(p, '.pt-presenta')], [1, 0]); await foto(p, 'pc-inicio');
      await p.keyboard.down('Tab'); await espera(p, 250); es('PC: Tab enseña todo', await hay(p, '.pt-todo'), 1); await foto(p, 'pc-tab'); await p.keyboard.up('Tab'); await espera(p, 200); es('PC: al soltar Tab se quita', await hay(p, '.pt-todo'), 0);
      await entra(p, 'COMBAT'); await espera(p, 300); await foto(p, 'pc-pelea'); es('PC: en pelea no hay mapa', await hay(p, '.pt-mapa'), 0);
      await p.mouse.move(900, 300); const mia = () => p.waitForFunction(() => { const e = window.duckHeistEngine, q = e.projectiles.find(b => b.friendly); if (!q) return false; const a = Math.atan2(q.vy, q.vx) - Math.atan2(e.mouseY - e.player.y - 8, e.mouseX - e.player.x - 7); return Math.cos(a) > .9 ? 'hacia el ratón' : 'a otro lado'; }, null, { timeout: 1500 }).then(h => h.jsonValue(), () => 'nada');
      es('PC: sin clic no dispara', await mia(), 'nada'); await p.mouse.down(); es('PC: el clic dispara', await mia(), 'hacia el ratón'); await p.mouse.up();
      await entra(p, 'SHOP'); await de(p, () => { const e = window.duckHeistEngine, c = e.contents.get(e.currentKey), it = c.shopItems.find(q => !q.sold); e.player.crumbs = 900; e.player.x = it.x - 7; e.player.y = it.y + 8; }); await espera(p, 300); await foto(p, 'pc-tienda');
      es('PC: sale la tarjeta', await hay(p, '.pt-carta'), 1); const antes = await de(p, () => window.duckHeistEngine.player.crumbs); await p.keyboard.press('e', { delay: 60 }); await espera(p, 250); es('PC: E compra', await de(p, () => window.duckHeistEngine.player.crumbs) < antes, true);
      await de(p, () => { const e = window.duckHeistEngine; if (e.swap || e.activeSwap) { e.swap = null; e.activeSwap = null; } e.state = 'PLAYING'; e.onStateChange?.(e.state); }); await p.keyboard.press('Escape', { delay: 60 }); await espera(p, 300); es('PC: Esc pausa', await de(p, () => window.duckHeistEngine.state), 'PAUSED'); es('PC: en pausa se esconde la pantalla de juego', await hay(p, '.pt'), 0);
      // Al volver de un menú con un clic, la mira queda donde está el ratón sin tener que moverlo.
      const lejos = await p.evaluate(async () => { const e = window.duckHeistEngine, b = [...document.querySelectorAll('.mn button')].find(q => /Seguir/.test(q.innerText)), r = b.getBoundingClientRect(); window.__va = [r.left + r.width / 2, r.top + r.height / 2]; return window.__va; });
      await p.mouse.move(lejos[0], lejos[1]); await p.mouse.down(); await p.mouse.up(); await espera(p, 300);
      es('PC: al seguir con un clic, la mira queda bajo el ratón', await p.evaluate(() => { const e = window.duckHeistEngine, c = document.querySelector('.duck-mundo'), r = c.getBoundingClientRect(), z = r.width / (c.width / 2), t = c.getContext('2d').getImageData(Math.round((window.__va[0] - r.left) / z * 2), Math.round((window.__va[1] - r.top) / z * 2), 1, 1).data; return [e.state, [...t].slice(0, 3)]; }), ['PLAYING', [255, 255, 255]]);
      es('PC: sin errores', p.fallas, []); await p.close();
    })(), (async () => { // celular, con dedos de verdad
      const p = await abre(A, true), cdp = await p.context().newCDPSession(p), puestos = new Map();
      const manda = (type, suelto) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: suelto ?? [...puestos].map(([id, [x, y]]) => ({ id, x, y })) });
      const baja = async (id, x, y) => { puestos.set(id, [x, y]); await manda('touchStart'); }, mueve = async (id, x, y) => { puestos.set(id, [x, y]); await manda('touchMove'); }, sube = async id => { const [x, y] = puestos.get(id); puestos.delete(id); await manda('touchEnd', [{ id, x, y }]); }; // al soltar se manda nada más el dedo que se levanta
      const centro = async q => { const r = await p.locator(q).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
      await arranca(p); await espera(p, 700); await baja(9, 700, 300); await espera(p, 200); await juega(p); await espera(p, 300); // el dedo que saltó la presentación sigue puesto
      es('celular: el dedo que saltó la presentación no dispara', await de(p, () => [window.duckHeistEngine.pad.shoot, window.duckHeistEngine.projectiles.length]), [false, 0]); await sube(9); await espera(p, 120); await foto(p, 'cel-inicio');
      await entra(p, 'COMBAT'); await espera(p, 200); const [px, py] = await centro('.pt-palanca'), [tx, ty] = await centro('.pt-tiro'), [ex, ey] = await centro('.pt-esquivar');
      await de(p, () => { const e = window.duckHeistEngine; e.player.x = 260; e.player.y = 180; });
      const x0 = await de(p, () => window.duckHeistEngine.player.x); await baja(1, px, py); await mueve(1, px + 45, py); await baja(2, tx, ty); await espera(p, 350);
      es('celular: camina y dispara a la vez', await de(p, x => { const e = window.duckHeistEngine; return [e.player.x > x + 10, e.pad.shoot]; }, x0), [true, true]); await foto(p, 'cel-pelea');
      await sube(2); await espera(p, 120); es('celular: suelta el tiro y sigue caminando', await de(p, () => { const q = window.duckHeistEngine.pad; return [q.shoot, q.moveX > .5]; }), [false, true]); await baja(3, ex, ey); await espera(p, 80); await sube(3); await espera(p, 60); es('celular: esquiva', await de(p, () => window.duckHeistEngine.player.dashCooldown > 0), true); await sube(1);
      await entra(p, 'SHOP'); await limpia(p); await de(p, () => { const e = window.duckHeistEngine, c = e.contents.get(e.currentKey), it = c.shopItems.find(q => !q.sold); e.player.crumbs = 900; e.player.x = it.x - 7; e.player.y = it.y + 8; }); await espera(p, 350); await foto(p, 'cel-tienda');
      const antes = await de(p, () => window.duckHeistEngine.player.crumbs), [ux, uy] = await centro('.pt-usar'); await baja(4, ux, uy); await espera(p, 90); await sube(4); await espera(p, 200); es('celular: el botón compra', await de(p, () => window.duckHeistEngine.player.crumbs) < antes, true);
      await de(p, () => { const e = window.duckHeistEngine; e.swap = null; e.activeSwap = null; e.state = 'PLAYING'; e.onStateChange?.(e.state); }); await espera(p, 200); const [mx, my] = await centro('.pt-mapa'); await baja(5, mx, my); await espera(p, 60); await sube(5); await espera(p, 300); es('celular: el mapa se abre al tocarlo', await de(p, () => window.duckHeistEngine.state), 'MAP');
      await juega(p); await espera(p, 200); const [ax, ay] = await centro('.pt-pausa'); await baja(6, ax, ay); await espera(p, 60); await sube(6); await espera(p, 300); es('celular: pausa', await de(p, () => window.duckHeistEngine.state), 'PAUSED');
      es('celular: sin errores', p.fallas, []); await p.close();
    })()]);
    console.log(`toca: ${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
  } else for (const movil of [true, false].filter(m => !['cel', 'pc'].includes(N) || m === (N === 'cel'))) {
    const L = []; for (const u of [A, B].filter(Boolean)) { const p = await abre(u, movil); await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 }); L.push(p); }
    const q = (l, f) => [...l].sort((a, b) => a - b)[Math.floor(l.length * f)], r = v => Math.round(v * 10) / 10;
    for (const piso of [0, 3, 5]) {
      const junta = L.map(() => [[], []]);
      // Una vuelta para calentar y seis que cuentan; cada vuelta empieza con la otra versión.
      for (let v = 0; v < 7; v++) for (let k = 0; k < L.length; k++) { const n = (k + v) % L.length, [a, b] = (await L[n].evaluate(MIDE, { pisos: [piso], tramo: 42 }))[piso]; if (v) { junta[n][0].push(...a); junta[n][1].push(...b); } }
      console.log(`${movil ? 'celular' : 'PC'} piso ${piso + 1}: ` + junta.map(([a, b], n) => `${['antes', 'ahora'][n]} juego ${r(q(a, .5))} (peor 5% ${r(q(a, .95))}) · con pintado ${r(q(b, .5))} (${r(q(b, .95))})`).join('  |  '));
    }
    for (const p of L) { if (p.fallas[0]) console.log('error:', p.fallas[0]); await p.close(); }
  }
  await nav.close();
})();
