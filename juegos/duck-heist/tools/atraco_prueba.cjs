// La vara del Atraco: mide la versión publicada (A) y la de trabajo (B) con el motor de verdad y las compara.
//   NODE_PATH=$(npm root -g) node tools/atraco_prueba.cjs armas   http://127.0.0.1:5211 http://127.0.0.1:5199
//   NODE_PATH=$(npm root -g) node tools/atraco_prueba.cjs atracos http://127.0.0.1:5211 http://127.0.0.1:5199
//   NODE_PATH=$(npm root -g) node tools/atraco_prueba.cjs revisa  http://127.0.0.1:5199 [parte]
// "armas": cada arma dispara sin parar a un guardia que camina en ochos, a tres en bola y a un jefe, de cerca y de lejos,
// apuntando a donde está y a donde va a estar, la mitad con ratón y la mitad con palanca (celular y control),
// y se compara el daño por segundo.
// "atracos": un piloto juega atracos completos (callado, normal y escandaloso) y se comparan guardias, tiempo, migajas y sirenas.
// "revisa": corre la revisión del Atraco (?auditoria=1&atraco=1), en PC y en celular.
const { chromium } = require('playwright');
const [, , QUE = 'armas', A, B, EXTRA = ''] = process.argv;
const EXIGENTES = ['bread_boomerang', 'plasma_baker', 'baguette_sniper', 'golden_egg_revolver'];

const ARMAS = async ({ ids, segundos }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), C = await import('/src/game/constants.ts'), M = await import('/src/game/mapgen.ts');
  const nuevo = id => {
    const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'VARA' + id; e.difficulty = 'normal'; G.startGame(e);
    const k = [...e.map.rooms].find(([, r]) => r.type === 'COMBAT')[0]; G.enterRoom(e, k, null); e.state = C.GameState.PLAYING; e.floorIntroTimer = 0;
    const s = e.map.rooms.get(k), c = G.getContentOf(e); for (const f of s.layout) for (let i = 0; i < f.length; i++) if (f[i] >= C.OBSTACLE_BASE) f[i] = 0;
    s.modifier = undefined; c.enemies.length = 0; c.dangerEventDone = true; c.dangerEventActive = false; c.dangerEventStarted = true; e.player.weapons = [{ ...D.WEAPONS[id] }, null]; e.player.activeWeapon = 0; e.player.items = []; return { e, c, s };
  };
  const quieto = (c, n, jefe) => { for (let i = 0; i < n; i++) c.enemies.push({ id: 5000 + i, type: 'policia_pato', x: 0, y: 0, vx: 0, vy: 0, hp: 1e7, maxHp: 1e7, speed: 0, damage: 0, size: jefe ? 46 : 16, score: 0, behavior: 'camera', flying: true, fireRate: 9999, fireCooldown: 1e9, projectileType: '', hurtTimer: 0, moveAngle: 0, moveTimer: 0, telegraph: 0, chargeTimer: 0, burst: 0, burstDelay: 0, slowTimer: 0, burn: 0, elite: false, isBoss: jefe, bossType: '', bossPhase: 0, attackTimer: 1e9, attackCooldown: 1e9, spawnAnim: 0, dmgMul: 0, shieldAngle: 0, recover: 1e9, stunned: 1e9 }); };
  const mide = (id, caso, lejos, adelanta, palanca) => {
    const { e, c } = nuevo(id), n = caso === 'tres' ? 3 : 1, jefe = caso === 'jefe'; quieto(c, n, jefe); const px = 200, py = 190; let antes = 0;
    for (let f = 0; f < segundos * 60; f++) {
      e.player.x = px - 7; e.player.y = py - 8; e.player.vx = e.player.vy = 0; e.player.hp = e.player.maxHp; e.player.iFrames = 9; c.pickups.length = 0;
      // Camina en ochos a paso de guardia, a la distancia que toque.
      const v = f * (jefe ? .55 : 1.1) / 60, donde = g => [px + lejos + Math.sin(g * 1.3) * 30, py + Math.sin(g) * 62], [cx, cy] = donde(v);
      c.enemies.forEach((q, i) => { q.stunned = 1e9; q.hp = 1e7; q.x = cx - q.size / 2 + (i ? (i === 1 ? 20 : -6) : 0); q.y = cy - q.size / 2 + (i ? (i === 1 ? 12 : 26) : 0); });
      const t = adelanta * Math.hypot(cx - px, cy - py) / (D.WEAPONS[id].rayo || D.WEAPONS[id].cerca ? 1e9 : D.WEAPONS[id].projectileSpeed), [mx, my] = donde(v + t * (jefe ? .55 : 1.1) / 60); if (palanca) { const l = Math.hypot(mx - px, my - py); Object.assign(e.pad, { connected: true, aimX: (mx - px) / l, aimY: (my - py) / l, shoot: true }); } else { e.mouseX = mx; e.mouseY = my; e.mouseDown = true; }
      G.updateEngine(e); if (e.state !== C.GameState.PLAYING) e.state = C.GameState.PLAYING; if (f === 119) antes = e.run.dmgDealt;
    }
    return (e.run.dmgDealt - antes) / (segundos - 2);
  };
  return Object.fromEntries(ids.map(id => [id, { nombre: D.WEAPONS[id].name, ...Object.fromEntries(['uno', 'tres', 'jefe'].map(c => [c, [0, 1].flatMap(p => [[80, 0, p], [80, 1, p], [140, 0, p], [140, 1, p]]).reduce((o, [d, a, p]) => o + mide(id, c, d, a, p) / 8, 0)])) }]));
};

