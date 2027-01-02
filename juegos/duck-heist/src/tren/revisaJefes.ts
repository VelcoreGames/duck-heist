// Los cuatro jefes del tren: que cada idea funcione de los dos lados, que sus cosas no estorben y que solo salgan en el tren.
import { apunta, conGuardado, corre, mias, motorDe, type Prueba } from '../atraco/pruebas';
import { centro } from '../atraco/revisaGuardias';
import { CATALOG } from '../game/catalog';
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../game/constants';
import { FLOOR_BOSS_POOL, rotatingBossIds } from '../game/bossExpansion';
import { WEAPONS } from '../game/data';
import { boxBlocked, casillas, currentRoomOf, damageEnemy, enterRoom, getContentOf, jefesDelSinFin, ponEquipo, resumeHeistGame, saveHeistCheckpoint, type GameEngine } from '../game/engine';
import { TouchInput, touchState } from '../game/touchInput';
import type { Enemy, RoomContent } from '../game/types';
import { consejoDe } from '../partida/consejos';
import { flechas } from '../partida/encima';
import { DEL_TREN } from './fichasJefes';
import { type Acto, abierto, altoFila, altoLinea, CAMPANAS, cosasDe, empieza, enVapor, FRENO, frenteCaldera, intocable, PALANCA, PARED, planDe, SILBATO, VAPOR, type Palanca } from './jefes';
import { alTramo, enTren, juega } from './revisaTren';
import { generateMap } from '../game/mapgen';
import { equivale, esTren, TREN } from './tren';

type Dice = string | string[] | false | null | undefined;
const IDS = DEL_TREN.map(d => d.id), VIDA = [1, .6, .3];
interface Pelea { e: GameEngine; q: Enemy; c: RoomContent }
/** El vagón de ese jefe, con la pelea ya empezada en la fase que se pida. */
function pelea(t: number, fase = 0, semilla = 'JEFES1', con: Partial<GameEngine> = {}): Pelea {
  const e = alTramo(enTren(semilla, con), TREN + t); enterRoom(e, e.map.bossKey, null); juega(e); const c = getContentOf(e), q = c.enemies.find(x => x.isBoss)!; c.enemies.splice(0, c.enemies.length, ...c.enemies.filter(x => x.isBoss || x.cosa));
  q.spawnAnim = 0; c.seDanCuenta = 0; e.player.weapons = [{ ...WEAPONS.quack_blaster }, null]; e.player.activeWeapon = 0; e.player.items = []; e.player.x = T * 2.2; e.player.y = AL / 2 - 8; e.player.iFrames = 0; e.player.maxHp = e.player.hp = 60; q.hp = q.maxHp * VIDA[fase];
  if (fase) { corre(e, 1); q.stunned = 0; q.spawnAnim = 0; q.phaseTransition = 0; corre(e, 1); } return { e, q, c };
}
/** Empieza ese ataque ya. */
const haz = ({ q }: Pelea, que: string) => { empieza(q, que); q.recover = 0; };
const ve = (e: GameEngine, x: number, y: number) => { e.player.x = x - 7; e.player.y = y - 8; e.player.vx = e.player.vy = 0; };
const duro = (e: GameEngine) => { e.player.iFrames = 1e6; }, blando = (e: GameEngine) => { e.player.iFrames = 0; };
/** Corre unos cuadros con el pollito clavado en un punto y dice cuánta vida perdió. */
function aguanta(p: Pelea, n: number, x: number, y: number, cada?: (i: number) => void | boolean) { const a = p.e.player.hp; corre(p.e, n, i => { ve(p.e, x, y); return cada?.(i); }); return a - p.e.player.hp; }
/** Camina a esa altura, como lo haría una persona. */
function camina(e: GameEngine, y: number) { const K = e.bindings, d = y - e.player.y - 8; e.keys[K.moveUp] = d < -5; e.keys[K.moveDown] = d > 5; }
const quieta = (e: GameEngine) => { const K = e.bindings; for (const k of [K.moveUp, K.moveDown, K.moveLeft, K.moveRight]) e.keys[k] = false; };
const rompe = ({ e, c }: Pelea, g: Enemy) => damageEnemy(e, g, 1e5, false, c);
const palanca = (c: RoomContent, cual: Palanca) => cosasDe(c, 'palanca').find(g => g.cosa!.cual === cual)!;

