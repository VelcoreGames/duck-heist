// Revisión del camino: siempre se puede llegar al jefe sin gastar una llave, y las demás puertas la siguen pidiendo.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIR_VECTORS, GameState, RoomType, type Dir } from '../game/constants';
import { createEngine, enterRoom, getContentOf, resumeHeistGame, saveHeistCheckpoint, startGame, updateEngine } from '../game/engine';
import { specialRoomLocked } from '../game/keyAccess';
import { generateMap, key, type GameMap, type MapRoom } from '../game/mapgen';
import type { Prueba } from './pruebas';

/** Las salas a las que se llega cruzando solo las que `pasa` deja. */
function alcance(m: GameMap, pasa: (r: MapRoom) => boolean) {
  const visto = new Set([m.startKey]), cola = [m.startKey];
  while (cola.length) { const s = m.rooms.get(cola.pop()!)!; for (const d of s.doors) { const k = key(s.gx + DIR_VECTORS[d].x, s.gy + DIR_VECTORS[d].y), o = m.rooms.get(k); if (o && !visto.has(k) && pasa(o)) { visto.add(k); cola.push(k); } } }
  return visto;
}
const TODOS = [0, 1, 2, 3, 4, 5].flatMap(piso => Array.from({ length: 80 }, (_, n) => [piso, 'PASO' + n] as const));

export function revisaMapa(prueba: Prueba) {
  prueba('mapa, al jefe siempre se llega sin llaves', () => TODOS.filter(([piso, s]) => { const m = generateMap(piso, s); return !alcance(m, r => !specialRoomLocked(r)).has(m.bossKey); }).map(([piso, s]) => `piso ${piso + 1} ${s}`));
  prueba('mapa, solo se abre lo que estorba: lo demás sigue pidiendo llave', () => {
    const mal: string[] = []; let cerradas = 0;
    for (const [piso, s] of TODOS) {
      const m = generateMap(piso, s);
      for (const [k, r] of m.rooms) {
        if (specialRoomLocked(r)) { cerradas++; continue; }
        if (r.keyUnlocked && alcance(m, o => o !== r && !specialRoomLocked(o)).has(m.bossKey)) mal.push(`piso ${piso + 1} ${s}: ${k} ${r.type} se abrió sin estar en el camino`);
      }
    }
    return cerradas < TODOS.length * 2 ? [...mal, `solo quedan ${cerradas} puertas con llave`] : mal;
  });
  prueba('mapa, un atraco guardado con el camino cerrado se retoma abierto', () => {
    const l = document.createElement('canvas'), nuevo = () => { const e = createEngine(l, l.getContext('2d')!); e.testing = true; e.seedInput = 'PASO1'; return e; };
    const e = nuevo(); startGame(e); const n = [...Array(80).keys()].find(i => { const m = generateMap(0, 'PASO' + i); return [...m.rooms.values()].some(r => r.keyUnlocked); });
    if (n === undefined) return 'ningún mapa de la muestra trae el camino cerrado';
    e.map = generateMap(0, 'PASO' + n); for (const r of e.map.rooms.values()) if (r.keyUnlocked) r.keyUnlocked = false; e.contents = new Map(); enterRoom(e, e.map.startKey, null); const llave = 'duckheist_heist_checkpoint', antes = localStorage.getItem(llave), otro = nuevo();
    try { e.testing = otro.testing = false; saveHeistCheckpoint(e, false); if (!resumeHeistGame(otro)) return 'no retoma'; } finally { if (antes === null) localStorage.removeItem(llave); else localStorage.setItem(llave, antes); }
    return !alcance(otro.map, r => !specialRoomLocked(r)).has(otro.map.bossKey) && 'sigue cerrado';
  });
  prueba('mapa, la puerta del camino se cruza sin llave', () => {
    const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); e.testing = true; startGame(e);
    for (let i = 0; i < 80; i++) {
      const m = generateMap(0, 'PASO' + i), libre = [...m.rooms].find(([, r]) => r.keyUnlocked); if (!libre) continue;
      const [k, r] = libre, lado = r.doors.find(d => { const v = m.rooms.get(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y)); return v && !specialRoomLocked(v) && v.type === RoomType.COMBAT; }) as Dir | undefined; if (!lado) continue;
      const vecina = key(r.gx + DIR_VECTORS[lado].x, r.gy + DIR_VECTORS[lado].y), hacia = ({ N: 'S', S: 'N', E: 'W', W: 'E' } as const)[lado]; e.map = m; e.contents = new Map(); e.player.bankKeys = 0; enterRoom(e, vecina, null);
      const s = m.rooms.get(vecina)!, c = getContentOf(e); c.enemies.length = 0; s.cleared = true; updateEngine(e);
      return c.keyDoorLocks?.[hacia] !== false && `la puerta ${hacia} de ${vecina} hacia ${k} sigue con candado`;
    }
    return 'no hubo un mapa para probar';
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
