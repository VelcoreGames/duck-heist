// Revisión de las salas: que los guardias rodeen los muebles, y que las distribuciones de cada piso se puedan jugar y no se repitan.
import { CANVAS_WIDTH, DIR_VECTORS, GameState, OBSTACLE_BASE, OBSTACLES_PER_FLOOR, ROOM_WIDTH, RoomType, TILE_SIZE } from '../game/constants';
import { ENEMIES } from '../game/data';
import { currentRoomOf, updateEngine, type GameEngine } from '../game/engine';
import { generateMap, generateRoomLayout, key, type MapRoom } from '../game/mapgen';
import { variantes } from '../game/sala/muebles';
import { TouchInput, touchState } from '../game/touchInput';
import type { Enemy } from '../game/types';
import { apunta, motorDe, type Prueba } from '../atraco/pruebas';
import { pon } from '../atraco/revisaGuardias';
import { DESPEJADOS } from '../tren/planos';
import { esTren, nivelMuebles, tramo, TREN } from '../tren/tren';
import { acomoda, planosDe, VOLTEOS } from './planos';

const CX = Math.floor(ROOM_WIDTH / 2), T = TILE_SIZE;
/** Pone el cajero del piso 1 en cada casilla de la lista. */
const muebles = (e: GameEngine, l: [number, number][]) => { const s = currentRoomOf(e); for (const [x, y] of l) s.layout[y][x] = OBSTACLE_BASE; };
/** Los que caminan hacia el pollito. Los que se quedan lejos o vuelan no cuentan. */
const CAMINAN = ['policia_pato', 'policia_rapido', 'policia_porra', 'guard_goose', 'policia_antidisturbios', 'evil_croissant', 'guardia_real', 'ganso_k9'];
/** Una U abierta hacia la izquierda, con el guardia adentro y el pollito del otro lado, a la derecha. */
const U: [number, number][] = [[CX - 1, 3], [CX, 3], [CX + 1, 3], [CX + 2, 3], [CX + 2, 4], [CX + 2, 5], [CX + 2, 6], [CX + 2, 7], [CX + 1, 7], [CX, 7], [CX - 1, 7]];
/** Un mostrador largo a media sala: el guardia arriba y el pollito abajo, uno frente al otro. */
const MOSTRADOR: [number, number][] = [-3, -2, -1, 0, 1, 2, 3].map(d => [CX + d, 5]);
function llega(id: string, cerca: number, segundos: number, l = U) {
  const e = motorDe(), p = e.player, larga = l === MOSTRADOR, q = pon(e, id, (CX + .5) * T, (larga ? 3 : 5.5) * T, { fireRate: 9e9, fireCooldown: 9e9 }) as Enemy; let mejor = Infinity;
  for (let i = 0; i < segundos * 60; i++) {
    muebles(e, l); p.x = larga ? (CX + .5) * T - 7 : (CX + 5) * T; p.y = larga ? 8 * T : 5 * T + 8; p.vx = p.vy = 0; p.hp = p.maxHp; p.iFrames = 99; q.fireCooldown = 9e9; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING;
    mejor = Math.min(mejor, Math.hypot(q.x + q.size / 2 - p.x - 7, q.y + q.size / 2 - p.y - 8)); if (mejor <= cerca) return { mejor, s: i / 60 };
  }
  return { mejor, s: Infinity };
}

const BANCO = [0, 1, 2, 3, 4, 5], VAGONES = [TREN, TREN + 1, TREN + 2, TREN + 3], ANCHOS = [15, 17, 19, 21, 23, 25, 29, 33, 41];
/** Las casillas libres a las que no se llega desde el centro. */
function encerradas(m: Set<string>, ancho: number) {
  const visto = new Set([`${Math.floor(ancho / 2)},5`]), cola = [[Math.floor(ancho / 2), 5]]; let faltan = 0;
  while (cola.length) { const [x, y] = cola.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = `${a},${b}`; if (a < 1 || b < 1 || a > ancho - 2 || b > 9 || m.has(k) || visto.has(k)) continue; visto.add(k); cola.push([a, b]); } }
  for (let y = 1; y <= 9; y++) for (let x = 1; x <= ancho - 2; x++) if (!m.has(`${x},${y}`) && !visto.has(`${x},${y}`)) faltan++;
  return faltan;
}
/** Camina derecho desde (x, y), de centro a centro, hasta 6 s. Devuelve dónde quedó. */
const camina = (e: ReturnType<typeof motorDe>, x: number, y: number, dx: number, dy: number, llega: () => boolean) => {
  const p = e.player, k = e.bindings; p.x = x - 7; p.y = y - 8; p.vx = p.vy = 0; e.keys = {}; e.keys[k.moveRight] = dx > 0; e.keys[k.moveLeft] = dx < 0; e.keys[k.moveDown] = dy > 0; e.keys[k.moveUp] = dy < 0;
  for (let i = 0; i < 360 && !llega(); i++) { p.iFrames = 99; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING; } e.keys = {};
};
const PELEA = (r: MapRoom) => r.type === RoomType.COMBAT || r.type === RoomType.CHALLENGE;