const LISTAS: Record<string, () => Dice> = {
  'cada tramo tiene el suyo, solo': () => ['JEFES1', 'OTRO22', 'PAN777'].flatMap(s => [0, 1, 2, 3].flatMap(t => { const e = alTramo(enTren(s), TREN + t); enterRoom(e, e.map.bossKey, null); const l = getContentOf(e).enemies.filter(q => q.isBoss).map(q => q.bossType); return l.join() === IDS[t] ? [] : [`tramo ${t + 1} de ${s}: ${l}`]; })),
  'no salen en el banco, el diario ni el sin fin': () => { const fuera = [...FLOOR_BOSS_POOL.flat(), ...rotatingBossIds(), ...jefesDelSinFin('boss')]; return IDS.filter(id => fuera.includes(id)); },
  'están en la Colección, con su texto del tren': () => IDS.flatMap(id => { const f = CATALOG.find(c => c.id === id && c.category === 'bosses'); return !f ? [`${id} no está`] : /banco/i.test(f.flavor + f.mechanic) || !/tren/i.test(f.flavor + f.mechanic) ? [`${id}: ${f.flavor} ${f.mechanic}`] : []; }),
  'tienen su consejo': () => IDS.flatMap(id => { const t = consejoDe(id); return !t || t.length > 90 || !/^[A-ZÁÉÍÓÚ¡].*\.$/.test(t) ? [`${id}: "${t}" (${t.length})`] : []; }),
  'los ataques de cada fase existen y son más de dos': () => IDS.flatMap(id => [0, 1, 2].flatMap(f => planDe(id, f).length < 3 ? [`${id} en la fase ${f + 1}: ${planDe(id, f)}`] : [])),
};

const JUEGO: Record<string, () => Dice> = {
  'entre más difícil, más te avientan mientras tanto': () => IDS.flatMap((id, t) => {
    const n = (['easy', 'normal', 'hard', 'mad'] as const).map(difficulty => ['A', 'B', 'C'].reduce((suma, s) => { const p = pelea(t, 0, 'FONDO' + s, { difficulty }), ya = new Set<unknown>(); duro(p.e); corre(p.e, 1500, () => { p.q.hp = p.q.maxHp; ve(p.e, 200, 176); for (const b of p.e.projectiles) if (!b.friendly) ya.add(b); for (const g of cosasDe(p.c, 'maleta')) if (g.cosa!.hace === 'vuela' && Math.abs(g.vy) > .01) ya.add(g); }); return suma + ya.size; }, 0));
    return n[0] < n[1] && n[1] < n[2] && n[2] < n[3] && n[3] > n[1] * 1.25 ? [] : [`${id}: ${n}`];
  }),
  'cambian de fase y recogen lo que traían a medias': () => IDS.flatMap((id, t) => {
    const p = pelea(t), mal: string[] = []; duro(p.e); haz(p, planDe(id, 0)[0]); corre(p.e, 60);
    for (const f of [1, 2]) { p.q.stunned = 0; p.q.hp = p.q.maxHp * VIDA[f]; corre(p.e, 60); if (p.q.bossPhase !== f) mal.push(`${id} va en la fase ${p.q.bossPhase + 1} y no en la ${f + 1}`); const l = cosasDe(p.c).filter(g => g.cosa!.que !== 'palanca'); if (l.length || p.c.acto?.boleto || p.c.acto?.vapor) mal.push(`${id} dejó ${l.length} cosas de la fase ${f}`); }
    return mal;
  }),
  'en un minuto hacen todo lo suyo, dentro del vagón': () => IDS.flatMap((id, t) => [0, 1, 2].flatMap(f => {
    const p = pelea(t, f), mal: string[] = [], hizo = new Set<string>(); let tope = 0; duro(p.e); p.q.maxHp = 1e6; p.q.hp = 1e6 * VIDA[f];
    corre(p.e, 3600, i => { duro(p.e); p.e.player.hp = 60; p.q.hp = 1e6 * VIDA[f]; if (i % 120 === 0) ve(p.e, T * 2.5 + (i * 7) % (AN - T * 6), T * 2 + (i * 5) % (AL - T * 4)); hizo.add(p.q.hace ?? ''); tope = Math.max(tope, p.c.enemies.length + (p.c.lumbre?.length ?? 0)); if (![p.q.x, p.q.y].every(Number.isFinite) || p.q.x < 10 || p.q.y < 10 || p.q.x + p.q.size > AN - 10 || p.q.y + p.q.size > AL - 10) { mal.push(`se salió: ${p.q.x | 0},${p.q.y | 0}`); return true; } });
    for (const a of planDe(id, f)) if (!hizo.has(a)) mal.push(`nunca hizo ${a}`); if (tope > 80) mal.push(`${tope} cosas a la vez`); return mal.map(m => `${id}, fase ${f + 1}: ${m}`);
  })),
  // Adentro de la caldera no se le puede tirar a nadie, y la puerta nunca abriría.
  'los que llama no caen adentro de la caldera': () => { const p = pelea(3), r = currentRoomOf(p.e), mal = casillas(r, 1).filter(t => boxBlocked(r, t.x * T + 8, t.y * T + 8, 16, 16)); return mal.map(t => `${t.x},${t.y}`); },
  'al caer se van sus cosas y se abre la puerta': () => IDS.flatMap((id, t) => {
    const p = pelea(t), mal: string[] = []; duro(p.e); haz(p, planDe(id, 0)[0]); corre(p.e, 70); const n = cosasDe(p.c).length; if (t !== 1 && !n) mal.push(`${id} no sacó nada`); rompe(p, p.q); corre(p.e, 4);
    if (cosasDe(p.c).length) mal.push(`${id} dejó ${cosasDe(p.c).length} cosas`); if (!currentRoomOf(p.e).cleared) mal.push(`${id}: la puerta sigue cerrada`); if (p.c.acto?.boleto || p.c.acto?.vapor || p.c.acto?.truenos || p.c.lumbre?.length) mal.push(`${id} siguió atacando`); return mal;
  }),
  'sus cosas no cuentan como guardias ni dan botín': () => {
    const p = pelea(2); duro(p.e); haz(p, 'campanas'); corre(p.e, 6); const antes = [p.e.stats.enemiesDefeated, p.c.pickups.length, p.e.player.combo, p.e.deathEchoes.length].join(), l = cosasDe(p.c, 'campana'); if (l.length !== 3) return `${l.length} campanas`;
    for (const g of l) { g.cosa!.hace = 'lista'; } rompe(p, l.find(g => !g.cosa!.buena)!); corre(p.e, 2); const luego = [p.e.stats.enemiesDefeated, p.c.pickups.length, p.e.player.combo, p.e.deathEchoes.length].join(); return antes !== luego && `${antes} y luego ${luego}`;
  },
  'no se descubren como guardias': () => { const p = pelea(3); return Object.values(p.e.discovered).flat().filter(x => ['maleta', 'campana', 'palanca'].includes(x)); },
  'en el celular no se les apunta solo, ni salen flechas hacia ellas': () => {
    const mal: string[] = [], solo = (e: GameEngine) => { const toca = new TouchInput(); touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; toca.poll(e, () => {}, () => true); const a = e.touchAim?.locked ? { ...e.touchAim } : null; toca.reset(e); return a; };
    for (const [t, que] of [[2, 'campana'], [3, 'palanca']] as const) {
      const p = pelea(t); if (t === 2) { haz(p, 'campanas'); corre(p.e, 3); } const g = cosasDe(p.c, que)[1], m = centro(g); p.q.x = m.x + 110; p.q.y = m.y + 60; ve(p.e, m.x, m.y + 40); const a = solo(p.e), b = centro(p.q);
      if (!a || Math.hypot(a.x - b.x, a.y - b.y) > 6) mal.push(`${que}: apunta a ${a ? `${a.x | 0},${a.y | 0}` : 'nadie'}`); const f = flechas({ x: AN, y: AL, ancho: 10, alto: 10, escala: 1, dpr: 1 } as never, p.e, []); if (f.some(x => x.id === g.id)) mal.push(`flecha hacia una ${que}`);
    } return mal;
  },
  'un guardado a media pelea sigue igual': () => conGuardado(() => {
    const p = pelea(3), g = palanca(p.c, 'vapor'), o = enTren('OTRO22', { testing: false }); p.e.testing = false; rompe(p, g); saveHeistCheckpoint(p.e, false); if (!resumeHeistGame(o)) return 'no se reanuda'; const c = getContentOf(o), h = cosasDe(c, 'palanca');
    return h.length !== 3 || !c.acto?.caldera || !c.acto.vapor?.length || !h.find(x => x.cosa!.cual === 'vapor')?.cosa!.t ? `${h.length} palancas, ${JSON.stringify(c.acto)}` : false;
  }),
};

