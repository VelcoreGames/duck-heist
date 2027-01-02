// Revisión de la sucursal, jugada con el motor de verdad: las reglas de los cuartos, los tres pisos, el jefe final, los ahorros, las marcas y el guardado.
// Solo la usa la revisión (?auditoria=1&atraco=1&parte=sucursal).
import { conGuardado, corre, type Prueba } from '../atraco/pruebas';
import { BANDA, presoDe } from '../banda/banda';
import { DIR_VECTORS, DIRS, GameState, OBSTACLE_BASE, OBSTACLES_PER_FLOOR, OPPOSITE, RoomType, type Dir } from '../game/constants';
import { BOSSES, FLOOR_BOSS_POOL } from '../game/data';
import { agarrarPan, createEngine, damageEnemy, descendStairs, enterRoom, floorScale, getContentOf, jefesDelSinFin, resumeHeistGame, saveHeistCheckpoint, startGame, updateEngine, type GameEngine } from '../game/engine';
import { specialRoomKeyCost, specialRoomLocked } from '../game/keyAccess';
import { generateMap, key, type GameMap, type MapRoom } from '../game/mapgen';
import { leeLogros, logroDe } from '../logros/logros';
import { salasConRosca } from '../rosca/rosca';
import { nivelVa, yaGano } from '../sebusca/sebusca';
import { donde, equivale, esSucursal, esUltimo, lugarDe, nivelMuebles, pisoValido, primerPiso, sanaLugar, siguientePiso, SUCURSAL } from '../tren/tren';
import { COCHINITO } from './ficha';
import { leeSucursal, sanaSucursal } from './marcas';
import { AHORROS } from './sucursal';

const PISOS = [SUCURSAL, SUCURSAL + 1, SUCURSAL + 2];
const motor = (): GameEngine => { const l = document.createElement('canvas'); return createEngine(l, l.getContext('2d')!); };
const juega = (e: GameEngine) => { e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition = { active: false, timer: 0, total: 22, dir: null, targetKey: null }; };
const nuevo = (semilla = 'CORTO1', con: Partial<GameEngine> = {}): GameEngine => { const e = motor(); e.testing = true; e.metaLevels = {}; e.seedInput = semilla; e.difficulty = 'normal'; e.lugar = 'sucursal'; Object.assign(e, con); startGame(e); juega(e); return e; };
const alPiso = (e: GameEngine, piso: number, k?: string) => { e.map = generateMap(piso, e.run.seed); e.contents = new Map(); e.projectiles = []; e.run.floorReached = piso - SUCURSAL + 1; enterRoom(e, k ?? e.map.startKey, null); juega(e); return e; };
/** Con el jefe del último piso recién tumbado y los ahorros ya puestos. */
function roto(e: GameEngine): GameEngine { alPiso(e, PISOS[2]); enterRoom(e, e.map.bossKey, null); juega(e); for (const q of [...getContentOf(e).enemies]) damageEnemy(e, q, 1e9, false, getContentOf(e)); corre(e, 260, () => { e.player.iFrames = 60; getContentOf(e).enemies.length = 0; }); return e; }

