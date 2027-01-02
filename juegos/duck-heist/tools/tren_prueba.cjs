// La vara del tren: que ganar el tren cueste lo mismo que ganar el banco, en las cuatro dificultades.
//   NODE_PATH=$(npm root -g) node tools/tren_prueba.cjs dureza http://127.0.0.1:5199 [corridas] [dificultades] [cel] [lugares]
// El mismo piloto juega completos el banco y el tren con el motor de verdad: pelea, junta migajas y llaves, abre lo que alcanza, compra,
// mejora su arma en el taller, se queda con la mejor, vence a los jefes con su truco cuando lo ve y sale con lo que se robó. No muere: se apunta cada golpe y cada
// corazón en el orden en que pasaron. Con esa lista se calcula cuántas veces habría ganado alguien que se quita una parte de los golpes.
// Para cada dificultad se busca al jugador que gana el banco la mitad de las veces, que es donde más se nota una diferencia, y se ve cuántas
// veces gana el tren. La vara son cinco puntos. También salen los golpes, los corazones y el tiempo de cada tramo contra su piso.
//   node tools/tren_prueba.cjs rosca <dirección> [corridas] [dificultades] [cel] [lugares]
// La vara de la Rosca de Reyes: que ganar con ella y sin ella cueste lo mismo. Con rosca, el piloto encuentra las ocho rebanadas, se pone la
// corona, abre cada olla en cuanto sale y se come el verde si le falta vida o el de dulce si no. Con amigos, cada rebanada y la corona le tocan
// a uno solo, y los tamales y la alerta que suben, a todos. Entre varios la corona cobra menos: GENTE=4 juega con la prisa que toca entre cuatro, y la vara se pone ahí. SIN=archivo usa los atracos sin rosca ya medidos (los guarda GUARDA).
//   TALLER=no juega sin pisar el taller; TALLER=tienda compra primero en las tiendas y mejora con lo que sobra antes del jefe.
//   BANCO=archivo usa el banco ya medido (se guarda con GUARDA=archivo); QUIEN=1 dice qué le pegó en cada tramo; DESDE=n empieza en esa corrida.
const { chromium } = require('playwright');
const [, , QUE = 'dureza', U = 'http://127.0.0.1:5199', N = '16', DIFS = 'easy,normal,hard,mad', DONDE = 'pc', LUGARES = 'banco,tren'] = process.argv;
const CEL = DONDE === 'cel', PC = { viewport: { width: 1280, height: 720 } }, CELULAR = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