// ---- El Maletero
const MALETERO: Record<string, () => Dice> = {
  'su pared tapa los tiros y no se cruza caminando': () => {
    const p = pelea(0), mal: string[] = []; p.q.x = AN * .6; p.q.y = AL / 2 - 20; ve(p.e, T * 2.5, AL / 2); duro(p.e); haz(p, 'pared'); corre(p.e, PARED.aviso + 1, () => ve(p.e, T * 2.5, AL / 2)); const l = cosasDe(p.c, 'maleta'); if (l.length !== 9 - PARED.hueco[0]) mal.push(`${l.length} maletas`);
    const g = l.sort((a, b) => Math.abs(centro(a).y - AL / 2) - Math.abs(centro(b).y - AL / 2))[0], y = centro(g).y, x = centro(g).x; ve(p.e, x - 60, y); p.e.projectiles = []; const v = p.q.hp; apunta(p.e, x, y); corre(p.e, 20, () => { p.e.player.vy = 0; }); apunta(p.e, x, y, false); if (p.q.hp !== v) mal.push('el tiro pasó'); if (g.hp >= g.maxHp) mal.push('la maleta ni se enteró');
    ve(p.e, x - 40, y); p.e.keys[p.e.bindings.moveRight] = true; corre(p.e, 30); quieta(p.e); if (p.e.player.x + 7 > x) mal.push('la cruzó caminando'); return mal;
  },
  'la pared vuela: te da si estás enfrente y pasa si estás en el hueco': () => [0, 1].flatMap(hueco => {
    const p = pelea(0); p.q.x = AN - T * 4; p.q.y = AL / 2 - 20; duro(p.e); haz(p, 'pared'); corre(p.e, PARED.aviso + 1, () => ve(p.e, T * 3, AL / 2)); const filas = cosasDe(p.c, 'maleta').map(g => centro(g).y), libre = [...Array(8).keys()].map(i => T + T + i * T).find(y => filas.every(f => Math.abs(f - y) > T)), y = hueco ? libre : filas[0]; if (y === undefined) return ['no hay hueco'];
    p.q.stunned = 9e9; blando(p.e); for (const g of cosasDe(p.c, 'maleta')) { g.cosa!.hace = 'vuela'; g.vx = Math.sign(g.vx) * 3; } const d = aguanta(p, 200, T * 3, y); return hueco ? d ? [`en el hueco perdió ${d}`] : [] : d ? [] : ['enfrente no le dio']; }),
  'si rompes la tuya, pasas': () => { const p = pelea(0); p.q.x = AN - T * 4; duro(p.e); haz(p, 'pared'); corre(p.e, PARED.aviso + 1, () => ve(p.e, T * 3, AL / 2)); const l = cosasDe(p.c, 'maleta').sort((a, b) => a.y - b.y), i = l.findIndex((_, n) => n && centro(l[n]).y - centro(l[n - 1]).y < T + 1), y = (centro(l[i]).y + centro(l[i - 1]).y) / 2; rompe(p, l[i]); rompe(p, l[i - 1]); p.q.stunned = 9e9; for (const g of cosasDe(p.c, 'maleta')) { g.cosa!.hace = 'vuela'; g.vx = Math.sign(g.vx) * 3; } blando(p.e); const d = aguanta(p, 200, T * 3, y); return d ? `perdió ${d}` : false; },
  'una de cada pared trae premio, y las demás no': () => {
    const mal: string[] = []; for (let s = 0; s < 6; s++) { const p = pelea(0, 0, `MALETA${s}`); duro(p.e); haz(p, 'pared'); corre(p.e, PARED.aviso + 1); const l = cosasDe(p.c, 'maleta'), con = l.filter(g => g.cosa!.premio); if (con.length !== 1) { mal.push(`${con.length} con premio`); continue; } p.c.pickups.length = 0; rompe(p, l.find(g => !g.cosa!.premio)!); if (p.c.pickups.length) mal.push('una cualquiera dio algo'); rompe(p, con[0]); if (!p.c.pickups.length) mal.push('la del premio no dio nada'); } return mal;
  },
  'los corazones solo si te falta vida, y dos por pelea': () => { const mal: string[] = []; for (const herido of [false, true]) { const p = pelea(0, 0, 'HERIDA'); let n = 0; for (let i = 0; i < 24; i++) { duro(p.e); p.e.player.hp = herido ? 20 : p.e.player.maxHp; for (const g of cosasDe(p.c)) p.c.enemies.splice(p.c.enemies.indexOf(g), 1); haz(p, 'pared'); corre(p.e, PARED.aviso + 1); n += cosasDe(p.c, 'maleta').filter(g => g.cosa!.premio === 'corazon').length; } if (herido ? n < 1 || n > 2 : n) mal.push(`${herido ? 'herido' : 'sano'}: ${n}`); } return mal; },
  'en la fase tres vienen de los dos lados': () => { const p = pelea(0, 2); duro(p.e); p.q.x = AN * .7; haz(p, 'pared'); corre(p.e, PARED.aviso + 1, () => ve(p.e, AN * .4, AL / 2)); const l = cosasDe(p.c, 'maleta'); return !(l.some(g => g.vx > 0) && l.some(g => g.vx < 0)) && 'todas van para el mismo lado'; },
  'embiste, topa y se cansa': () => { const p = pelea(0); duro(p.e); p.q.x = AN / 2; p.q.y = AL / 2 - 20; haz(p, 'embiste'); const x = p.q.x; let lejos = 0, cansa = 0; corre(p.e, 320, () => { ve(p.e, T * 2, AL / 2); lejos = Math.max(lejos, x - p.q.x); if (p.q.recover > 0 && p.q.hace === 'embiste') cansa++; return p.q.hace !== 'embiste'; }); return lejos < 100 || cansa < 30 ? `corrió ${lejos | 0} y descansó ${cansa}` : false; },
};

