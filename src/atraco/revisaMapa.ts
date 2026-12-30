// Revisión del camino: siempre se puede llegar al jefe sin gastar una llave, y las demás puertas la siguen pidiendo.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIR_VECTORS, DIRS, GameState, RoomType } from '../game/constants';
import { createEngine, enterRoom, getContentOf, resumeHeistGame, saveHeistCheckpoint, startGame, updateEngine } from '../game/engine';
import { BANDA } from '../banda/banda';
import { specialRoomKeyCost, specialRoomLocked } from '../game/keyAccess';
import { abreElPaso, generateMap, generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import type { Prueba } from './pruebas';

/** Las salas a las que se llega cruzando solo las que `pasa` deja. */
function alcance(m: GameMap, pasa: (r: MapRoom) => boolean) {
  const visto = new Set([m.startKey]), cola = [m.startKey];
  while (cola.length) { const s = m.rooms.get(cola.pop()!)!; for (const d of s.doors) { const k = key(s.gx + DIR_VECTORS[d].x, s.gy + DIR_VECTORS[d].y), o = m.rooms.get(k); if (o && !visto.has(k) && pasa(o)) { visto.add(k); cola.push(k); } } }
  return visto;
}
const TODOS = [0, 1, 2, 3, 4, 5].flatMap(piso => Array.from({ length: 200 }, (_, n) => [piso, 'PASO' + n] as const));

const presoEn = (piso: number) => BANDA.find(c => c.piso === piso)?.id ?? null;
/** Los mapas de la muestra, con y sin celda. Se hacen una vez y nadie los cambia. */
let hechos: { piso: number; s: string; donde: string; sin: GameMap; con: GameMap }[] = [];
const muestra = () => hechos.length ? hechos : hechos = TODOS.map(([piso, s]) => { const sin = generateMap(piso, s); return { piso, s, donde: `piso ${piso + 1} ${s}`, sin, con: presoEn(piso) ? generateMap(piso, s, presoEn(piso)) : sin }; });
const aLado = (m: GameMap, r: MapRoom) => DIRS.filter(d => m.rooms.has(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y)));
const nombre = (r: MapRoom) => r.preso ? 'celda' : r.template === 'cafe' ? 'café' : r.type;
/** Las que pidió el dueño: se entra y se sale por la misma puerta. Y cualquiera que cueste llave, aunque sea de un tipo nuevo. */
const CALLEJON = [RoomType.ITEM, RoomType.TREASURE, RoomType.SHOP, RoomType.GUN_VAN, RoomType.CHOICE, RoomType.SECRET];
const deUnaPuerta = (r: MapRoom) => CALLEJON.includes(r.type) || !!r.preso || r.type === RoomType.EVENT && r.template === 'cafe' || specialRoomKeyCost(r) > 0;

/** Un piso como los que se guardaban antes: una sala con llave en medio de la única ruta al jefe. */
function mapaViejo(): GameMap {
  const tipos = [RoomType.START, RoomType.COMBAT, RoomType.ITEM, RoomType.COMBAT, RoomType.SUBBOSS, RoomType.BOSS], rooms = new Map<string, MapRoom>();
  tipos.forEach((type, gx) => { const r: MapRoom = { gx, gy: 0, type, doors: [...(gx ? ['W' as const] : []), ...(gx < tipos.length - 1 ? ['E' as const] : [])], visited: false, cleared: false, generated: false, layout: [], distance: gx, floorIndex: 0, keyUnlocked: false }; r.layout = generateRoomLayout(r); rooms.set(key(gx, 0), r); });
  return { rooms, startKey: key(0, 0), itemRoomKey: key(2, 0), bossKey: key(5, 0), floorIndex: 0 };
}