const JUEGA = async ({ lugar, n, dif, rosca, taller }) => {
  const G = await import('/src/game/engine.ts'), D = await import('/src/game/data.ts'), C = await import('/src/game/constants.ts'), K = await import('/src/game/keyAccess.ts'), W = await import('/src/game/worldProps.ts'), T = await import('/src/tren/techo.ts'), J = await import('/src/tren/jefes.ts'), E = await import('/src/tren/salida.ts'), R = await import('/src/tren/tren.ts'), Q = await import('/src/rosca/rosca.ts'), TA = await import('/src/taller/taller.ts').catch(() => null), S = C.GameState, L = C.TILE_SIZE, AN = C.CANVAS_WIDTH, AL = C.CANVAS_HEIGHT;
  // La suerte sale del número de corrida: la misma versión da siempre la misma medida.
  let r0 = n * 7919 + 13; Math.random = () => { r0 = (r0 + 0x6d2b79f5) | 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let q0 = n * 104729 + 7; const suerte = () => { q0 = (q0 + 0x6d2b79f5) | 0; let t = Math.imul(q0 ^ (q0 >>> 15), 1 | q0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Lo que baja cada arma por segundo (tools/atraco_prueba.cjs armas) y a qué distancia se pelea con ella.
  const FUERZA = { quack_blaster: 22, breadcrumb_shotgun: 43, feather_gun: 38, bread_boomerang: 50, rubber_duck_cannon: 51, baguette_launcher: 50, quack_laser: 52, golden_egg_revolver: 48, tactical_toaster: 42, egg_cannon: 51, baguette_sniper: 53, plasma_baker: 55, homing_crumbs: 38, bread_sword: 52, quack_katana: 56, dough_hammer: 50, rolling_bat: 47, butter_knives: 46, giant_fork: 54, mixer_saw: 49, toothpick_crossbow: 46, brulee_torch: 44, popcorn_pot: 47, zap_microwave: 56 }, GUSTO = { breadcrumb_shotgun: 90, bread_boomerang: 120, bread_sword: 34, quack_katana: 42, dough_hammer: 44, rolling_bat: 34, butter_knives: 28, giant_fork: 60, mixer_saw: 32, brulee_torch: 58 };
  const l = document.createElement('canvas'), e = G.createEngine(l, l.getContext('2d')); e.testing = true; e.metaLevels = {}; e.seedInput = 'TREN' + n; e.difficulty = dif; e.lugar = lugar; e.banda = { liberados: ['radio', 'bolillo', 'tupper', 'ganzua'], escogido: 'pollito', marcas: [] }; G.startGame(e, 'pollito', 0); e.run.rosca = rosca ? Q.nuevaRosca() : undefined; e.lastInput = 'keyboard';
  const p = e.player, lista = [], tramos = [], B = e.bindings, vida0 = p.maxHp; let max = p.maxHp, fila = null; const atoradas = [], ollas = [];
  const jugando = () => { e.state = S.PLAYING; e.floorIntroTimer = 0; e.transition.active = false; e.activeSwap = null; };
  /** Un cuadro del juego con la vida siempre a medias, para ver lo que quita y lo que da. */
  const cuadro = (hp = Math.max(3, p.maxHp - 1.5)) => {
    const van = e.run.rosca?.van, rey = p.corona; p.hp = Math.min(hp, p.maxHp); const h = p.hp, g = e.run.dmgTaken; balas0 = e.projectiles.filter(b => !b.friendly).map(b => ({ x: b.x + b.vx, y: b.y + b.vy, type: b.type })); G.updateEngine(e); const quita = e.run.dmgTaken - g, da = p.hp - h + quita;
    if (p.corona && !rey) { lista.push({ corona: 1 }); max = p.maxHp; } else if (p.maxHp !== max) { lista.push({ max: p.maxHp - (p.corona ? 1 : 0) }); max = p.maxHp; } else if (da > .01) { lista.push(e.run.rosca?.van !== van ? { rebanada: Math.min(1, da) } : da); fila.cura += da; } if (quita > 0) { lista.push(-quita); fila.golpes += quita; const de = fila.de; de[fila.donde] = (de[fila.donde] ?? 0) + quita; const q = quien(); fila.quien[q] = (fila.quien[q] ?? 0) + quita; }
    if (e.state === S.GAME_OVER) { e.state = S.PLAYING; p.hp = p.maxHp; } if (!e.fuga) e.transition.active = false;
  };
  /** Qué le pegó: lo que arde, la bala que ya no está, o el que tiene encima. */
  const quien = () => {
    const c = G.getContentOf(e), x = p.x + 7, y = p.y + 8, l = (c.lumbre ?? []).find(q => q.avisa <= 0 && Math.hypot(q.x - x, q.y - y) < q.r + 6); if (l) return l.de;
    const b = balas0.filter(q => Math.hypot(q.x - x, q.y - y) < 24)[0]; if (b) return 'tiro ' + b.type; if (c.viga?.pasa) return 'puente'; const g = c.enemies.map(q => [Math.hypot(q.x + q.size / 2 - x, q.y + q.size / 2 - y) - q.size / 2, q.cosa?.que ?? (q.bossType || q.type)]).sort((a, b) => a[0] - b[0])[0];
    return g && g[0] < 16 ? g[1] : 'otra cosa';
  };
  let balas0 = [];
  const pon = (x, y) => { p.x = x - 7; p.y = y - 8; p.vx = p.vy = 0; }, suelta = () => { for (const k of Object.keys(e.keys)) e.keys[k] = false; e.mouseDown = false; };
  // Con el taller cuenta también el nivel: una espada mejorada le gana a un horno de fábrica.
  const fuerza = w => w ? (FUERZA[w.id] ?? 20) * (TA ? TA.PEGA[TA.nivelDe(w)] : 1) * (w.cambio !== undefined ? 1.2 : 1) : 0, encuentra = (id, q) => TA ? TA.hallada(e, id, q) : { ...D.WEAPONS[id] };
  const mejorArma = () => { let i = 0; p.weapons.forEach((w, k) => { if (fuerza(w) > fuerza(p.weapons[i])) i = k; }); p.activeWeapon = i; };
  const armaNueva = (id, q) => { const w = encuentra(id, q), libre = p.weapons.findIndex(w => !w), peor = libre >= 0 ? libre : p.weapons.reduce((m, w, i) => fuerza(w) < fuerza(p.weapons[m]) ? i : m, 0); if (libre >= 0 || fuerza(w) > fuerza(p.weapons[peor])) p.weapons[peor] = w; mejorArma(); };
  /** En la entrada: sube su mejor arma hasta donde alcance, y luego la otra si es buena. Entre los dos cambios, una vez uno y otra vez el otro. */
  const alTaller = () => {
    const c = G.getContentOf(e); if (!TA || !c.taller) return; const u = TA.puntoMesa(c.taller), antes = p.crumbs; usa(u.x, u.y); if (!e.taller) { atoradas.push(`${n}: no abre el taller`); return; }
    for (let i = 0; i < 8; i++) { const l = p.weapons.map((w, k) => ({ w, k })).filter(o => o.w && o.w.id !== 'quack_blaster' && TA.nivelDe(o.w) < TA.NIVELES).sort((a, b) => fuerza(b.w) - fuerza(a.w)), o = l[0]; if (!o || !G.mejoraEnTaller(e, o.k, (n + e.map.floorIndex) % 2)) break; }
    G.cancelSwap(e); mejorArma(); fila.taller = (fila.taller ?? 0) + antes - p.crumbs;
  };
  /** Si lo que toma es un arma, se cambia por la que trae en la mano: antes saca la más floja. */
  const usa = (x, y) => { suelta(); if (p.weapons.every(Boolean)) p.activeWeapon = fuerza(p.weapons[0]) < fuerza(p.weapons[1]) ? 0 : 1; pon(x, y); cuadro(1); pon(x, y); e.keys[B.interact] = true; cuadro(1); e.keys[B.interact] = false; mejorArma(); e.activeSwap = null; if (e.state !== S.PLAYING) e.state = S.PLAYING; };
  /** Lo que ya está ardiendo se ve mejor que el aviso: se le da otra oportunidad de notarlo. */
  const ardiendo = new WeakMap(), prende = o => { if (!ardiendo.has(o)) ardiendo.set(o, {}); return ardiendo.get(o); };
  /** Con la sala limpia: lo que hay en el piso, el cofre, el pedestal, lo que se escoge y lo que alcanza en la tienda. */
  const recoge = c => {
    const junta = () => { for (let i = 0; i < 40 && c.pickups.length; i++) { const q = c.pickups[0], n = c.pickups.length; pon(q.x + 6, q.y + 6); for (let k = 0; k < 24 && c.pickups.includes(q); k++) { pon(q.x + 6, q.y + 6); cuadro(1); } if (c.pickups.length === n) c.pickups.shift(); } };
    junta(); if (c.chest && !c.chest.opened) { usa(c.chest.x + 10, c.chest.y + 24); junta(); }
    if (c.choices && !c.choiceTaken) { const l = c.choices, i = Math.max(0, l.findIndex(q => !q.isFood && !q.isWeapon && !D.ACTIVE_ITEMS?.[q.itemId])); const u = W.pedestalInteractPoint(l[i]); usa(u.x, u.y + 14); c.choiceTaken = true; }
    if (c.pedestal && !c.pedestal.taken) { const u = W.pedestalInteractPoint(c.pedestal); for (let k = 0; k < 30; k++) cuadro(1); usa(u.x, u.y + 14); c.pedestal.taken = true; }
    for (let i = 0; i < 8 && c.items.length; i++) { const q = c.items[0], n = c.items.length; if (q.isWeapon) { armaNueva(q.itemId, q); c.items.shift(); continue; } usa(q.x + 8, q.y + 8); if (c.items.length === n) c.items.shift(); }
    if (c.shopItems) for (const comida of [false, true]) for (const q of [...c.shopItems].sort((a, b) => a.cost - b.cost)) { if (q.sold || !!q.isFood !== comida || p.crumbs < G.shopPrice(e, q) || q.isWeapon && fuerza(encuentra(q.itemId)) <= Math.max(...p.weapons.map(fuerza))) continue; const antes = p.crumbs; usa(q.x, q.y); fila.tienda = (fila.tienda ?? 0) + Math.max(0, antes - p.crumbs); }
    junta(); mejorArma(); const s = e.run.rosca, r = e.map.rooms.get(e.currentKey); if (!s) return;
    if (c.rebanada) { Object.assign(c.rebanada, Q.libreCerca(r, c.rebanada.x, c.rebanada.y), { en: 'piso', cae: 99 }); pon(c.rebanada.x, c.rebanada.y); for (let i = 0; i < 90 && (c.rebanada || (s.fiesta ?? 0) > 170); i++) cuadro(1); if (c.rebanada) atoradas.push(`${n}: no alcanza la rebanada`); }
    for (let i = 0; i < 70 && s.calor >= Q.HIERVE && !c.olla; i++) cuadro(1);
    if (c.olla && c.olla.abre === undefined) { const a0 = e.alert; usa(c.olla.x, c.olla.y); if (c.olla.abre === undefined) atoradas.push(`${n}: no abre la olla`); else { c.olla.tomado = 0; lista.push({ tamal: 1 }); ollas.push(e.alert - a0); } }
  };
  /** Pelea hasta que `listo` diga. Con `hacia`, camina para allá mientras dispara. */
  const pelea = (s, k, tope, listo, hacia) => {
    const c = G.getContentOf(e), antes = new Map(), ojo = new WeakMap(), ve = x => { if (!ojo.has(x)) ojo.set(x, suerte() < .66); return ojo.get(x); }; let f = 0, quieto = 0, ux = 0, uy = 0, giro = 1, camino = [];
    for (; f < tope && !listo(); f++) {
      const px = p.x + 7, py = p.y + 8, a = c.acto ?? {}, todos = c.enemies.filter(q => q.hp > 0 && !J.intocable(q)).map(q => ({ q, x: q.x + q.size / 2, y: q.y + q.size / 2 })).map(o => ({ ...o, d: Math.hypot(o.x - px, o.y - py) })).sort((a, b) => a.d - b.d), jefe = c.enemies.find(q => q.isBoss);
      // A quién: el más cercano. De las campanas, la buena si la vio. De las palancas, el freno cuando el jefe está frente a la caldera.
      const vivos = todos.filter(o => !J.noSeApunta(o.q)), campana = todos.find(o => o.q.cosa?.que === 'campana' && (ve(o.q) ? o.q.cosa.buena : false)), freno = jefe && !J.abierto(jefe) && J.frenteCaldera(jefe, a) && ve(jefe) ? todos.find(o => o.q.cosa?.que === 'palanca' && o.q.cosa.cual === 'freno') : null, t = freno ?? campana ?? vivos.find(o => !o.q.cosa || o.d < 90) ?? vivos[0] ?? todos.find(o => !o.q.cosa); let mx = 0, my = 0;
      const w = p.weapons[p.activeWeapon], gusto = GUSTO[w.id] ?? 150; e.mouseDown = !!t;
      if (t) { const v0 = antes.get(t.q.id), vuelo = w.rayo || w.cerca ? 0 : Math.min(30, t.d / w.projectileSpeed); e.mouseX = t.x + (v0 ? (t.x - v0[0]) * vuelo : 0); e.mouseY = t.y + (v0 ? (t.y - v0[1]) * vuelo : 0); }
      const cerca = vivos.find(o => !o.q.cosa) ?? t;
      if (hacia) { const [X, Y] = hacia; if (Math.hypot(X - px, Y - py) > 10) { if (f % 10 === 0 || !camino.length) camino = ruta(s, px, py, X, Y); while (camino.length && Math.hypot(camino[0][0] - px, camino[0][1] - py) < 8) camino.shift(); const q = camino[0] ?? [X, Y], d = Math.hypot(q[0] - px, q[1] - py) || 1; mx = (q[0] - px) / d * 2; my = (q[1] - py) / d * 2; } }
      else if (cerca) { if (f % 240 === 239) giro = -giro; const rx = (cerca.x - px) / (cerca.d || 1), ry = (cerca.y - py) / (cerca.d || 1), r = Math.max(-1, Math.min(1, (cerca.d - gusto - cerca.q.size / 2 + 8) / 45)); mx = -ry * giro + rx * r * 1.2; my = rx * giro + ry * r * 1.2; }
      for (const o of vivos) if (!(o.q.cosa && o.q.cosa.hace !== 'vuela') && o.d < Math.min(62, gusto * .75) + o.q.size / 2 - 8) { mx -= (o.x - px) / 26; my -= (o.y - py) / 26; }
      antes.clear(); for (const o of todos) antes.set(o.q.id, [o.x, o.y]);
      if (!hacia) { mx += px < 60 ? 1 : px > AN - 60 ? -1 : 0; my += py < 60 ? 1 : py > AL - 60 ? -1 : 0; }
      let urge = null; const vuela = [...e.projectiles.filter(b => !b.friendly).map(b => ({ b, x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: 20 })), ...c.enemies.filter(q => q.cosa?.hace === 'vuela').map(q => ({ b: q, x: q.x + q.size / 2, y: q.y + q.size / 2, vx: q.vx, vy: q.vy, r: q.size / 2 + 14 }))];
      for (const b of vuela) { if (!ve(b.b)) continue; const dx = px - b.x, dy = py - b.y, v2 = b.vx * b.vx + b.vy * b.vy || .01, tt = (dx * b.vx + dy * b.vy) / v2; if (tt < 0 || tt > 34) continue; const ax = dx - b.vx * tt, ay = dy - b.vy * tt, a = Math.hypot(ax, ay); if (a > b.r) continue;
        const v = Math.sqrt(v2), lado = a > 1 ? 1 : 0, qx = lado ? ax / a : -b.vy / v, qy = lado ? ay / a : b.vx / v, peso = 3.4 * (1 - tt / 44); mx += qx * peso; my += qy * peso; if (tt < 9 && a < b.r - 6) urge = [qx, qy]; }
      // Lo que avisa en el piso: brasas, truenos, vapor, el boleto y el puente. Se quita si lo vio.
      for (const o of [...(c.lumbre ?? []).map(q => ({ o: q, x: q.x, y: q.y, r: q.r })), ...(a.truenos ?? []).map(q => ({ o: q, x: q.x, y: q.y, r: q.r })), ...(c.puddles ?? []).filter(q => q.r).map(q => ({ o: q, x: q.x, y: q.y, r: q.r }))]) { const d = Math.hypot(px - o.x, py - o.y); if (d > o.r + 16 || !(ve(o.o) || o.o.avisa <= 0 && ve(prende(o.o)))) continue; mx += (px - o.x) / (d || 1) * 2.6; my += (py - o.y) / (d || 1) * 2.6; }
      if (a.boleto && a.boleto.falta > 0 && ve(a.boleto)) { const Y = L + (a.boleto.fila + .5) * J.altoFila(); if (Math.abs(py - Y) > J.altoFila() / 2 - 16) my += Math.sign(Y - py) * 4; }
      for (const v of a.vapor ?? []) if (ve(v) && J.enVapor(v.lineas, py)) { let mejor = py, d = 1e9; for (let y = L + 10; y < AL - L - 8; y += 6) if (!J.enVapor(v.lineas, y) && Math.abs(y - py) < d) { d = Math.abs(y - py); mejor = y; } my += Math.sign(mejor - py) * 5; }
      if (c.viga?.avisa && ve(c.viga)) { const l = T.resguardos(s.layout).map(q => [q.x + q.w / 2, q.y + q.h / 2]).sort((q, o) => Math.hypot(q[0] - px, q[1] - py) - Math.hypot(o[0] - px, o[1] - py))[0]; if (l) { const cam = ruta(s, px, py, l[0], l[1]), q = cam.find(z => Math.hypot(z[0] - px, z[1] - py) > 8) ?? l; mx = (q[0] - px) / 4; my = (q[1] - py) / 4; } }
      if (c.viga?.pasa && T.cubierto(s.layout, px, py + 2)) mx = my = 0;
      if (quieto > 12 && !(c.viga?.avisa || c.viga?.pasa) && !(hacia && Math.hypot(hacia[0] - px, hacia[1] - py) < 12)) { const z = f * 2.4; mx = Math.cos(z); my = Math.sin(z); }
      const anda = (x, y) => { const m = Math.hypot(x, y) || 1; e.keys[B.moveLeft] = x / m < -.38; e.keys[B.moveRight] = x / m > .38; e.keys[B.moveUp] = y / m < -.38; e.keys[B.moveDown] = y / m > .38; };
      if (p.dashCooldown <= 0 && t) { if (urge) { anda(...urge); G.handleDash(e); } else if (cerca && cerca.d < 26) { anda(px - cerca.x, py - cerca.y); G.handleDash(e); } }
      if (Math.hypot(mx, my) < .15) suelta0(); else anda(mx, my); e.mouseDown = !!t;
      const junto = vivos.filter(o => o.d < 130).length, balas = vuela.filter(b => Math.hypot(b.x - px, b.y - py) < 84).length; if (p.activeItemCooldown <= 0 && p.activeItem && (junto > 2 || balas > 2)) G.handleActiveItem(e);
      e.keys[B.interact] = !!hacia?.[2] && Math.hypot(hacia[0] - px, hacia[1] - py) < 30; e.activeSwap = null; const k0 = e.currentKey; cuadro();
      if (e.state !== S.PLAYING) { if (e.fuga?.fuera) break; e.state = S.PLAYING; } if (!hacia) e.transition.active = false; if (e.currentKey !== k0) break;
      quieto = Math.abs(p.x - ux) + Math.abs(p.y - uy) < .3 ? quieto + 1 : 0; ux = p.x; uy = p.y; if (f % 900 === 899 && !hacia) pon(AN / 2, 200);
    }
    suelta(); return f;
  };
  const suelta0 = () => { for (const k of [B.moveLeft, B.moveRight, B.moveUp, B.moveDown]) e.keys[k] = false; };
  const ruta = (r, x0, y0, x1, y1) => {
    const P = 16, w = Math.ceil(AN / P), h = 22, id = (a, b) => b * w + a, en = (v, m) => Math.max(0, Math.min(m - 1, Math.round(v / P))), a1 = en(x1 - 7, w), b1 = en(y1 - 8, h), ini = id(en(x0 - 7, w), en(y0 - 8, h)), de = new Int32Array(w * h).fill(-1), cola = [ini]; de[ini] = ini; let mejor = ini, md = 1e9;
    for (let i = 0; i < cola.length; i++) { const c = cola[i], a = c % w, b = (c / w) | 0, d = Math.hypot(a - a1, b - b1); if (d < md) { md = d; mejor = c; } if (d < .5) break; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const A = a + x, Q = b + y; if (A < 0 || Q < 0 || A >= w || Q >= h || de[id(A, Q)] >= 0 || G.boxBlocked(r, A * P, Q * P, 14, 16) || x && y && (G.boxBlocked(r, A * P, b * P, 14, 16) || G.boxBlocked(r, a * P, Q * P, 14, 16))) continue; de[id(A, Q)] = c; cola.push(id(A, Q)); } }
    const l = []; for (let c = mejor; c !== de[c]; c = de[c]) l.push([(c % w) * P + 7, ((c / w) | 0) * P + 8]); l.reverse(); if (md < 1.5) l.push([x1, y1]); return l;
  };
  const DV = C.DIR_VECTORS, vecinas = r => r.doors.map(d => [d, `${r.gx + DV[d].x},${r.gy + DV[d].y}`]).filter(([, k]) => e.map.rooms.has(k));
  const nuevo = nombre => { tramos.push(fila = { nombre, golpes: 0, cura: 0, cuadros: 0, salas: 0, de: {}, quien: {}, donde: '' }); };
  for (let paso = 0; paso < 8; paso++) {
    const piso = e.map.floorIndex, tren = R.esTren(piso); nuevo(R.donde(piso).dice); jugando(); const vistas = new Set([e.currentKey]), entrada = e.currentKey; fila.bolsa = p.crumbs; if (!taller) alTaller();
    for (;;) {
      // Lo que se alcanza desde donde ya anduvo: primero las peleas de cerca, luego lo que abren las llaves, y el jefe al final.
      const puede = []; for (const k of vistas) for (const [d, q] of vecinas(e.map.rooms.get(k))) { const r = e.map.rooms.get(q); if (!vistas.has(q) && !puede.some(z => z.k === q)) puede.push({ k: q, r, de: d, desde: k, llave: K.specialRoomLocked(r) ? K.specialRoomKeyCost(r) : 0 }); }
      const van = puede.filter(z => z.r.type !== 'BOSS' && z.r.type !== 'SECRET' && z.llave <= p.bankKeys).sort((a, b) => (b.llave - a.llave) || a.r.distance - b.r.distance), v = van[0] ?? puede.find(z => z.r.type === 'BOSS'); if (!v) break;
      // Antes del jefe, una vuelta a la entrada: ya trae lo que juntó en el piso.
      if (v.r.type === 'BOSS' && taller !== 'no') { e.projectiles = []; G.enterRoom(e, entrada, 'N'); jugando(); alTaller(); }
      if (v.llave) K.tryUnlockSpecialRoom(v.r, p); if (tren && T.trasEscalera(v.r) && (n + v.r.gx) % 2) T.ponTecho(e.map, v.k, e.run.seed);
      vistas.add(v.k); e.projectiles = []; G.enterRoom(e, v.k, v.de); jugando(); fila.donde = v.r.techo ? 'techo' : v.r.type; const c = G.getContentOf(e), jefe = v.r.type === 'BOSS', jefeEs = c.enemies.find(q => q.isBoss)?.bossType;
      if (!v.r.cleared) { fila.salas++; const f = pelea(v.r, v.k, 60 * 100, () => v.r.cleared); fila.cuadros += f; if (jefe) fila.jefe = { quien: jefeEs, s: f / 60, arma: p.weapons[p.activeWeapon].id }; if (e.currentKey !== v.k) { G.enterRoom(e, v.k, v.de); jugando(); } if (!v.r.cleared) { atoradas.push(`${n} ${fila.nombre} ${fila.donde}: ${c.enemies.map(q => (q.cosa?.que ?? (q.bossType || q.type)) + ' ' + Math.round(q.hp) + '/' + q.maxHp + ' en ' + Math.round(q.x) + ',' + Math.round(q.y))} con ${p.weapons[p.activeWeapon].id} en ${Math.round(p.x)},${Math.round(p.y)}`); c.enemies.length = 0; for (let i = 0; i < 90 && !v.r.cleared; i++) cuadro(); v.r.cleared = true; } }
      e.projectiles = []; if (jefe) for (let i = 0; i < 130 && !c.stairs && !c.pan; i++) { suelta(); cuadro(); jugando(); } for (let i = 0; i < 40; i++) { cuadro(); jugando(); } recoge(c); if (jefe) break;
    }
    const c = G.getContentOf(e); if (c.pan) { G.agarrarPan(e); break; } if (!c.stairs) { atoradas.push(`${n} ${fila.nombre}: no hay escalera (${e.currentKey} ${e.map.rooms.get(e.currentKey).type} premio ${c.rewardTimer} estado ${e.state} cae ${e.bossDefeatTimer})`); break; }
    c.stairs.unlocked = true; G.descendStairs(e); fila.donde = 'baja'; e.floorClearTimer = 58; for (let i = 0; i < 9 && e.map.floorIndex === piso; i++) cuadro(Math.max(1, p.maxHp - 3)); if (e.map.floorIndex === piso) { atoradas.push(`${n} no baja`); break; }
  }
  if (e.fuga) {
    nuevo('salida'); jugando(); for (let i = 0; i < 12 && !e.fuga.fuera; i++) {
      const r = e.map.rooms.get(e.currentKey), k = e.currentKey, furgon = E.esFurgon(r), d = R.esTren(e.map.floorIndex) ? 'W' : 'E', t = C.DOOR_TILE[d]; fila.donde = furgon ? 'furgón' : 'ruta'; fila.salas++;
      fila.cuadros += pelea(r, k, 60 * 60, () => e.fuga.fuera || e.currentKey !== k, furgon ? [E.ENGANCHE.x - 22, E.ENGANCHE.y, true] : [t.x * L + 16 + DV[d].x * 14, t.y * L + 16 + DV[d].y * 14]); if (e.currentKey === k && !e.fuga.fuera) { atoradas.push(`${n} salida ${k}`); break; }
    }
  }
  return { n, lista, tramos, atoradas, ollas: ollas.length, rebanadas: e.run.rosca?.van ?? 0, vida: vida0, objetos: p.items.length, armas: p.weapons.map(w => w?.id), reloj: e.fuga ? Math.round(e.fuga.tiempo / 60) : null, trozos: e.fuga?.trozos ?? null, fuera: !!e.fuga?.fuera, migajas: e.stats.breadStolen, queda: p.crumbs, niveles: p.weapons.map(w => w?.nivel ?? 1) };
};

/** De cada cien veces, cuántas gana quien recibe solo esa parte de los golpes. Los corazones de más se pierden, como en el juego. */
function gana(corridas, parte, veces = 300, gente = 1) {
  corridas = corridas.filter(c => c.fuera);
  let si = 0, r = 99; const azar = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const c of corridas) for (let i = 0; i < veces; i++) { let max = c.vida, hp = max, vivo = true, rey = 0, escudos = 0; for (const x of c.lista) {
    if (typeof x !== 'object') { if (x > 0) hp = Math.min(max, hp + x); else { const da = Math.floor(parte) + (azar() < parte % 1 ? 1 : 0); if (da && escudos) escudos--; else if ((hp += x * da) <= 0) { vivo = false; break; } } }
    else if (x.max) { const m = x.max + rey; hp = Math.min(hp + Math.max(0, m - max), m); max = m; }
    else if (x.rebanada) { if (gente === 1 || azar() < 1 / gente) hp = Math.min(max, hp + x.rebanada); }
    else if (x.corona) { if (gente === 1 || azar() < 1 / gente) { rey = 1; hp = ++max; } }
    else if (hp <= max - 1) hp++; else escudos++; } if (vivo) si++; }
  return si / corridas.length / veces;
}
const busca = (corridas, meta) => { let a = 0, b = 4; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (gana(corridas, m, 120) > meta) a = m; else b = m; } return (a + b) / 2; };