// ---- La Inspectora
const alto = (i: number) => T + (i + .5) * altoFila();
const INSPECTORA: Record<string, () => Dice> = {
  'en tu fila no te pasa nada; en las otras sí': () => [0, 1, 2].flatMap(i => {
    const p = pelea(1); ve(p.e, T * 3, AL / 2); haz(p, 'boleto'); corre(p.e, 2); const b = p.c.acto?.boleto; if (!b) return ['no dio boleto']; b.fila = 1; p.q.x = AN - T * 4; p.q.y = T * 2; p.q.stunned = 9e9; blando(p.e); const d = aguanta(p, b.falta + 5, T * 3, alto(i)); return (d > 0) === (i !== 1) ? [] : [`fila ${i + 1}: perdió ${d}`]; }),
  'caminando siempre se llega': () => [0, 1, 2].flatMap(f => {
    const p = pelea(1, f, `FILA${f}`), mal: string[] = []; let golpes = 0; p.q.speed = 0; for (let n = 0; n < 14; n++) { quieta(p.e); blando(p.e); p.e.projectiles = []; p.q.x = AN - T * 4; ve(p.e, T * 3, alto(n % 3)); haz(p, 'boleto'); const v = p.e.player.hp; corre(p.e, 420, i => { p.e.projectiles = []; p.q.x = AN - T * 4; const b = p.c.acto?.boleto; if (b && i > 18) camina(p.e, alto(b.fila)); return i > 4 && p.q.hace !== 'boleto'; }); if (p.e.player.hp < v) golpes++; } quieta(p.e); if (golpes) mal.push(`fase ${f + 1}: ${golpes} de 14`); return mal; }),
  'en la fase tres el boleto cambia una vez, a la fila de junto': () => { const mal: string[] = []; for (let n = 0; n < 8; n++) { const p = pelea(1, 2, `CAMBIA${n}`); duro(p.e); haz(p, 'boleto'); const vistas: number[] = []; let quedan = 0; corre(p.e, 300, () => { const b = p.c.acto?.boleto; if (!b) return false; if (vistas[vistas.length - 1] !== b.fila) { vistas.push(b.fila); quedan = b.falta; } return b.pega > 0; }); if (vistas.length !== 2 || Math.abs(vistas[0] - vistas[1]) !== 1 || quedan < 55) mal.push(`${vistas} con ${quedan} cuadros`); } return mal; },
  'en las otras dos fases no cambia': () => [0, 1].flatMap(f => { const p = pelea(1, f); duro(p.e); haz(p, 'boleto'); corre(p.e, 2); const a = p.c.acto?.boleto?.fila; let mal = false; corre(p.e, 300, () => { const b = p.c.acto?.boleto; if (b && b.fila !== a) mal = true; return !b || b.pega > 0; }); return mal ? [`fase ${f + 1}`] : []; }),
  'casi siempre te toca moverte': () => { let n = 0; const p = pelea(1); duro(p.e); for (let i = 0; i < 40; i++) { ve(p.e, T * 3, alto(i % 3)); haz(p, 'boleto'); corre(p.e, 1); if (p.c.acto!.boleto!.fila !== i % 3) n++; p.c.acto!.boleto = undefined; } return n < 24 || n === 40 ? `${n} de 40` : false; },
  'te corretea con la perforadora': () => { const p = pelea(1); duro(p.e); p.q.x = AN * .6; p.q.y = AL / 2 - 20; const x = p.q.x; haz(p, 'perfora'); corre(p.e, 60, () => ve(p.e, T * 2.5, AL / 2)); return x - p.q.x < 60 ? `solo avanzó ${x - p.q.x | 0}` : false; },
};