const vecina = (m: GameMap, r: MapRoom, d: Dir) => m.rooms.get(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y));
const especial = (r: MapRoom) => specialRoomKeyCost(r) > 0 || [RoomType.ITEM, RoomType.TREASURE, RoomType.SHOP, RoomType.GUN_VAN, RoomType.CHOICE, RoomType.SECRET, RoomType.CHALLENGE, RoomType.EVENT].includes(r.type);
/** Todo lo que está mal en un piso. */
function fallas(m: GameMap): string[] {
  const mal: string[] = [], l = [...m.rooms.values()], hay = (t: RoomType) => l.filter(r => r.type === t).length;
  if (l.length !== 12 || hay(RoomType.COMBAT) !== 5) mal.push(`${l.length} cuartos y ${hay(RoomType.COMBAT)} peleas`);
  for (const t of [RoomType.START, RoomType.SUBBOSS, RoomType.BOSS, RoomType.ITEM, RoomType.SHOP, RoomType.TREASURE]) if (hay(t) !== 1) mal.push(`${hay(t)} de ${t}`);
  if (hay(RoomType.MINIBOSS)) mal.push('hay minijefe');
  for (const r of l) {
    const n = `${r.type} ${key(r.gx, r.gy)}`, suyas = DIRS.flatMap(d => r.doors.includes(d) ? [vecina(m, r, d)] : []);
    if (r.doors.length > (r.type === RoomType.START ? 4 : 3)) mal.push(`${n} con ${r.doors.length} puertas`); if (especial(r) && r.doors.length !== 1) mal.push(`${n} no es de una puerta`);
    if (r.type === RoomType.START && suyas.some(o => o?.type !== RoomType.COMBAT)) mal.push('la entrada no da solo a peleas');
    if (r.type === RoomType.BOSS && (r.doors.length !== 1 || suyas[0]?.type !== RoomType.SUBBOSS)) mal.push('al jefe no se entra desde el subjefe');
    if (r.type === RoomType.SUBBOSS && (r.doors.length !== 2 || !suyas.some(o => o?.type === RoomType.BOSS) || !suyas.some(o => o?.type === RoomType.COMBAT))) mal.push('el subjefe tiene otra entrada');
    for (const d of DIRS) { const o = vecina(m, r, d); if (r.doors.includes(d) !== !!o || (o && !o.doors.includes(OPPOSITE[d]))) mal.push(`${n}: puerta ${d}`); }
    if ([[1, 0], [0, 1], [1, 1]].every(([x, y]) => m.rooms.has(key(r.gx + x, r.gy + y)))) mal.push(`${n}: cuatro en cuadro`);
    if (Math.abs(r.gx) > 4 || Math.abs(r.gy) > 4) mal.push(`${n} muy lejos`); if (r.floorIndex !== m.floorIndex) mal.push(`${n} de otro piso`);
    for (const f of r.layout) for (const t of f) if (t >= OBSTACLE_BASE && Math.floor((t - OBSTACLE_BASE) / OBSTACLES_PER_FLOOR) !== nivelMuebles(m.floorIndex)) mal.push(`${n}: mueble de otro lado`);
  }
  const visto = new Map([[m.startKey, 0]]); for (const [k, lejos] of visto) { const r = m.rooms.get(k)!; if (r.distance !== lejos) mal.push(`${k} dice estar a ${r.distance}`); for (const d of r.doors) { const o = vecina(m, r, d), q = o && key(o.gx, o.gy); if (o && !visto.has(q!) && !specialRoomLocked(o)) visto.set(q!, lejos + 1); } }
  if (!visto.has(m.bossKey)) mal.push('al jefe no se llega sin llaves'); if (m.rooms.get(m.bossKey)?.type !== RoomType.BOSS || m.rooms.get(m.itemRoomKey)?.type !== RoomType.ITEM) mal.push('las llaves del mapa no apuntan bien');
  return mal;
}
const plano = (m: GameMap) => JSON.stringify([...m.rooms].map(([k, r]) => [k, r.type, r.doors, r.template ?? '', r.layout.map(f => f.map(t => t === 2 ? 1 : t))]));
const junta = (l: (string | false | null | undefined)[]) => l.filter((x): x is string => !!x);

