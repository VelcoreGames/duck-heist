// Revisión del tren del pan, jugada con el motor de verdad: la fila de vagones, sus reglas, el guardado y que el banco siga igual.
// Solo la usa la revisión (?auditoria=1&atraco=1&parte=tren).
import { BANDA } from '../banda/banda';
import { DIR_VECTORS, DIRS, GameState, OBSTACLE_BASE, OBSTACLES_PER_FLOOR, OPPOSITE, ROOM_WIDTH, RoomType, TILE_SIZE as T, type Dir } from '../game/constants';
import { createEngine, damageEnemy, descendStairs, enterRoom, floorScale, getContentOf, resumeHeistGame, saveHeistCheckpoint, startDailyChallenge, startEndlessGame, startGame, updateEngine, type GameEngine } from '../game/engine';
import { specialRoomKeyCost, specialRoomLocked } from '../game/keyAccess';
import { generateMap, key, type GameMap, type MapRoom } from '../game/mapgen';
import { pedestalInteractPoint } from '../game/worldProps';
import { conGuardado, corre, type Prueba } from '../atraco/pruebas';
import { donde, equivale, esTren, esUltimo, nivelMuebles, primerPiso, siguientePiso, TREN } from './tren';
import { tieneEscalera } from './mapa';

const PISOS = [TREN, TREN + 1, TREN + 2, TREN + 3];
const nuevo = (semilla = 'TREN1', con: Partial<GameEngine> = {}): GameEngine => { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); e.testing = true; e.metaLevels = {}; e.seedInput = semilla; e.difficulty = 'normal'; Object.assign(e, con); return e; };
/** Un atraco al tren recién empezado y ya en juego. */
export function enTren(semilla = 'TREN1', con: Partial<GameEngine> = {}): GameEngine { const e = nuevo(semilla, { lugar: 'tren', ...con }); startGame(e); juega(e); return e; }
export const juega = (e: GameEngine) => { e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition = { active: false, timer: 0, total: 22, dir: null, targetKey: null }; };
/** Deja el tramo que se pida, con su mapa recién hecho. */
export function alTramo(e: GameEngine, piso: number) { e.map = generateMap(piso, e.run.seed); e.contents = new Map(); e.projectiles = []; e.seenRoomKeys = []; enterRoom(e, e.map.startKey, null); juega(e); return e; }