export function revisaSalas(prueba: Prueba) {
  prueba('salas, un guardia rodea los muebles para llegar hasta ti', () => CAMINAN.filter(id => ENEMIES[id]).flatMap(id => [U, MOSTRADOR].map(l => { const r = llega(id, 90, 20, l); return r.s === Infinity ? `${id} se queda a ${Math.round(r.mejor)} ${l === U ? 'en la U' : 'tras el mostrador'}` : ''; })).filter(Boolean));
  prueba('salas, sin nada en medio camina derecho', () => {
    const e = motorDe(), p = e.player, q = pon(e, 'policia_pato', (CX - 4) * T, 5.5 * T, { fireRate: 9e9, fireCooldown: 9e9 }), y0 = q.y;
    for (let i = 0; i < 90; i++) { p.x = (CX + 5) * T; p.y = q.y + q.size / 2 - 8; p.iFrames = 99; updateEngine(e); }
    return Math.abs(q.y - y0) > 6 && `se desvió ${(q.y - y0).toFixed(1)}`;
  });
  prueba('salas, en celular apunta a quien no tiene un mueble en medio', () => {
    const e = motorDe(), p = e.player; p.x = CX * T; p.y = 5 * T + 8; muebles(e, [[CX + 2, 5]]);
    const tapado = pon(e, 'policia_pato', (CX + 3.5) * T, 5.5 * T), libre = pon(e, 'policia_pato', (CX - 4) * T, 5.5 * T); void tapado;
    const toca = new TouchInput(); touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; e.state = GameState.PLAYING; toca.poll(e, () => {}, () => true); touchState.fire.down = false; const a = e.touchAim; toca.reset(e);
    return !a?.locked ? 'no apuntó' : Math.abs(a.x - libre.x - libre.size / 2) > 4 && `apuntó a ${Math.round(a.x)} de ${CANVAS_WIDTH}, al que está detrás del mueble`;
  });
  reglasDeSalas(prueba, 'salas', BANCO);
  prueba('salas, una guardada con la distribución vieja se vuelve a armar igual', () => { const r: MapRoom = { gx: 1, gy: 0, type: RoomType.COMBAT, doors: ['E', 'W'], visited: false, cleared: false, generated: false, layout: [], distance: 1, floorIndex: 0 }, n = generateRoomLayout(r, () => .4, 'bankLobby').flat().filter(t => t >= OBSTACLE_BASE).length; return (r.template !== 'bankLobby' || n < 8) && `${r.template} con ${n} muebles`; });
  prueba('escudos, de frente aguantan un rato, ceden y vuelven a subir', () => {
    const mal: string[] = [];
    for (const arma of ['quack_blaster', 'quack_laser', 'breadcrumb_shotgun']) {
      const e = motorDe(arma), q = pon(e, 'policia_antidisturbios', 300, 176, { speed: 0, hp: 9000, maxHp: 100 }); let bloqueos = 0, cede = 0, sube = 0, letreros = 0;
      for (let i = 0; i < 60 * 14; i++) {
        q.x = 300 - q.size / 2; q.y = 176 - q.size / 2; q.shieldAngle = Math.PI; q.moveTimer = 99; q.windup = q.chargeTimer = 0; e.player.iFrames = 99; e.player.x = 236; e.player.y = 168; apunta(e, 300, 176); const v = q.hp, r = q.recover; updateEngine(e);
        letreros = Math.max(letreros, e.damageNumbers.filter(d => d.value === 0).length); if (e.damageNumbers.some(d => d.value === 0 && d.life > .95)) bloqueos++;
        if (!cede && q.hp < v) { cede = i; if (r <= 0 && q.recover <= 0) mal.push(`${arma}: le pega sin bajar el escudo`); } if (cede && !sube && r > 0 && q.recover <= 0) sube = i;
      }
      if (bloqueos < 3) mal.push(`${arma}: ${bloqueos} bloqueos`); if (!cede) mal.push(`${arma}: nunca cede`); else if (cede < 20 || cede > 60 * 7) mal.push(`${arma}: cede a los ${(cede / 60).toFixed(1)} s`);
      if (cede && !sube) mal.push(`${arma}: ya no sube`); if (letreros > 1) mal.push(`${arma}: ${letreros} letreros de Bloqueo encimados`);
    }
    return mal;
  });
  prueba('escudos, por la espalda siguen sin defenderse', () => { const e = motorDe(), q = pon(e, 'policia_antidisturbios', 300, 176, { speed: 0, hp: 9000, maxHp: 100, shieldAngle: 0, moveTimer: 9e9 }); for (let i = 0; i < 40; i++) { q.shieldAngle = 0; apunta(e, 300, 176); e.player.iFrames = 99; updateEngine(e); } return q.hp >= 9000 && 'no le pega'; });
  prueba('consejos, el de cambiar de arma sale dos veces por atraco y nunca con pelea', () => {
    const mal: string[] = [];
    for (const [como, hay] of [['en calma', 0], ['con guardias', 1], ['con un jefe', 2]] as const) {
      const e = motorDe(); e.tutorialRun = true; e.tutorial = { started: true, map: true, mapShown: true, wheel: false, dash: true }; e.player.weapons[1] = { ...e.player.weapons[0]! }; let veces = 0, antes = false;
      if (hay) pon(e, 'policia_pato', 60, 60, { speed: 0, hp: 1e9, maxHp: 1e9, isBoss: hay === 2, fireRate: 9e9, fireCooldown: 9e9 });
      for (let i = 0; i < 60 * 100; i++) { e.player.iFrames = 99; updateEngine(e); const ya = e.tutorialHint?.kind === 'wheel'; if (ya && !antes) veces++; antes = ya; }
      if (veces !== (hay ? 0 : 2)) mal.push(`${como}: ${veces} veces`);
    }
    return mal;
  });
  prueba('salas, de frente un mueble sí lo detiene', () => {
    const mal: string[] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = motorDe(), s = currentRoomOf(e), pl = e.player, mx = CX, my = 5; for (let i = -1; i <= 1; i++) s.layout[my + (dx ? i : 0)][mx + (dy ? i : 0)] = OBSTACLE_BASE; camina(e, (mx + .5 - dx * 2) * T, (my + .75 - dy * 2) * T, dx, dy, () => false); const f = dx ? (pl.x + 7 - (mx + .5) * T) * dx : (pl.y + 8 - (my + .8) * T) * dy; if (f > 0) mal.push(`lo atraviesa hacia ${dx},${dy}`); }
    return mal;
  });
}