export function revisaMapa(prueba: Prueba) {
  prueba('mapa, objeto, tesoro, tienda, camioneta, premio, secreta, café, celda y todo lo que pide llave tiene una sola puerta', () => {
    const salieron = new Set<string>(), mal = muestra().flatMap(({ donde, con: m }) => [...m.rooms.values()].filter(deUnaPuerta).flatMap(r => {
      salieron.add(nombre(r)); const junto = aLado(m, r).length;
      return [(r.doors.length !== 1 || junto !== 1) && `${donde}: ${nombre(r)} con ${r.doors.length} puertas y ${junto} cuartos pegados`, !!r.keyUnlocked && `${donde}: ${nombre(r)} regalada`].filter((x): x is string => !!x);
    }));
    return salieron.size < 8 ? [...mal, `solo salieron ${[...salieron]}`] : mal;
  });
  prueba('mapa, al jefe solo se entra desde el subjefe, y el subjefe tiene una entrada y la puerta del jefe', () => muestra().flatMap(({ donde, con: m }) => {
    const l = [...m.rooms.values()], jefe = l.filter(r => r.type === RoomType.BOSS), sub = l.filter(r => r.type === RoomType.SUBBOSS); if (jefe.length !== 1 || sub.length !== 1) return [`${donde}: ${jefe.length} jefes y ${sub.length} subjefes`];
    const pegados = (r: MapRoom) => aLado(m, r).map(d => m.rooms.get(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y))!), a = pegados(jefe[0]), b = pegados(sub[0]);
    return [(jefe[0].doors.length !== 1 || a.length !== 1 || a[0] !== sub[0]) && `${donde}: al jefe se entra desde ${a.map(nombre)}`, (sub[0].doors.length !== 2 || b.length !== 2 || !b.includes(jefe[0])) && `${donde}: el subjefe da a ${b.map(nombre)}`].filter((x): x is string => !!x);
  }));
  prueba('mapa, solo la entrada puede tener cuatro puertas y nunca da a un cuarto especial', () => {
    let cuatro = 0; const mal = muestra().flatMap(({ donde, con: m }) => { const en = m.rooms.get(m.startKey)!; if (en.doors.length === 4) cuatro++; return [...m.rooms].flatMap(([k, r]) => [
      aLado(m, r).join() !== DIRS.filter(d => r.doors.includes(d)).join() && `${donde}: ${k} está pegado a ${aLado(m, r)} y sus puertas son ${r.doors}`, r !== en && r.doors.length > 3 && `${donde}: ${k} ${nombre(r)} con ${r.doors.length} puertas`,
      Math.abs(r.gx) + Math.abs(r.gy) === 1 && (r.type !== RoomType.COMBAT || !!r.preso) && `${donde}: la entrada da a ${nombre(r)}`].filter((x): x is string => !!x)); });
    return cuatro ? mal : [...mal, 'la entrada nunca tuvo cuatro puertas'];
  });
  prueba('mapa, los cuartos no se amontonan: nunca hay cuatro en cuadro', () => muestra().flatMap(({ donde, con: m }) => [...m.rooms.values()].filter(r => [[1, 0], [0, 1], [1, 1]].every(([x, y]) => m.rooms.has(key(r.gx + x, r.gy + y)))).map(r => `${donde}: en ${r.gx},${r.gy}`)));
  prueba('mapa, a ningún piso le falta un cuarto de los de siempre ni la celda', () => muestra().flatMap(({ piso, donde, con: m }) => {
    const l = [...m.rooms.values()], hay = (t: RoomType) => l.filter(r => r.type === t && !r.preso).length;
    return [...[RoomType.ITEM, RoomType.SHOP, RoomType.TREASURE, RoomType.CHALLENGE, RoomType.MINIBOSS].filter(t => !hay(t)).map(t => `${donde}: sin ${t}`), ...(hay(RoomType.COMBAT) < 5 ? [`${donde}: solo ${hay(RoomType.COMBAT)} peleas`] : []), ...(l.filter(r => r.preso).length !== (presoEn(piso) ? 1 : 0) ? [`${donde}: ${l.filter(r => r.preso).length} celdas`] : [])];
  }));
  prueba('mapa, al jefe siempre se llega sin llaves', () => muestra().filter(({ con: m }) => !alcance(m, r => !specialRoomLocked(r)).has(m.bossKey)).map(({ donde }) => donde));
  prueba('mapa, las puertas con llave siguen pidiéndola', () => { const l = muestra().flatMap(({ sin }) => [...sin.rooms.values()].filter(r => specialRoomKeyCost(r) > 0)), libres = l.filter(r => !specialRoomLocked(r)).length; return (l.length < TODOS.length * 3 || libres > 0) && `${l.length} puertas con llave y ${libres} regaladas`; });
  prueba('mapa, un atraco guardado con el camino cerrado se retoma abierto', () => {
    const l = document.createElement('canvas'), nuevo = () => { const e = createEngine(l, l.getContext('2d')!); e.testing = true; e.seedInput = 'PASO1'; return e; };
    const e = nuevo(); startGame(e); e.map = mapaViejo(); if (alcance(e.map, r => !specialRoomLocked(r)).has(e.map.bossKey)) return 'el mapa de la prueba no trae el camino cerrado';
    e.contents = new Map(); enterRoom(e, e.map.startKey, null); const llave = 'duckheist_heist_checkpoint', antes = localStorage.getItem(llave), otro = nuevo();
    try { e.testing = otro.testing = false; saveHeistCheckpoint(e, false); if (!resumeHeistGame(otro)) return 'no retoma'; } finally { if (antes === null) localStorage.removeItem(llave); else localStorage.setItem(llave, antes); }
    return !alcance(otro.map, r => !specialRoomLocked(r)).has(otro.map.bossKey) && 'sigue cerrado';
  });
  prueba('mapa, la puerta del camino se cruza sin llave', () => {
    const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!), m = mapaViejo(), vecina = key(1, 0); e.testing = true; startGame(e); abreElPaso(m);
    e.map = m; e.contents = new Map(); e.player.bankKeys = 0; enterRoom(e, vecina, null); const c = getContentOf(e); c.enemies.length = 0; m.rooms.get(vecina)!.cleared = true; updateEngine(e);
    return c.keyDoorLocks?.E !== false && 'la puerta hacia la sala de objetos sigue con candado';
  });
  prueba('sala del jefe, el premio que aparece encima no deja encerrado al pollito', () => {
    const l = document.createElement('canvas'), mal: string[] = [];
    for (const piso of [0, 5]) for (let dx = -112; dx <= 112; dx += 16) for (let dy = 0; dy <= 110; dy += 10) {
      const e = createEngine(l, l.getContext('2d')!), p = e.player, K = e.bindings; e.testing = true; e.seedInput = 'PREMIO'; startGame(e); e.map = generateMap(piso, 'PREMIO'); e.contents = new Map(); enterRoom(e, e.map.bossKey, null);
      const c = getContentOf(e), q = e.player ?? p, cuadro = (x = 0, y = 0) => { e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition.active = false; c.enemies.length = 0; q.hp = q.maxHp; q.iFrames = 99; e.keys = { [K.moveRight]: x > 0, [K.moveLeft]: x < 0, [K.moveDown]: y > 0, [K.moveUp]: y < 0 }; updateEngine(e); };
      const x0 = CANVAS_WIDTH / 2 - 7 + dx, y0 = CANVAS_HEIGHT / 2 - 8 + dy; for (let i = 0; i < 400 && !(c.stairs || c.pan); i++) { q.x = x0; q.y = y0; q.vx = q.vy = 0; cuadro(); }
      if (!c.stairs && !c.pan) return 'no salió el premio';
      const x1 = q.x, y1 = q.y; let mejor = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { q.x = x1; q.y = y1; q.vx = q.vy = 0; for (let i = 0; i < 40; i++) cuadro(x, y); mejor = Math.max(mejor, Math.hypot(q.x - x1, q.y - y1)); }
      if (mejor < 24) mal.push(`piso ${piso + 1} en ${dx},${dy}`);
    }
    return mal;
  });
}