const ATRACOS = async ({ estilo, desde, cuantos }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), M = await import('/src/game/mapgen.ts'), C = await import('/src/game/constants.ts'), S = C.GameState;
  const At = await import('/src/atraco/alerta.ts').catch(() => null);
  const suma = () => ({ salas: 0, guardias: 0, peso: 0, cuadros: 0, migajas: 0, golpes: 0, alerta: 0, tipos: {} }), pisos = [0, 1, 2, 3, 4, 5].map(suma); const atoradas = [], finales = [];
  for (let n = desde; n < desde + cuantos; n++) {
    const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'ATRACO' + n; e.difficulty = 'normal'; G.startGame(e);
    const arma = { callado: 'tactical_toaster', normal: 'quack_blaster', escandaloso: 'breadcrumb_shotgun' }[estilo]; if (arma !== 'quack_blaster') e.player.weapons = [{ ...D.WEAPONS[arma] }, null];
    for (let piso = 0; piso < 6; piso++) {
      const P = pisos[piso]; if (piso) { e.map = M.generateMap(piso, e.run.seed); e.contents = new Map(); e.projectiles = []; At ? At.subeAlerta(e, 'piso') : G.changeAlert(e, 10); G.enterRoom(e, e.map.startKey, null); }
       e.state = S.PLAYING; e.floorIntroTimer = 0;
      for (const [k, s] of [...e.map.rooms].sort((a, b) => a[1].distance - b[1].distance)) {
        if (s.type === 'SECRET' || e.player.hp <= 0) continue; const m0 = e.player.crumbs, g0 = e.run.dmgTaken, vistos = new Set(); G.enterRoom(e, k, null); e.transition.active = false; const c = G.getContentOf(e), pelea = s.type === 'COMBAT' || s.type === 'CHALLENGE';
        if (c.shopItems && At && !c.cafe && estilo === 'callado') At.sobornar?.(e, true);
        if (c.event && estilo !== 'escandaloso' && c.event.kind === 'interrogation' && !c.event.used && estilo === 'callado') { c.event.used = true; At ? At.bajaAlerta(e, 'interroga') : G.changeAlert(e, -3); }
        e.player.damageMultiplier = (1 + piso * .22) * (['BOSS', 'SUBBOSS', 'MINIBOSS'].includes(s.type) ? 6 : 1); let f = 0; const tope = 60 * 75;
        for (; f < tope && (!s.cleared || (c.clearAge ?? 99) < 90); f++) {
          for (const q of c.enemies) if (!vistos.has(q.id)) { vistos.add(q.id); if (pelea) { P.guardias++; P.peso += D.ENEMIES[q.type]?.threat ?? 0; P.tipos[q.type] = (P.tipos[q.type] ?? 0) + 1; } }
          const p = e.player, px = p.x + 7, py = p.y + 8; if (p.hp < 3) p.hp = p.maxHp;
          const orden = c.enemies.filter(q => q.hp > 0).map(q => [q, Math.hypot(q.x - px, q.y - py)]).sort((a, b) => a[1] - b[1]);
          // El callado va primero por quien puede avisar; los demás, por el más cercano.
          const avisa = estilo === 'callado' && orden.find(([q]) => q.radio > 0 || q.type === 'security_camera' || q.type === 'camara_movil'), t = avisa || orden[0]; e.mouseDown = !!t; let mx = 0, my = 0;
          if (t) { const [q, d] = t; e.mouseX = q.x + q.size / 2; e.mouseY = q.y + q.size / 2; const a = f / 70 + (f % 420 > 210 ? 2 : 0), cerca = orden[0][1] < 80 ? 1 : 0, lejos = d > 210 ? 1 : 0; mx = Math.cos(a) - cerca * (orden[0][0].x - px) / 80 + lejos * (q.x - px) / d; my = Math.sin(a) - cerca * (orden[0][0].y - py) / 80 + lejos * (q.y - py) / d; if (f % 97 === 0) G.handleDash(e); if (f % 611 === 0 && f) { const v = C.CANVAS_WIDTH / 2; p.x = v; p.y = 200; } }
          const K = e.bindings; e.keys[K.moveLeft] = mx < -.35; e.keys[K.moveRight] = mx > .35; e.keys[K.moveUp] = my < -.35; e.keys[K.moveDown] = my > .35; e.keys[K.interact] = false; e.swap = e.activeSwap = null;
          G.updateEngine(e); if (e.state !== S.PLAYING) e.state = S.PLAYING; e.transition.active = false; if (e.currentKey !== k) break;
        }
        if (f >= tope && !s.cleared) { atoradas.push(`${n}:${piso}:${k}:${c.enemies.map(q => q.type)}`); c.enemies.length = 0; s.cleared = true; }
        if (pelea) { P.salas++; P.cuadros += f; } P.migajas += Math.max(0, e.player.crumbs - m0); P.golpes += e.run.dmgTaken - g0; e.projectiles = [];
      }
      P.alerta += e.alert;
    }
    finales.push(Math.round(e.alert));
  }
  return { pisos, finales, atoradas };
};