// ---- Chef Campana
const CHEF: Record<string, () => Dice> = {
  'una humea, se tapan y se revuelven': () => [0, 1, 2].flatMap(f => {
    const p = pelea(2, f), mal: string[] = []; duro(p.e); haz(p, 'campanas'); corre(p.e, 4); const l = cosasDe(p.c, 'campana'), buena = l.filter(g => g.cosa!.buena); if (l.length !== 3 || buena.length !== 1) return [`fase ${f + 1}: ${l.length} campanas, ${buena.length} buenas`];
    if (!l.every(intocable)) mal.push('se podían romper antes de tiempo'); let cambios = 0, antes = l.map(g => g.x).join(); const fin = CAMPANAS.sirve + CAMPANAS.tapa + CAMPANAS.vueltas[f] * CAMPANAS.tarda[f] + 4; let quietas = true; corre(p.e, fin, () => { const ya = l.every(g => g.cosa!.hace !== 'mueve'); if (ya && !quietas) { const x = l.map(g => Math.round(g.x)).join(); if (x !== antes) cambios++; antes = x; } if (!l.some(g => g.cosa!.hace === 'mueve') !== quietas) quietas = ya; });
    const xs = l.map(g => g.x).sort((a, b) => a - b); if (xs[1] - xs[0] < 80 || xs[2] - xs[1] < 80 || new Set(l.map(g => Math.round(g.y))).size !== 1) mal.push(`quedaron en ${xs.map(Math.round)}`); if (!l.every(g => g.cosa!.hace === 'lista') || l.some(intocable)) mal.push('no quedaron listas'); return mal.map(m => `fase ${f + 1}: ${m}`); }),
  'la buena le quita vida y lo deja abierto': () => { const p = pelea(2); duro(p.e); haz(p, 'campanas'); corre(p.e, 260, () => cosasDe(p.c, 'campana').every(g => g.cosa!.hace === 'lista') && cosasDe(p.c).length > 0); const v = p.q.hp; rompe(p, cosasDe(p.c, 'campana').find(g => g.cosa!.buena)!); const quito = (v - p.q.hp) / p.q.maxHp; const ab = abierto(p.q); corre(p.e, 2); return Math.abs(quito - CAMPANAS.quita) > .005 || !ab || cosasDe(p.c).length || p.c.acto?.truenos ? `quitó ${quito.toFixed(2)}, abierto ${ab}, quedan ${cosasDe(p.c).length}` : false; },
  'una mala truena: cerca duele, lejos no': () => [40, 110].flatMap(d => { const p = pelea(2); duro(p.e); haz(p, 'campanas'); corre(p.e, 260, () => cosasDe(p.c, 'campana').every(g => g.cosa!.hace === 'lista') && cosasDe(p.c).length > 0); p.q.stunned = 9e9; p.e.projectiles = []; const g = cosasDe(p.c, 'campana').find(x => !x.cosa!.buena)!, m = centro(g), v = p.q.hp; p.q.x = T * 2; p.q.y = T * 1.5; rompe(p, g); if (p.q.hp !== v) return ['le quitó vida al chef']; blando(p.e); const h = aguanta(p, 50, m.x, m.y + d); return (h > 0) === (d < 60) ? [] : [`a ${d}: perdió ${h}`]; }),
  'si se acaba el tiempo, truenan las malas y el chef queda igual': () => { const p = pelea(2); duro(p.e); haz(p, 'campanas'); const v = p.q.hp; let truenos = 0; corre(p.e, 700, () => { truenos = Math.max(truenos, p.c.acto?.truenos?.length ?? 0); return p.q.hace !== 'campanas'; }); corre(p.e, 2); return truenos !== 2 || p.q.hp !== v || cosasDe(p.c).length ? `${truenos} truenos, vida ${p.q.hp}/${v}` : false; },
  'revolviéndose, los tiros las cruzan': () => { const p = pelea(2); duro(p.e); haz(p, 'campanas'); corre(p.e, CAMPANAS.sirve + CAMPANAS.tapa + 10); p.q.stunned = 9e9; const g = cosasDe(p.c, 'campana')[1], v = g.hp; damageEnemy(p.e, g, 50, false, p.c); return g.hp !== v && 'se rompió'; },
};