export function revisaSucursal(prueba: Prueba) {
  prueba('sucursal, novecientos pisos cumplen todas las reglas de los cuartos', () => { const mal: string[] = []; for (let n = 0; n < 900; n++) for (const f of fallas(generateMap(PISOS[n % 3], 'ESQUINA' + n))) mal.push(`piso ${n % 3 + 1} ESQUINA${n}: ${f}`); return mal; });
  prueba('sucursal, el cuarto que cambia es de cinco clases y el mapa no siempre tiene la misma forma', () => { const cual = new Set<string>(), forma = new Set<string>(); for (let n = 0; n < 120; n++) { const m = generateMap(PISOS[n % 3], 'FORMA' + n), l = [...m.rooms.values()], q = l.find(r => [RoomType.CHALLENGE, RoomType.EVENT, RoomType.CHOICE, RoomType.GUN_VAN, RoomType.SECRET].includes(r.type)); cual.add(String(q?.template === 'cafe' ? 'café' : q?.type)); forma.add([...m.rooms.keys()].sort().join()); } return junta([cual.size !== 5 && `salieron ${[...cual]}`, forma.size < 110 && `solo ${forma.size} formas`]); });
  prueba('sucursal, el mismo código arma la misma y otro código, otra', () => PISOS.flatMap(p => junta([plano(generateMap(p, 'IGUAL')) !== plano(generateMap(p, 'IGUAL')) && `piso ${p} cambia solo`, plano(generateMap(p, 'IGUAL')) === plano(generateMap(p, 'OTRA')) && `piso ${p} no cambia con el código`])));
  prueba('sucursal, son tres pisos en orden, con su nombre y la dureza de los tres primeros del banco', () => junta([
    primerPiso('sucursal') !== PISOS[0] && 'no empieza en el primero', siguientePiso(PISOS[0]) !== PISOS[1] && 'del 1 no baja al 2', siguientePiso(PISOS[2]) !== null && 'hay algo después del último', !esUltimo(PISOS[2]) && 'el 3 no es el último', pisoValido(SUCURSAL + 3) && 'existe un cuarto piso',
    ...PISOS.flatMap((p, i) => { const d = donde(p), a = floorScale(p, 3), b = floorScale(i, 3); return [!esSucursal(p) || lugarDe(p) !== 'sucursal' || !pisoValido(p) ? `el ${p} no es de la sucursal` : '', equivale(p) !== i && `el ${i + 1} pega como el ${equivale(p) + 1}`, a.hp !== b.hp && `el ${i + 1} trae otra vida`, (d.dice !== `Piso ${i + 1}` || d.de !== 3 || !d.nombre || d.tren) && `el ${i + 1} se dice ${d.dice} de ${d.de}, ${d.nombre}`]; }),
    sanaLugar('sucursal') !== 'sucursal' && 'un lugar guardado se pierde', sanaLugar('otra') !== 'banco' && 'un lugar raro no va al banco']));
  prueba('sucursal, se entra con un arma y dos objetos, los mismos con el mismo código, y al banco no', () => { const mal: string[] = [], armas = new Set<string>(), trae = (e: GameEngine) => [e.player.weapons[1]?.id, ...e.player.items, e.player.activeItem].join();
    for (let n = 0; n < 40; n++) { const e = nuevo('MOCHILA' + n), a = e.player.weapons[1]; if (!a || a.id === 'quack_blaster') mal.push(`MOCHILA${n} entra con ${a?.id}`); else armas.add(a.id); if (e.player.weapons[0]?.id !== nuevo('OTRA', { lugar: 'banco' }).player.weapons[0]?.id) mal.push('perdió su pistola'); if (e.run.items !== 2) mal.push(`MOCHILA${n}: ${e.run.items} objetos`); if (e.pickupCard) mal.push('sale una tarjeta encima de la entrada'); if (n < 6 && trae(e) !== trae(nuevo('MOCHILA' + n))) mal.push(`MOCHILA${n} cambia sola`); }
    const b = nuevo('MOCHILA0', { lugar: 'banco' }); return [...mal, ...junta([armas.size < 12 && `solo salen ${armas.size} armas`, !!b.player.weapons[1] && 'al banco también entra con arma', b.run.items !== 0 && 'al banco también entra con objetos'])]; });
  prueba('sucursal, ahí no hay presos, ni rosca, ni niveles de Se busca', () => { const e = nuevo(), s = nuevo(); s.madUnlocked = true; s.seBusca.va = 1; const conNivel = nivelVa(s); s.lugar = 'banco';
    return junta([...PISOS.map(p => presoDe(e, p) && `preso en el ${p}`), !BANDA.some(c => c.piso === 1) && 'la prueba ya no sirve: nadie está preso en el 2', !!e.run.rosca && 'trae rosca', PISOS.some(p => salasConRosca(generateMap(p, 'R'), 'R').length) && 'hay rebanadas', conNivel !== 0 && `entra con el nivel ${conNivel}`, nivelVa(s) !== 1 && 'al regresar al banco se pierde el nivel']); });
  prueba('sucursal, el último jefe siempre es el Cochinito y no sale en ningún otro lado', () => { const mal: string[] = [], otros = new Set<string>(); for (let n = 0; n < 30; n++) { const e = nuevo((n * 48271 % 99991 + 99991).toString(36).toUpperCase()); for (const p of PISOS) { alPiso(e, p); enterRoom(e, e.map.bossKey, null); const q = getContentOf(e).enemies.find(g => g.isBoss)?.bossType ?? 'nadie'; if ((q === COCHINITO.id) !== (p === PISOS[2])) mal.push(`en el piso ${p - SUCURSAL + 1} salió ${q}`); if (p < PISOS[2]) otros.add(q); } }
    return [...mal, ...junta([otros.size < 8 && `antes solo salen ${otros.size} jefes`, !BOSSES[COCHINITO.id] && 'no está en la lista de jefes', FLOOR_BOSS_POOL.flat().includes(COCHINITO.id) && 'sale en el banco', jefesDelSinFin('boss').includes(COCHINITO.id) && 'sale en Sin fin'])]; });
  prueba('sucursal, bajar lleva al piso que sigue', () => { const e = nuevo(), va = [e.map.floorIndex]; for (let i = 0; i < 2; i++) { getContentOf(e).stairs = { x: 0, y: 0, unlocked: true, glow: 0 }; descendStairs(e); corre(e, 130, () => e.state === GameState.FLOOR_INTRO); va.push(e.map.floorIndex); juega(e); } return junta([va.join() !== PISOS.join() && `fue a ${va}`, e.run.floorReached !== 3 && `llegó al ${e.run.floorReached}`]); });
  prueba('sucursal, al romper al jefe salen su premio y los ahorros, sin escalera', () => { const e = roto(nuevo()), c = getContentOf(e); return junta([!c.pan && 'no están los ahorros', !!c.stairs && 'hay escalera', !c.pedestal && !c.choices?.length && 'no dejó premio']); });
  prueba('sucursal, agarrar los ahorros gana una sola vez, paga y no hay fuga', () => { const e = roto(nuevo()), antes = e.totalGoldenCrumbs; agarrarPan(e); const sala = e.currentKey; agarrarPan(e); const estado = e.state; corre(e, 420, () => e.state === GameState.VICTORY);
    return junta([estado !== GameState.FLOOR_CLEAR && `quedó en ${estado}`, e.totalGoldenCrumbs - antes !== AHORROS && `pagó ${e.totalGoldenCrumbs - antes}`, e.run.goldenEarned < AHORROS && 'el ticket no cuenta las monedas', e.state !== GameState.VICTORY && `no llegó al ticket: ${e.state}`, !esSucursal(e.map.floorIndex) && 'se fue a otro mapa', sala !== e.currentKey && 'cambió de sala', e.stats.floorsCleared !== 1 && `contó ${e.stats.floorsCleared} pisos`]); });
  prueba('sucursal, tomarlos con la tecla también gana', () => { const e = roto(nuevo()), p = getContentOf(e).pan!; e.lastInput = 'keyboard'; e.player.x = p.x - 7; e.player.y = p.y + 24; for (let i = 0; i < 40 && e.state === GameState.PLAYING; i++) { e.keys[e.bindings.interact] = i % 6 === 3; updateEngine(e); } return e.state !== GameState.FLOOR_CLEAR && `quedó en ${e.state}`; });
  prueba('sucursal, ganar se apunta en su cajón y no abre lo del banco', () => conGuardado(() => { const e = motor(); e.seedInput = 'MARCA'; e.difficulty = 'hard'; e.lugar = 'sucursal'; startGame(e); juega(e); e.run.time = 60 * 300; roto(e); agarrarPan(e); const m = leeSucursal(), h = e.runHistory[0];
    return junta([m.rotos !== 1 && `apuntó ${m.rotos}`, m.piso !== 3 && `piso ${m.piso}`, !(m.tiempos.hard! >= 300) && `tiempo ${m.tiempos.hard}`, e.career.runs !== 1 && `${e.career.runs} atracos`, e.career.wins !== 0 && 'cuenta como Pan Dorado', e.career.bestFloor !== 0 && `récord de piso ${e.career.bestFloor}`, e.bestFloor > 1 && `mejor piso ${e.bestFloor}`, e.career.difficulty.hard.runs !== 0 && 'mueve los récords del banco', yaGano(e) && 'abrió Se busca', e.madUnlocked && 'abrió Loco', e.unlockedSkins.includes('golden') && 'dio el pato dorado', h?.lugar !== 'sucursal' && `en la historia dice ${h?.lugar}`, h?.outcome !== 'victory' && `quedó como ${h?.outcome}`,
      !logroDe('sucursal_1') ? 'falta su logro' : !leeLogros().cobrados.includes('sucursal_1') && 'no dio su logro', leeLogros().cobrados.includes('first_win') && 'dio el logro del banco']); }));
  prueba('sucursal, sus marcas aguantan un guardado roto', () => { const a = sanaSucursal({ piso: 99, rotos: -3, tiempos: { normal: 'x', hard: 200.7 } }), b = sanaSucursal('nada'); return junta([a.piso !== 3 && `piso ${a.piso}`, a.rotos !== 0 && `rotos ${a.rotos}`, a.tiempos.normal !== undefined && 'aceptó un tiempo raro', a.tiempos.hard !== 200 && `tiempo ${a.tiempos.hard}`, b.piso !== 0 && 'de nada sale algo']); });
  prueba('sucursal, un atraco guardado se retoma en su piso, también con los ahorros enfrente', () => conGuardado(() => { const mal: string[] = [], e = motor(); e.seedInput = 'GUARDA'; e.difficulty = 'normal'; e.lugar = 'sucursal'; startGame(e); juega(e); alPiso(e, PISOS[1]); saveHeistCheckpoint(e);
    const o = motor(); if (!resumeHeistGame(o)) return 'no se retoma'; if (o.map.floorIndex !== PISOS[1] || o.lugar !== 'sucursal' || o.run.lugar !== 'sucursal') mal.push(`regresó al ${o.map.floorIndex}, ${o.lugar}`); if (plano(o.map) !== plano(e.map)) mal.push('el piso cambió');
    roto(e); saveHeistCheckpoint(e); const u = motor(); if (!resumeHeistGame(u)) return [...mal, 'no se retoma con los ahorros']; juega(u); if (!getContentOf(u).pan) mal.push('se perdieron los ahorros'); agarrarPan(u); if (u.state !== GameState.FLOOR_CLEAR) mal.push(`no se puede ganar: ${u.state}`); if (localStorage.getItem('duckheist_heist_checkpoint')) mal.push('el guardado sigue después de ganar'); return mal; }));
}