const junta = r => ({ pisos: r[0].pisos.map((_, i) => r.reduce((o, x) => { const p = x.pisos[i]; for (const k of ['salas', 'guardias', 'peso', 'cuadros', 'migajas', 'golpes', 'alerta']) o[k] = (o[k] ?? 0) + p[k]; for (const [t, n] of Object.entries(p.tipos)) o.tipos[t] = (o.tipos[t] ?? 0) + n; return o; }, { tipos: {} })), finales: r.flatMap(x => x.finales), atoradas: r.flatMap(x => x.atoradas) });

(async () => {
  for (const u of [A, B].filter(u => /^http/.test(u ?? ''))) if (/\/src\/game\/constants\.ts\?t=/.test(await (await fetch(u + '/src/game/engine.ts')).text())) { console.log(`${u}: reinicia el servidor de pruebas, tiene cambios a medias`); process.exit(2); }
  const nav = await chromium.launch(); let mal = 0;
  const abre = async (u, cel) => { const c = await nav.newContext({ viewport: cel ? { width: 844, height: 390 } : { width: 1280, height: 720 }, hasTouch: !!cel, isMobile: !!cel }), p = await c.newPage(); p.fallas = []; p.on('pageerror', x => p.fallas.push(x.message.slice(0, 200))); await p.addInitScript(() => { (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))); window.AudioContext = window.webkitAudioContext = undefined; }); return p; };
  const vacia = async u => { const p = await abre(u); await p.goto(u + '/src/game/constants.ts'); return p; };
  if (QUE === 'armas') {
    const ids = ['quack_blaster', 'breadcrumb_shotgun', 'feather_gun', 'bread_boomerang', 'rubber_duck_cannon', 'baguette_launcher', 'quack_laser', 'golden_egg_revolver', 'tactical_toaster', 'egg_cannon', 'baguette_sniper', 'plasma_baker', 'homing_crumbs', 'bread_sword', 'quack_katana', 'dough_hammer', 'rolling_bat', 'butter_knives', 'giant_fork', 'mixer_saw', 'toothpick_crossbow', 'brulee_torch', 'popcorn_pot', 'zap_microwave'], us = [A, B].filter(Boolean);
    const r = await Promise.all(us.map(async u => Object.assign({}, ...(await Promise.all([0, 1].map(async i => { const p = await vacia(u); const s = await p.evaluate(ARMAS, { ids: ids.filter((_, j) => j % 2 === i), segundos: 30 }); if (p.fallas.length) console.log(p.fallas); return s; }))))));
    const n = v => v.toFixed(1).padStart(6), pc = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
    for (const id of ids) { const [a, b] = r.map(x => x[id]); let l = `${(b ?? a).nombre.padEnd(28)} uno ${n(a.uno)} tres ${n(a.tres)} jefe ${n(a.jefe)}`;
      if (b) { const u = b.uno / a.uno - 1, t = b.tres / a.tres - 1, j = b.jefe / a.jefe - 1, tope = EXIGENTES.includes(id) ? .25 : .15, ok = u >= -.15 && u <= tope && j <= .2 && j >= -.25; if (!ok) mal++; l += ` → uno ${n(b.uno)} ${pc(u).padStart(5)} tres ${n(b.tres)} ${pc(t).padStart(5)} jefe ${n(b.jefe)} ${pc(j).padStart(5)} ${ok ? '✓' : '✗'}`; } console.log(l); }
    console.log(mal ? `${mal} armas fuera de su margen` : 'Todas en su margen');
  } else if (QUE === 'atracos') {
    const estilos = EXTRA ? EXTRA.split(',') : ['normal', 'callado', 'escandaloso'], us = [A, B].filter(Boolean), N = 24, partes = 4;
    for (const estilo of estilos) {
      const [a, b] = await Promise.all(us.map(async u => junta(await Promise.all(Array.from({ length: partes }, async (_, i) => { const p = await vacia(u), r = await p.evaluate(ATRACOS, { estilo, desde: i * N / partes, cuantos: N / partes }); await p.close(); return r; }))))), fila = (x, i) => { const p = x.pisos[i]; return `guardias ${(p.guardias / p.salas).toFixed(2)} peso ${(p.peso / p.salas).toFixed(2)} seg ${(p.cuadros / 60 / p.salas).toFixed(1)} migajas/piso ${(p.migajas / N).toFixed(0)} golpes ${(p.golpes / N).toFixed(1)} alerta ${(p.alerta / N).toFixed(0)}`; };
      console.log(`\n== ${estilo} · ${N} atracos`); for (let i = 0; i < 6; i++) console.log(`piso ${i + 1}: ${fila(a, i)}${b ? `\n     → ${fila(b, i)}` : ''}`);
      const x = b ?? a; console.log('alerta al final:', x.finales.sort((p, q) => p - q).join(' ')); if (x.atoradas.length) { mal++; console.log('✗ salas que no se terminaron:', x.atoradas.slice(0, 8).join(' | '), x.atoradas.length); }
      if (estilo === estilos[0]) for (let i = 0; i < 6; i++) { const t = Object.entries(x.pisos[i].tipos).sort((p, q) => q[1] - p[1]), s = t.reduce((o, q) => o + q[1], 0); console.log(`piso ${i + 1} salen: ${t.map(([k, v]) => `${k} ${Math.round(100 * v / s)}%`).join(', ')}`); }
      if (b) { const T = (z, k) => z.pisos.reduce((o, p) => o + p[k], 0), dif = k => T(b, k) / T(a, k) - 1; console.log(`total: guardias ${(dif('guardias') * 100).toFixed(0)}% tiempo ${(dif('cuadros') * 100).toFixed(0)}% migajas ${(dif('migajas') * 100).toFixed(0)}%`);
        const media = b.finales.reduce((o, q) => o + Math.min(5, Math.floor(q / 20)), 0) / b.finales.length, meta = { callado: [1, 2.4], normal: [2.5, 3.5], escandaloso: [4.5, 5] }[estilo], ok = media >= meta[0] && media <= meta[1] && (estilo !== 'normal' || ['guardias', 'cuadros', 'migajas'].every(k => Math.abs(dif(k)) <= .1)); if (!ok) mal++; console.log(`sirenas al final: ${media.toFixed(1)} (meta ${meta.join(' a ')}) ${ok ? '✓' : '✗'}`); }
    }
  } else if (QUE === 'revisa') {
    await Promise.all([false, true].map(async cel => { const p = await abre(A, cel); await p.goto(A + (cel ? '/duck-heist-movil' : '/duck-heist') + '?auditoria=1&atraco=1' + (B ? '&parte=' + encodeURIComponent(B) : '')); const r = await p.waitForFunction(() => window.duckHeistAtraco, null, { timeout: 110000 }).then(h => h.jsonValue()); mal += r.failures.length + p.fallas.length; console.log(`${cel ? 'celular' : 'PC'}: ${r.passed} bien, ${r.failures.length} mal${[...r.failures, ...p.fallas.map(x => 'error: ' + x)].slice(0, 40).map(x => '\n  ✗ ' + x).join('')}`); }));
  }
  await nav.close(); process.exitCode = mal ? 1 : 0;
})();