// ---- El Maquinista
const linea = (i: number) => T + (i + .5) * altoLinea();
const MAQUINISTA: Record<string, () => Dice> = {
  'hay tres palancas y se les puede tirar': () => { const p = pelea(3), mal: string[] = []; p.q.x = T * 2; p.q.y = AL - T * 4; p.q.stunned = 9e9; duro(p.e); const l = cosasDe(p.c, 'palanca'); if (l.map(g => g.cosa!.cual).join() !== 'vapor,freno,silbato') return `${l.map(g => g.cosa!.cual)}`; for (const g of l) { const m = centro(g); ve(p.e, m.x, m.y + 90); p.e.projectiles = []; corre(p.e, 120, () => { ve(p.e, m.x, m.y + 90); apunta(p.e, m.x, m.y); return g.cosa!.t > 0; }); if (!g.cosa!.t) mal.push(`${g.cosa!.cual} no se movió`); } apunta(p.e, 0, 0, false); if (mias(p.e).length > 60) mal.push('balas de más'); return mal; },
  'una palanca jalada descansa y luego sirve otra vez': () => { const p = pelea(3); p.q.stunned = 9e9; duro(p.e); const g = palanca(p.c, 'silbato'); rompe(p, g); if (!intocable(g) || !p.c.enemies.includes(g)) return 'no descansa'; corre(p.e, PALANCA.descansa + 2); return intocable(g) || g.hp !== g.maxHp ? 'no volvió' : false; },
  'tu vapor le pega a él': () => { const p = pelea(3); duro(p.e); p.q.stunned = 9e9; const v = p.q.hp; rompe(p, palanca(p.c, 'vapor')); corre(p.e, VAPOR.avisa + 10); return p.q.hp >= v && 'no le hizo nada'; },
  'su vapor te busca, y siempre hay dónde pararse': () => [0, 1, 2].flatMap(f => {
    const p = pelea(3, f, `VAPOR${f}`), mal: string[] = []; for (let n = 0; n < 5; n++) { const g = palanca(p.c, 'vapor'); g.cosa!.t = 0; for (const o of cosasDe(p.c, 'palanca')) if (o !== g) o.cosa!.t = 999; p.c.acto!.vapor = undefined; p.e.projectiles = []; p.c.lumbre = undefined; p.q.x = AN / 2; p.q.y = AL / 2; duro(p.e); haz(p, 'jala'); const y = linea(n); corre(p.e, 300, () => { ve(p.e, T * 3, y); return !!p.c.acto?.vapor?.length; }); const v = (p.c.acto as Acto).vapor; if (!v?.length) { mal.push('nunca salió'); continue; } if (!enVapor(v[0].lineas, y)) mal.push(`la línea ${n + 1} quedó libre`);
      const libres = [0, 1, 2, 3, 4].filter(i => !v[0].lineas.includes(i)); if (!libres.length) mal.push('todo tapado'); if (Math.min(...libres.map(i => Math.abs(i - n))) * altoLinea() / 2.2 > VAPOR.avisa + 10) mal.push(`el hueco queda a ${Math.min(...libres.map(i => Math.abs(i - n)))} líneas`); } return mal.map(m => `fase ${f + 1}: ${m}`); }),
  'el vapor quema en su línea y no en las demás': () => [0, 1].flatMap(dentro => { const p = pelea(3); p.q.stunned = 9e9; p.q.x = AN / 2; p.c.acto!.vapor = [{ lineas: [2], avisa: 10, total: 10, dura: VAPOR.dura }]; blando(p.e); const d = aguanta(p, 70, T * 3, linea(dentro ? 2 : 3)); return (d > 0) === !!dentro ? [] : [`${dentro ? 'dentro' : 'fuera'}: ${d}`]; }),
  'el freno lo estampa si está frente a la caldera': () => [true, false].flatMap(frente => { const p = pelea(3), k = p.c.acto!.caldera!; duro(p.e); ve(p.e, T * 3, AL - T * 2); p.q.x = k.x - 150; p.q.y = frente ? k.y + k.h / 2 - p.q.size / 2 : T * 1.4; p.q.stunned = 9e9; if (frenteCaldera(p.q, p.c.acto) !== frente) return ['no sabe dónde está']; const v = p.q.hp; rompe(p, palanca(p.c, 'freno')); let ab = 0; corre(p.e, 80, () => { ab = Math.max(ab, p.q.abierto ?? 0); }); return frente ? ab < 230 || p.q.hp >= v ? [`abierto ${ab} cuadros, quitó ${v - p.q.hp}`] : [] : ab ? ['se abrió sin estar enfrente'] : []; }),
  'sigue abierto aunque cambie de fase': () => { const p = pelea(3); duro(p.e); p.q.abierto = 240; p.q.hace = 'abierto'; p.q.hp = p.q.maxHp * .6; corre(p.e, 90); const queda = p.q.abierto ?? 0, fase = p.q.bossPhase, x = p.q.x; if (queda < 90) return `le quedan ${queda} en la fase ${fase + 1}`; corre(p.e, 60); if (Math.abs(p.q.x - x) > 2) return 'se movió'; p.q.stunned = 0; corre(p.e, queda + 120); return fase !== 1 || abierto(p.q) || p.q.hace === 'abierto' ? `fase ${fase + 1}, sigue ${p.q.hace}` : false; },
  'abierto no hace nada y le duele más': () => { const p = pelea(3); duro(p.e); p.q.abierto = 240; p.q.hace = 'abierto'; const v = p.q.hp, x = p.q.x; damageEnemy(p.e, p.q, 100, false, p.c); const d = v - p.q.hp; corre(p.e, 200); return d < 140 || Math.abs(p.q.x - x) > 2 || p.e.projectiles.some(b => !b.friendly) ? `le quitó ${d}, se movió ${p.q.x - x | 0}` : false; },
  'el estampón quita lo suyo, sin contarse doble': () => { const p = pelea(3), k = p.c.acto!.caldera!; duro(p.e); ve(p.e, T * 3, AL - T * 2); p.q.x = k.x - 150; p.q.y = k.y + k.h / 2 - p.q.size / 2; p.q.stunned = 9e9; const v = p.q.hp; rompe(p, palanca(p.c, 'freno')); corre(p.e, 80); const quito = (v - p.q.hp) / p.q.maxHp; return Math.abs(quito - FRENO.quita) > .005 ? `quitó ${quito.toFixed(3)} y no ${FRENO.quita}` : false; },
  'el freno te empuja hacia el frente': () => { const p = pelea(3); p.q.stunned = 9e9; duro(p.e); ve(p.e, T * 3, AL - T * 2); const x = p.e.player.x; rompe(p, palanca(p.c, 'freno')); corre(p.e, 80); return p.e.player.x - x < 40 ? `solo ${p.e.player.x - x | 0}` : false; },
  'su silbato llama gente; el tuyo la marea': () => { const p = pelea(3), mal: string[] = []; duro(p.e); for (const o of cosasDe(p.c, 'palanca')) o.cosa!.t = o.cosa!.cual === 'silbato' ? 0 : 999; haz(p, 'jala'); corre(p.e, 260, () => p.c.enemies.some(q => !q.isBoss && !q.cosa)); const l = p.c.enemies.filter(q => !q.isBoss && !q.cosa); if (!l.length) mal.push('no llegó nadie'); for (const q of l) { q.spawnAnim = 0; q.stunned = 0; } const g = palanca(p.c, 'silbato'); g.cosa!.t = 0; rompe(p, g); if (!l.every(q => (q.stunned ?? 0) >= SILBATO.aturde - 1)) mal.push('no los mareó'); return mal; },
  'si le ganas la palanca, se queda con las ganas': () => { const p = pelea(3); duro(p.e); for (const o of cosasDe(p.c, 'palanca')) o.cosa!.t = o.cosa!.cual === 'silbato' ? 0 : 999; p.q.x = AN / 2; p.q.y = AL - T * 4; haz(p, 'jala'); corre(p.e, 8); rompe(p, palanca(p.c, 'silbato')); const n = p.c.enemies.length; corre(p.e, 60); return p.c.enemies.length > n ? 'silbó de todos modos' : p.q.hace === 'jala' ? 'sigue jalando' : false; },
  'en la fase tres arranca el freno': () => { const p = pelea(3, 2); return palanca(p.c, 'freno') || !p.c.acto?.sinFreno || cosasDe(p.c, 'palanca').length !== 2 ? `quedan ${cosasDe(p.c, 'palanca').map(g => g.cosa!.cual)}` : false; },
  'la caldera no se atraviesa': () => { const p = pelea(3), k = p.c.acto!.caldera!; duro(p.e); p.q.stunned = 9e9; ve(p.e, k.x - 40, k.y + k.h / 2); p.e.keys[p.e.bindings.moveRight] = true; corre(p.e, 60); quieta(p.e); return p.e.player.x + 14 > k.x + 2 && `llegó a ${p.e.player.x | 0}`; },
};