/** Las mismas reglas para los treinta y dos vagones del tren. */
export const revisaVagones = (prueba: Prueba) => reglasDeSalas(prueba, 'vagones', VAGONES);

function reglasDeSalas(prueba: Prueba, que: string, PISOS: number[]) {
  /** `despejados`: también los del subjefe y el minijefe del tren. */
  const deTodas = (f: (piso: number, id: string) => string | false, despejados = false) => PISOS.flatMap(p => [...Object.keys(planosDe(p)), ...(despejados && esTren(p) ? Object.keys(DESPEJADOS[tramo(p)]) : [])].map(id => f(p, id)).filter((x): x is string => !!x));
  prueba(`${que}, ocho distribuciones por piso con muebles que ya tienen dibujo`, () => PISOS.flatMap(p => { const n = Object.keys(planosDe(p)).length, mal = new Set(Object.values(planosDe(p)).flatMap(d => [...d.join('')]).filter(c => c !== '.' && variantes(nivelMuebles(p), parseInt(c, 20)) < 2)); return [n < 8 && `piso ${p + 1}: ${n}`, mal.size > 0 && `piso ${p + 1}: ${[...mal]} sin dibujo`].filter((x): x is string => !!x); }));
  prueba(`${que}, los dibujos miden 17 por 9 y dejan libres el pasillo, el centro y las puertas`, () => deTodas((p, id) => {
    const d = planosDe(p)[id]; if (d.length !== 9 || d.some(f => f.length !== 17)) return `${id} mide ${d.length} por ${d.map(f => f.length)}`;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 17; x++) if (d[y][x] !== '.' && (x === 8 || y === 4 || Math.abs(x - 8) < 2 && Math.abs(y - 4) < 2 || Math.abs(x - 8) < 2 && y % 8 === 0 || x % 16 === 0 && Math.abs(y - 4) < 2)) return `${id} estorba en ${x},${y}`;
    return false;
  }));
  prueba(`${que}, entre 10 y 34 muebles y al menos cuatro para cubrirse`, () => deTodas((_, id) => { const l = acomoda(id, 19), lejos = l.filter(q => q.x > 3 && q.x < 15 && q.y > 2 && q.y < 8).length; return (l.length < 10 || l.length > 34 || lejos < 4) && `${id}: ${l.length}, ${lejos} lejos de la pared`; }));
  prueba(`${que}, nada queda encerrado en ningún ancho ni volteada`, () => deTodas((_, id) => { for (const a of ANCHOS) for (const v of VOLTEOS) { const n = encerradas(new Set(acomoda(id + v, a).map(q => `${q.x},${q.y}`)), a); if (n) return `${id}${v} a ${a}: ${n}`; } return false; }, true));
  prueba(`${que}, en otros anchos conservan casi todos sus muebles`, () => deTodas((_, id) => { const n = acomoda(id, 19).length; for (const a of ANCHOS) { const m = acomoda(id, a).length; if (m > n || m < n * (a < 17 ? .7 : .85)) return `${id} a ${a}: ${m} de ${n}`; } return false; }));
  prueba(`${que}, no hay dos iguales dentro de un piso`, () => PISOS.flatMap(p => { const v = new Map<string, string>(), mal: string[] = []; for (const id of Object.keys(planosDe(p))) { const k = VOLTEOS.map(t => acomoda(id + t, 19).map(q => `${q.x},${q.y}`).sort().join(' ')).sort()[0]; if (v.has(k)) mal.push(`${id} es ${v.get(k)}`); v.set(k, id); } return mal; }));
  prueba(`${que}, un piso no repite hasta que salieron todas y dos vecinas nunca son iguales`, () => {
    const mal: string[] = [];
    for (const p of PISOS) for (let n = 0; n < 40; n++) {
      const m = generateMap(p, 'SALA' + n), l = [...m.rooms.values()].filter(PELEA), de = (r: MapRoom) => (r.template ?? '').split('/')[0], cuenta = new Map<string, number>(); for (const r of l) { if (!planosDe(p)[de(r)]) { mal.push(`piso ${p + 1}: salió ${r.template}`); continue; } cuenta.set(de(r), (cuenta.get(de(r)) ?? 0) + 1); }
      const v = [...cuenta.values()]; if (v.length < Math.min(8, l.length) || Math.max(...v) - Math.min(...v) > 1) mal.push(`piso ${p + 1} SALA${n}: ${l.length} salas, ${v.length} distintas, hasta ${Math.max(...v)} veces`);
      for (const r of l) for (const d of [DIR_VECTORS.E, DIR_VECTORS.S]) { const o = m.rooms.get(key(r.gx + d.x, r.gy + d.y)); if (o && PELEA(o) && de(o) === de(r)) mal.push(`piso ${p + 1} SALA${n}: ${de(r)} junto a sí misma`); }
    }
    return mal;
  });
  prueba(`${que}, la misma semilla da el mismo piso`, () => PISOS.filter(p => JSON.stringify([...generateMap(p, 'IGUAL').rooms.values()].map(r => [r.template, r.layout])) !== JSON.stringify([...generateMap(p, 'IGUAL').rooms.values()].map(r => [r.template, r.layout]))).map(p => `piso ${p + 1}`));
  prueba(`${que}, cada mueble es del piso y el centro de los jefes chicos sigue despejado`, () => {
    const mal: string[] = [];
    for (const p of PISOS) for (const r of generateMap(p, 'JEFES').rooms.values()) {
      for (const f of r.layout) for (const t of f) if (t >= OBSTACLE_BASE && Math.floor((t - OBSTACLE_BASE) / OBSTACLES_PER_FLOOR) !== nivelMuebles(p)) mal.push(`piso ${p + 1}: mueble de otro piso en ${r.type}`);
      if (r.type === RoomType.MINIBOSS || r.type === RoomType.SUBBOSS) for (let y = 4; y < 7; y++) for (let x = CX - 3; x <= CX + 3; x++) if (r.layout[y][x] >= OBSTACLE_BASE) mal.push(`piso ${p + 1}: ${r.type} con mueble en el centro`);
    }
    return mal;
  });
  prueba(`${que}, desde cualquier esquina un guardia grande llega hasta ti`, () => {
    const mal: string[] = [];
    for (const p of PISOS) for (const id of Object.keys(planosDe(p))) {
      const e = motorDe(), s = currentRoomOf(e), pl = e.player; for (const q of acomoda(id, ROOM_WIDTH)) s.layout[q.y][q.x] = OBSTACLE_BASE + nivelMuebles(p) * OBSTACLES_PER_FLOOR + q.f; const plano = s.layout.map(f => [...f]);
      const l = [[1, 1], [ROOM_WIDTH - 2, 1], [1, 9], [ROOM_WIDTH - 2, 9]].map(([x, y]) => { for (let r = 0; r < 4; r++) for (const [a, b] of [[x, y], [x + (x < CX ? r : -r), y], [x, y + (y < 5 ? r : -r)]]) if (s.layout[b][a] < OBSTACLE_BASE) return [a, b]; return [CX, y]; }).map(([x, y]) => pon(e, 'guard_goose', (x + .5) * T, (y + .5) * T, { size: 26, speed: 2.4, fireRate: 9e9, fireCooldown: 9e9 }));
      const falta = new Set(l); for (let i = 0; i < 600 && falta.size; i++) { s.layout.forEach((f, y) => plano[y].forEach((t, x) => { f[x] = t; })); pl.x = (CX + .5) * T - 7; pl.y = 5.5 * T - 8; pl.vx = pl.vy = 0; pl.hp = pl.maxHp; pl.iFrames = 99; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING; for (const q of falta) if (Math.hypot(q.x + q.size / 2 - pl.x - 7, q.y + q.size / 2 - pl.y - 8) < 60) { falta.delete(q); q.hp = 0; } }
      if (falta.size) mal.push(`${id}: ${[...falta].map(q => `${Math.round(q.x / T)},${Math.round(q.y / T)}`).join(' ')}`);
    }
    return mal;
  });
  prueba(`${que}, por la orilla del pasillo el pollito no se atora en las esquinas`, () => deTodas((p, id) => {
    const e = motorDe(), s = currentRoomOf(e), pl = e.player, mal: string[] = []; for (const q of acomoda(id, ROOM_WIDTH)) s.layout[q.y][q.x] = OBSTACLE_BASE + nivelMuebles(p) * OBSTACLES_PER_FLOOR + q.f;
    for (const y of [5.03, 5.12, 5.9, 5.98]) for (const d of [1, -1]) { const fin = () => d > 0 ? pl.x > (ROOM_WIDTH - 2.6) * T : pl.x < 1.8 * T; camina(e, d > 0 ? 1.6 * T : (ROOM_WIDTH - 1.6) * T, y * T, d, 0, fin); if (!fin()) mal.push(`${d > 0 ? 'a la derecha' : 'a la izquierda'} por ${y}`); }
    return mal.length > 0 && `${id}: ${mal[0]}`;
  }));
  prueba(`${que}, detrás de un mueble siempre hay por dónde salir`, () => deTodas((p, id) => {
    const e = motorDe(), s = currentRoomOf(e), pl = e.player, muebles = acomoda(id, ROOM_WIDTH); for (const q of muebles) s.layout[q.y][q.x] = OBSTACLE_BASE + nivelMuebles(p) * OBSTACLES_PER_FLOOR + q.f;
    // Pegado por atrás a cada mueble, asomando la cabeza. Con una sola dirección sostenida tiene que poder irse.
    const preso = muebles.find(q => { if (q.y < 2 || s.layout[q.y - 1][q.x]) return false; const x = (q.x + .5) * T, y = (q.y - .2) * T, sale = () => Math.hypot(pl.x + 7 - x, pl.y + 8 - y) > 24; return ![[0, -1], [1, 0], [-1, 0], [0, 1]].some(([dx, dy]) => { camina(e, x, y, dx, dy, sale); return sale(); }); });
    return !!preso && `${id}: detrás del mueble de ${preso.x},${preso.y}`;
  }));
}