(async () => {
  const nav = await chromium.launch(), ROSCA = QUE === 'rosca', GENTE = +(process.env.GENTE ?? 1), SIN = process.env.SIN && JSON.parse(require('fs').readFileSync(process.env.SIN)); let mal = 0; const BANCO = process.env.BANCO && JSON.parse(require('fs').readFileSync(process.env.BANCO)), t0 = Date.now(), pide = [], da = {};
  for (let n = +(process.env.DESDE ?? 0); n < +(process.env.DESDE ?? 0) + +N; n++) for (const dif of DIFS.split(',')) for (const lugar of LUGARES.split(',')) for (const rosca of ROSCA ? SIN ? [true] : [false, true] : [false]) pide.push({ lugar, n, dif, rosca, taller: process.env.TALLER });
  await Promise.all([0, 1, 2, 3].map(async () => { const c = await nav.newContext(CEL ? CELULAR : PC), p = await c.newPage(); p.on('pageerror', x => { mal++; console.log('error:', x.message.slice(0, 200)); }); await p.addInitScript(() => { window.AudioContext = window.webkitAudioContext = undefined; }); if (GENTE > 1) await p.route('**/src/rosca/rosca.ts*', async r => { const a = await r.fetch(), t = await a.text(), b = t.replace('cuantos = 1', 'cuantos = 0').replace('(cuantos - 1)', String(GENTE - 1)); if (b === t || !b.includes(`POR_AMIGO * ${GENTE - 1}`)) throw new Error('no está POR_AMIGO'); await r.fulfill({ response: a, body: b }); }); await p.goto(U + '/src/game/constants.ts'); for (let x; (x = pide.shift());) (da[x.dif + x.lugar + (x.rosca ? '+' : '')] ??= []).push(await p.evaluate(JUEGA, x)); }));
  await nav.close(); if (process.env.GUARDA) require('fs').writeFileSync(process.env.GUARDA, JSON.stringify(da));
  const NOMBRE = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil', mad: 'Loco por el pan' }, med = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length, pc = v => Math.round(v * 100);
  if (ROSCA) {
    for (const dif of DIFS.split(',')) for (const lugar of LUGARES.split(',')) {
      const sin = da[dif + lugar] ?? SIN[dif + lugar], con = da[dif + lugar + '+'], pelado = con.map(c => ({ ...c, lista: c.lista.filter(x => !(x.rebanada || x.corona || x.tamal)) })), golpes = l => med(l, x => x.tramos.reduce((a, t) => a + t.golpes, 0)).toFixed(1), p = [.25, .5, .75].map(m => busca(sin, m));
      const va = gana(con, p[1], 300, GENTE), ok = Math.abs(va - .5) <= .05, at = con.flatMap(x => x.atoradas); if (!ok) mal++;
      console.log(`${ok ? '✓' : '✗'} ${NOMBRE[dif]}, ${lugar}${GENTE > 1 ? `, entre ${GENTE}` : ''}: de 50, ${pc(va)} · de 25, ${pc(gana(con, p[0], 300, GENTE))} · de 75, ${pc(gana(con, p[2], 300, GENTE))} · solo por la alerta ${pc(gana(pelado, p[1]))} | golpes ${golpes(sin)} y ${golpes(con)}, rebanadas ${med(con, x => x.rebanadas).toFixed(1)}, ollas ${med(con, x => x.ollas).toFixed(1)}, salen ${con.filter(c => c.fuera).length} de ${con.length} y ${sin.filter(c => c.fuera).length} de ${sin.length}${at.length ? ` | ${at.length} atoradas: ${at.slice(0, 3).join(' | ')}` : ''}`);
    }
    console.log(`\n${N} corridas por fila · ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exitCode = mal ? 1 : 0; return;
  }
  for (const dif of DIFS.split(',')) {
    console.log(`\n== ${NOMBRE[dif]}`);
    for (const lugar of LUGARES.split(',')) { const l = da[dif + lugar], filas = Math.max(...l.map(x => x.tramos.length)); console.log(`${lugar.padEnd(5)} golpes ${med(l, x => x.tramos.reduce((a, t) => a + t.golpes, 0)).toFixed(0)} · corazones ${med(l, x => x.vida + x.tramos.reduce((a, t) => a + t.cura, 0)).toFixed(0)} · pelea ${med(l, x => x.tramos.reduce((a, t) => a + t.cuadros, 0) / 3600).toFixed(1)} min · objetos ${med(l, x => x.objetos).toFixed(1)} · migajas ${med(l, x => x.migajas).toFixed(0)} (le sobran ${med(l, x => x.queda ?? 0).toFixed(0)}) · reloj ${med(l, x => x.reloj ?? 0).toFixed(0)} s · trozos ${med(l, x => x.trozos ?? 0).toFixed(1)}`);
      for (let i = 0; i < filas; i++) { const t = l.map(x => x.tramos[i]).filter(Boolean), de = {}; for (const x of t) for (const [k, v] of Object.entries(x.de)) de[k] = (de[k] ?? 0) + v / l.length; console.log(`   ${t[0].nombre.padEnd(8)} golpes ${med(t, x => x.golpes).toFixed(1).padStart(5)} cura ${med(t, x => x.cura).toFixed(1).padStart(4)} seg ${(med(t, x => x.cuadros) / 60).toFixed(0).padStart(4)} salas ${med(t, x => x.salas).toFixed(1)} llega con ${med(t, x => x.bolsa ?? 0).toFixed(0).padStart(4)}, tienda ${med(t, x => x.tienda ?? 0).toFixed(0).padStart(3)}, taller ${med(t, x => x.taller ?? 0).toFixed(0).padStart(3)} | ${Object.entries(de).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`); }
      if (process.env.QUIEN) for (let i = 0; i < filas; i++) { const t = l.map(x => x.tramos[i]).filter(Boolean), de = {}; for (const x of t) for (const [k, v] of Object.entries(x.quien)) de[k] = (de[k] ?? 0) + v / l.length; console.log(`   ${t[0].nombre.padEnd(8)} ${Object.entries(de).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`); }
      if (process.env.QUIEN) for (let i = 0; i < filas; i++) { const de = {}; for (const x of l) { const j = x.tramos[i]?.jefe; if (j) (de[j.quien] ??= []).push(j.s); } if (Object.keys(de).length) console.log(`   jefe ${i + 1}: ${Object.entries(de).map(([k, v]) => `${k} ${v.length} veces, ${(v.reduce((a, b) => a + b) / v.length).toFixed(0)} s, la peor ${Math.max(...v).toFixed(0)}`).join(' · ')}`); }
      const at = l.flatMap(x => x.atoradas); if (at.length) console.log(`   sin terminar ${at.length}: ${at.slice(0, 6).join(' | ')}`); }
    const [b, t] = [da[dif + 'banco'] ?? BANCO?.[dif + 'banco'], da[dif + 'tren']]; if (!b || !t) continue; const p50 = busca(b, .5), va = gana(t, p50), ok = Math.abs(va - .5) <= .05; if (!ok) mal++;
    console.log(`${ok ? '✓' : '✗'} quien gana el banco 50 de cada 100 veces gana el tren ${pc(va)} (le toca ${p50.toFixed(2)} de cada golpe) · de 25, ${pc(gana(t, busca(b, .25)))} · de 75, ${pc(gana(t, busca(b, .75)))}`);
  }
  console.log(`\n${N} corridas por fila · ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exitCode = mal ? 1 : 0;
})();