/** Pelea contra el jefe con la pistola del principio, dándole la vuelta. Dice cuántos segundos tarda y cuánta vida le quitó. */
function cuanto(e: GameEngine, tope = 170) {
  const c = getContentOf(e), q = c.enemies.find(x => x.isBoss)!, K = e.bindings, p = e.player; q.spawnAnim = 0; c.seDanCuenta = 0; p.weapons = [{ ...WEAPONS.quack_blaster }, null]; p.activeWeapon = 0; p.items = []; p.maxHp = p.hp = 60; let perdio = 0;
  const n = corre(e, tope * 60, f => { if (!c.enemies.includes(q)) return true; perdio += Math.max(0, 60 - p.hp); p.hp = 60; const m = centro(q), dx = m.x - p.x - 7, dy = m.y - p.y - 8, d = Math.hypot(dx, dy) || 1, s = f % 500 < 250 ? 1 : -1, r = (d - 110) / 60, mx = dx / d * r - dy / d * s, my = dy / d * r + dx / d * s; apunta(e, m.x, m.y); const b = c.acto?.boleto; e.keys[K.moveLeft] = mx < -.35; e.keys[K.moveRight] = mx > .35; e.keys[K.moveUp] = my < -.35; e.keys[K.moveDown] = my > .35; if (b && b.falta < 110) camina(e, alto(b.fila)); });
  quieta(e); apunta(e, 0, 0, false); return { s: Math.round(n / 60), perdio };
}
const enElBanco = (piso: number, semilla: string) => { const e = motorDe(undefined, undefined, semilla); e.map = generateMap(piso, semilla); e.contents = new Map(); enterRoom(e, e.map.bossKey, null); juega(e); return e; };