const vecina = (m: GameMap, r: MapRoom, d: Dir) => m.rooms.get(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y));
const especial = (r: MapRoom) => !!r.preso || specialRoomKeyCost(r) > 0 || [RoomType.ITEM, RoomType.TREASURE, RoomType.SHOP, RoomType.GUN_VAN, RoomType.CHOICE, RoomType.SECRET, RoomType.CHALLENGE, RoomType.EVENT].includes(r.type);
/** Todo lo que está mal en un tramo. */
function fallas(m: GameMap, conPreso: boolean): string[] {
  const mal: string[] = [], l = [...m.rooms.values()], fila = l.filter(r => r.gy === 0).sort((a, b) => a.gx - b.gx), hay = (t: RoomType) => l.filter(r => r.type === t).length;
  if (l.length !== 13 || fila.length !== 9 || fila.some((r, i) => r.gx !== i)) mal.push(`${fila.length} vagones y ${l.length - fila.length} compartimentos`);
  if (fila[0]?.type !== RoomType.START || fila[1]?.type !== RoomType.COMBAT) mal.push('la entrada no da a una pelea');
  if (fila[7]?.type !== RoomType.SUBBOSS || fila[8]?.type !== RoomType.BOSS || hay(RoomType.BOSS) !== 1 || hay(RoomType.SUBBOSS) !== 1) mal.push('el jefe no va tras el subjefe');
  if (fila[8]?.doors.join() !== 'W' || fila[7]?.doors.length !== 2) mal.push('el jefe o el subjefe tienen otra puerta');
  if (hay(RoomType.MINIBOSS) > 1 || (hay(RoomType.MINIBOSS) === 1 && fila[4].type !== RoomType.MINIBOSS)) mal.push('minijefe fuera de lugar');
  for (const t of [RoomType.ITEM, RoomType.TREASURE, RoomType.SHOP]) if (hay(t) !== 1) mal.push(`${hay(t)} de ${t}`);
  if (l.filter(r => r.preso).length !== (conPreso ? 1 : 0)) mal.push('la celda no salió como debía');
  for (const r of l) {
    const n = `${r.type} ${key(r.gx, r.gy)}`, salidas = r.doors.length + (tieneEscalera(r) ? 1 : 0);
    if (salidas > 3) mal.push(`${n} con ${salidas} salidas`);
    if (r.gy && (!especial(r) || r.doors.length !== 1)) mal.push(`${n} no es compartimento de una puerta`); if (!r.gy && especial(r)) mal.push(`${n} en la fila`);
    if (tieneEscalera(r) && (r.gy || r.type !== RoomType.COMBAT || r.doors.length !== 2)) mal.push(`${n} no puede llevar escalera`);
    for (const d of DIRS) { const o = vecina(m, r, d); if (r.doors.includes(d) !== !!o || (o && !o.doors.includes(OPPOSITE[d]))) mal.push(`${n}: puerta ${d}`); }
    if ([[1, 0], [0, 1], [1, 1]].every(([x, y]) => m.rooms.has(key(r.gx + x, r.gy + y)))) mal.push(`${n}: cuatro en cuadro`);
    if (r.floorIndex !== m.floorIndex) mal.push(`${n} de otro tramo`);
    for (const f of r.layout) for (const t of f) if (t >= OBSTACLE_BASE && Math.floor((t - OBSTACLE_BASE) / OBSTACLES_PER_FLOOR) !== nivelMuebles(m.floorIndex)) mal.push(`${n}: mueble de otro lado`);
  }
  if (l.filter(tieneEscalera).map(r => r.gx).sort().join() !== '2,5') mal.push('las escaleras no están en el tercero y el sexto');
  const visto = new Set([m.startKey]); for (const k of visto) { const r = m.rooms.get(k)!; for (const d of r.doors) { const o = vecina(m, r, d); if (o && !specialRoomLocked(o)) visto.add(key(o.gx, o.gy)); } }
  if (!visto.has(m.bossKey)) mal.push('al jefe no se llega sin llaves'); if (m.rooms.get(m.bossKey)?.type !== RoomType.BOSS || m.rooms.get(m.itemRoomKey)?.type !== RoomType.ITEM) mal.push('las llaves del mapa no apuntan bien');
  return mal;
}
/** Los bancos de cuarenta códigos, con y sin celda, sala por sala, tal como salían el 31 de diciembre de 2026, antes del tren. Por ancho de sala. */
const HUELLA: Record<number, number> = { 19: 2979085440, 23: 4043225352 };
function huella() {
  let h = 2166136261; const come = (t: string) => { for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } };
  for (let n = 0; n < 40; n++) for (let f = 0; f < 6; f++) for (const pr of [null, 'migaja'] as unknown as (null)[]) { const m = generateMap(f, 'HUELLA' + n, pr); come(JSON.stringify([m.startKey, m.itemRoomKey, m.bossKey, m.floorIndex, [...m.rooms].map(([k, r]) => [k, r.type, r.doors, r.distance, r.modifier ?? '', r.template ?? '', r.preso ?? '', r.layout])])); }
  return h >>> 0;
}
/** Un mapa en letras, para comparar. El hueco de la puerta se pinta al entrar a la sala: aquí cuenta como pared. */
const plano = (m: GameMap) => JSON.stringify([...m.rooms].map(([k, r]) => [k, r.type, r.doors, r.template ?? '', r.preso ?? '', r.layout.map(f => f.map(t => t === 2 ? 1 : t))]));
/** Camina hacia una puerta y la cruza. Devuelve la sala en la que quedó. */
export function cruza(e: GameEngine, d: Dir, tope = 600): string {
  const K = e.bindings, v = DIR_VECTORS[d], antes = e.currentKey, cx = ROOM_WIDTH * T / 2, cy = 5.5 * T; let quieto = 0, lado = 0, x0 = -1;
  for (let i = 0; i < tope && e.currentKey === antes; i++) {
    const x = e.player.x + 7, y = e.player.y + 8; let mx = v.x, my = v.y; if (v.x && Math.abs(y - cy) > 4) { my = Math.sign(cy - y); mx = 0; } if (v.y && Math.abs(x - cx) > 4) { mx = Math.sign(cx - x); my = 0; }
    // A medio pasillo puede haber un cofre: si topa, le da la vuelta por arriba.
    quieto = mx && Math.abs(x - x0) < .05 ? quieto + 1 : 0; x0 = x; if (quieto > 8) lado = 44; if (lado-- > 0) { mx = lado < 22 ? v.x : 0; my = lado < 22 ? 0 : -1; }
    e.keys = { [K.moveRight]: mx > 0, [K.moveLeft]: mx < 0, [K.moveDown]: my > 0, [K.moveUp]: my < 0 }; e.player.iFrames = 60; e.player.hp = e.player.maxHp; e.pickupCard = null; updateEngine(e); if (e.state === GameState.BOSS_INTRO) juega(e);
  }
  e.keys = {}; corre(e, 24, () => { if (e.state === GameState.BOSS_INTRO) juega(e); }); return e.currentKey;
}
/** Se acaba la gente de esta sala, como si ya hubieras peleado. */
export function limpia(e: GameEngine) { const c = getContentOf(e); corre(e, 200, () => { c.enemies.length = 0; e.player.iFrames = 60; e.player.x = 60; e.player.y = 5.5 * T - 8; if (e.state !== GameState.PLAYING) juega(e); return !!e.map.rooms.get(e.currentKey)?.cleared && (c.clearAge ?? 0) > 2; }); }