export function revisaJefes(prueba: Prueba) {
  // Aguantan menos que los del banco: al tren se llega con casi la mitad de objetos. Nunca más, ni tan poco que se sientan de trámite.
  IDS.forEach((id, t) => prueba(`jefes, se le gana con la Pistola Cuac sin tardar más que con uno del banco: ${id}`, () => {
    const prom = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, tren = ['DURA1', 'DURA2'].map(s => { const e = alTramo(enTren(s), TREN + t); enterRoom(e, e.map.bossKey, null); juega(e); return cuanto(e); }), banco = ['DURA1', 'DURA2', 'DURA3'].map(s => cuanto(enElBanco(equivale(TREN + t), s)));
    const a = prom(tren.map(x => x.s)), b = prom(banco.map(x => x.s)), pa = prom(tren.map(x => x.perdio)), pb = prom(banco.map(x => x.perdio)); if ((window as unknown as { cuenta?: string[] }).cuenta) (window as unknown as { cuenta: string[] }).cuenta.push(`${id}: ${a} s y ${pa} de vida; banco ${b} s y ${pb}`);
    return a > b * 1.6 || a < Math.max(25, b * .35) ? `tarda ${a} s y el del banco ${b}; le quita ${pa} y el del banco ${pb}` : false;
  }));
  // Solo, el jefe te persigue a ti; entre varios se reparte y a cada quien le toca menos. Por eso aguanta más que uno del banco.
  prueba('jefes, entre varios aguantan más que uno del banco', () => {
    const vida = (e: GameEngine) => getContentOf(e).enemies.find(q => q.isBoss)!.maxHp, con = (n: number, piso: number) => { ponEquipo(n); try { return vida(esTren(piso) ? (() => { const e = alTramo(enTren('VARIOS'), piso); enterRoom(e, e.map.bossKey, null); return e; })() : enElBanco(piso, 'VARIOS')); } finally { ponEquipo(1); } };
    const pide = (n: number, k: number) => 1 + (n - 1) * k; return [2, 3, 4].flatMap(n => [[TREN, 1.65], [TREN + 3, 1.65], [1, 1.4], [5, 1.4]].flatMap(([piso, k]) => { const r = con(n, piso) / con(1, piso); return Math.abs(r - pide(n, k)) < .01 ? [] : [`entre ${n}, piso ${piso}: ${r.toFixed(2)} veces y debe ser ${pide(n, k).toFixed(2)}`]; }));
  });
  for (const [grupo, l] of [['', LISTAS], ['', JUEGO], ['el Maletero: ', MALETERO], ['la Inspectora: ', INSPECTORA], ['el Chef: ', CHEF], ['el Maquinista: ', MAQUINISTA]] as const) for (const [n, f] of Object.entries(l)) prueba(`jefes, ${grupo}${n}`, () => { try { return f(); } finally { touchState.fire.down = false; } });
}