export function revisaTren(prueba: Prueba) {
  prueba('tren, mil trenes cumplen todas las reglas de los cuartos', () => { const mal: string[] = []; for (let n = 0; n < 1000; n++) { const piso = PISOS[n % 4], preso = n % 3 ? null : 'radio' as const; for (const f of fallas(generateMap(piso, 'VIA' + n, preso), !!preso)) mal.push(`tramo ${piso - TREN + 1} VIA${n}: ${f}`); } return mal; });
  prueba('tren, salen los cinco compartimentos que cambian y a veces hay minijefe', () => {
    const cambia = new Set<string>(), mini = new Set<boolean>(), lados = new Set<number>(); for (let n = 0; n < 120; n++) { const m = generateMap(PISOS[n % 4], 'CAMBIA' + n), l = [...m.rooms.values()], q = l.find(r => r.gx === 6 && r.gy); cambia.add(q?.template === 'cafe' ? 'café' : String(q?.type)); lados.add(q?.gy ?? 0); mini.add(l.some(r => r.type === RoomType.MINIBOSS)); }
    return [cambia.size !== 5 && `salieron ${[...cambia]}`, mini.size !== 2 && 'el minijefe sale siempre o nunca', lados.size !== 2 && 'los compartimentos salen siempre del mismo lado'].filter((x): x is string => !!x);
  });
  prueba('tren, el mismo código arma el mismo tren y otro código, otro', () => PISOS.flatMap(p => [plano(generateMap(p, 'IGUAL')) !== plano(generateMap(p, 'IGUAL')) && `tramo ${p} cambia solo`, plano(generateMap(p, 'IGUAL')) === plano(generateMap(p, 'OTRO')) && `tramo ${p} no cambia con el código`]).filter((x): x is string => !!x));
  prueba('tren, los bancos siguen iguales sala por sala', () => !!HUELLA[ROOM_WIDTH] && huella() !== HUELLA[ROOM_WIDTH] && `a ${ROOM_WIDTH} de ancho salió ${huella()}`);
  // La vida anda por debajo de la del banco: al tren se llega a cada tramo con casi la mitad de objetos y menos vueltas por el taller. Disparan igual o un poco más lento.
  prueba('tren, cada tramo pega como los pisos 2, 3, 5 y 6 del banco', () => PISOS.flatMap((p, i) => { const b = [1, 2, 4, 5][i]; return [equivale(p) !== b && `tramo ${i + 1} pega como el ${equivale(p) + 1}`, (() => { const a = floorScale(p, 3), q = floorScale(b, 3); return (['dmg', 'speed', 'eliteChance', 'pattern'] as const).some(k => a[k] !== q[k]) || a.fire < q.fire || a.fire > q.fire + .1 || a.hp < q.hp * .5 || a.hp > q.hp * .85 || Math.abs(a.count - q.count) > .17; })() && `tramo ${i + 1}: otra dureza`]; }).filter((x): x is string => !!x));
  prueba('tren, cómo se dice dónde vas', () => [donde(TREN).dice !== 'Tramo 1' && donde(TREN).dice, donde(TREN + 3).de !== 4 && 'no son cuatro', donde(2).dice !== 'Piso 3' && donde(2).dice, donde(2).de !== 6 && 'no son seis', !donde(TREN + 2).nombre && 'tramo sin nombre',
    siguientePiso(TREN + 3) !== null && 'hay algo después de la máquina', siguientePiso(5) !== null && 'hay algo después del salón', siguientePiso(TREN) !== TREN + 1 && 'el tramo 1 no lleva al 2', !esUltimo(5) && 'el 6 no es el último', esUltimo(TREN) && 'el tramo 1 es el último', esTren(5) && 'el 6 es tren'].filter((x): x is string => !!x && typeof x === 'string'));
  prueba('tren, empieza en la cola y va de la entrada al jefe de los cuatro tramos caminando', () => {
    const e = enTren('PASEO'), mal: string[] = []; if (e.map.floorIndex !== primerPiso('tren') || e.currentKey !== '0,0') return `empieza en ${e.map.floorIndex} ${e.currentKey}`;
    for (const p of PISOS) {
      if (e.map.floorIndex !== p) { mal.push(`va en ${e.map.floorIndex} y tocaba ${p}`); break; }
      for (let gx = 0; gx < 8; gx++) {
        const c = getContentOf(e), r = e.map.rooms.get(e.currentKey)!; if (gx && !c.enemies.length) mal.push(`tramo ${p - TREN + 1}, vagón ${gx + 1}: sin gente`); if (c.enemies.some(q => !Number.isFinite(q.hp) || q.hp <= 0)) mal.push(`${key(gx, 0)}: gente sin vida`);
        if (!r.cleared) limpia(e); const a = cruza(e, 'E'); if (a !== key(gx + 1, 0)) { mal.push(`tramo ${p - TREN + 1}: del ${gx} pasa a ${a}`); return mal; }
      }
      if (!getContentOf(e).enemies.some(q => q.isBoss)) mal.push(`tramo ${p - TREN + 1}: sin jefe`);
      limpia(e); const c = getContentOf(e); corre(e, 200, () => { e.player.iFrames = 60; c.enemies.length = 0; });
      if (esUltimo(p)) { if (c.stairs || !c.pan) mal.push('el último jefe no deja lo que se vino a buscar'); break; }
      if (!c.stairs) { mal.push(`tramo ${p - TREN + 1}: el jefe no abre el paso`); break; } descendStairs(e); corre(e, 200, () => e.map.floorIndex !== p); juega(e);
    }
    return mal;
  });
  prueba('tren, el compartimento de objeto da a escoger uno de dos', () => PISOS.flatMap(p => { const mal: string[] = [], t = `tramo ${p - TREN + 1}`; for (let n = 0; n < 6; n++) {
    const e = enTren('DOS' + n); alTramo(e, p); enterRoom(e, e.map.itemRoomKey, null); juega(e); const c = getContentOf(e), l = c.choices ?? []; if (l.length !== 2 || c.pedestal) { mal.push(`${t}: ${l.length} para escoger${c.pedestal ? ' y un pedestal' : ''}`); break; }
    if (l[0].itemId === l[1].itemId) mal.push(`${t}: dos veces ${l[0].itemId}`); const q = l[n % 2], u = pedestalInteractPoint(q), otro = l[1 - n % 2].itemId, tiene = () => [...e.player.items, e.player.activeItem];
    e.player.x = u.x - 7; e.player.y = u.y - 8; e.keys[e.bindings.interact] = true; updateEngine(e); e.keys[e.bindings.interact] = false; if (!tiene().includes(q.itemId)) mal.push(`${t}: no se llevó ${q.itemId}`);
    const o = pedestalInteractPoint(l[1 - n % 2]); e.player.x = o.x - 7; e.player.y = o.y - 8; e.keys[e.bindings.interact] = true; updateEngine(e); e.keys[e.bindings.interact] = false; if (tiene().includes(otro)) mal.push(`${t}: se llevó los dos`);
  } return mal; }));
  prueba('tren, en el banco el objeto sigue siendo uno solo', () => { const e = nuevo('UNO'); startGame(e); juega(e); enterRoom(e, e.map.itemRoomKey, null); const c = getContentOf(e); return (!c.pedestal || !!c.choices) && 'cambió el banco'; });
  prueba('tren, los guardias sueltan el doble de migajas que en el banco', () => { const suma = (lugar: 'banco' | 'tren') => { let n = 0; for (let s = 0; s < 40; s++) { const e = nuevo('MIG' + s, { lugar }); startGame(e); juega(e); if (lugar === 'tren') alTramo(e, TREN); else { e.map = generateMap(1, e.run.seed); e.contents = new Map(); enterRoom(e, e.map.startKey, null); juega(e); }
    const k = [...e.map.rooms].find(([, r]) => r.type === RoomType.COMBAT && r.gy === 0 || r.type === RoomType.COMBAT && lugar === 'banco')![0]; enterRoom(e, k, null); juega(e); const c = getContentOf(e); c.pickups = []; const q = c.enemies.find(g => !g.isBoss)!; c.enemies = [q]; q.elite = false; q.spawnAnim = 0; e.player.x = 60; e.player.iFrames = 99;
    damageEnemy(e, q, 1e6, false, c); n += c.pickups.filter(x => x.type === 'crumb').reduce((a, x) => a + x.value, 0) / 40; } return n; }; const b = suma('banco'), t = suma('tren'); return (t / b < 1.7 || t / b > 2.3) && `banco ${b.toFixed(1)}, tren ${t.toFixed(1)}`; });
  prueba('tren, guardar a medio tramo y seguir en el mismo vagón', () => conGuardado(() => {
    const e = enTren('GUARDA', { testing: false }); alTramo(e, TREN + 2); limpia(e); for (let i = 0; i < 3; i++) { cruza(e, 'E'); limpia(e); } saveHeistCheckpoint(e, false); const cp = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!), o = nuevo('X', { testing: false });
    if (!resumeHeistGame(o)) return 'no retoma'; return [cp.lugar !== 'tren' && 'el guardado no dice que es del tren', o.map.floorIndex !== TREN + 2 && `retoma en ${o.map.floorIndex}`, o.currentKey !== e.currentKey && `retoma en ${o.currentKey} y no en ${e.currentKey}`, o.lugar !== 'tren' && 'empezar de nuevo lo mandaría al banco', plano(o.map) !== plano(e.map) && 'el tren cambió', o.heistCheckpointFloor !== TREN + 3 && 'el menú no sabe en qué tramo vas'].filter((x): x is string => !!x);
  }));
  prueba('tren, un guardado de banco de antes abre en el banco', () => conGuardado(() => {
    const e = nuevo('VIEJO', { testing: false }); startGame(e); juega(e); saveHeistCheckpoint(e, false); const cp = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!); delete cp.lugar; localStorage.setItem('duckheist_heist_checkpoint', JSON.stringify(cp));
    const o = nuevo('X', { testing: false, lugar: 'tren' }); if (!resumeHeistGame(o)) return 'no retoma'; return [o.map.floorIndex !== 0 && `abre en ${o.map.floorIndex}`, o.lugar !== 'banco' && 'cree que es el tren', plano(o.map) !== plano(e.map) && 'el banco cambió'].filter((x): x is string => !!x);
  }));
  prueba('tren, el Diario y Sin fin no cambian aunque el tren esté escogido', () => { const con = (l: 'banco' | 'tren', f: (e: GameEngine) => void) => { const e = nuevo('D', { lugar: l }); f(e); return `${e.map.floorIndex} ${plano(e.map)}`; }; return [con('tren', startDailyChallenge) !== con('banco', startDailyChallenge) && 'cambió el Diario', con('tren', e => startEndlessGame(e)).split(' ')[0] !== '0' && 'cambió Sin fin'].filter((x): x is string => !!x); });
  prueba('tren, la celda es de quien está preso en el piso que le toca', () => { const mal: string[] = []; for (const [i, p] of PISOS.entries()) { const quien = BANDA.find(c => c.piso === [1, 2, 4, 5][i]); if (!quien) continue; const r = [...generateMap(p, 'CELDA', quien.id).rooms.values()].find(q => q.preso); if (r?.preso !== quien.id || r.doors.length !== 1) mal.push(`tramo ${i + 1}: ${r?.preso}`); } return mal; });
}
