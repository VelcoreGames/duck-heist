// Un tramo del tren: nueve vagones en fila, de la cola a la máquina, y cuatro compartimentos de una sola puerta.
import { lugarLibre } from '../banda/celda';
import type { Quien } from '../banda/banda';
import { OPPOSITE, RoomType, type Dir } from '../game/constants';
import { generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import { planosDe, reparte, VOLTEOS } from '../salas/planos';
import { DESPEJADOS } from './planos';
import { esTren, tramo } from './tren';

export const VAGONES = 9;
/** Los vagones con escalera al techo, contando desde la cola. Por eso no llevan compartimento. */
const CON_ESCALERA = [2, 5];
export const tieneEscalera = (r: Pick<MapRoom, 'gx' | 'gy' | 'floorIndex' | 'piso'>) => r.piso === undefined && esTren(r.floorIndex ?? -1) && r.gy === 0 && CON_ESCALERA.includes(r.gx);
/** El compartimento que cambia de un tren a otro. */
const CAMBIA: [RoomType, string?][] = [[RoomType.CHALLENGE], [RoomType.EVENT, 'cafe'], [RoomType.CHOICE], [RoomType.GUN_VAN], [RoomType.SECRET]];

/**
 * Arma un tramo. Se cumplen las reglas del banco sin excepción: los especiales son callejones, al jefe solo se entra desde el
 * subjefe, nadie tiene más de tres salidas (la escalera cuenta), nunca hay cuatro en cuadro y la entrada da a una pelea.
 * El mismo código da el mismo tren; si hay alguien preso, su celda ocupa el compartimento que cambia.
 */
export function armaTramo(piso: number, seed?: string, preso?: Quien | null): GameMap {
  const azar = seed ? seededRandom(`${seed}:${piso}`) : Math.random, uno = <X,>(l: X[]) => l[Math.floor(azar() * l.length)], rooms = new Map<string, MapRoom>();
  const pone = (gx: number, gy: number, type: RoomType, doors: Dir[], con: Partial<MapRoom> = {}) => { const r: MapRoom = { gx, gy, type, doors, visited: false, cleared: false, generated: false, layout: [], distance: gx + Math.abs(gy), floorIndex: piso, keyUnlocked: false, ...con }; rooms.set(key(gx, gy), r); return r; };
  const mini = azar() < .6, a = uno([-1, 1]), b = uno([-1, 1]), c = uno([-1, 1]), [tipo, plantilla] = uno(CAMBIA);
  const fila = [RoomType.START, RoomType.COMBAT, RoomType.COMBAT, RoomType.COMBAT, mini ? RoomType.MINIBOSS : RoomType.COMBAT, RoomType.COMBAT, RoomType.COMBAT, RoomType.SUBBOSS, RoomType.BOSS];
  fila.forEach((t, x) => pone(x, 0, t, [...(x ? ['W' as const] : []), ...(x < VAGONES - 1 ? ['E' as const] : [])]));
  // El tercero y el cuarto compartimento van en vagones seguidos: por eso uno sube y el otro baja.
  const cuelga = (x: number, lado: number, t: RoomType, con?: Partial<MapRoom>) => { const d: Dir = lado < 0 ? 'N' : 'S'; rooms.get(key(x, 0))!.doors.push(d); return pone(x, lado, t, [OPPOSITE[d]], con); };
  cuelga(1, a, RoomType.ITEM); cuelga(3, b, RoomType.TREASURE); cuelga(4, -b, RoomType.SHOP);
  const ultimo = cuelga(6, c, preso ? RoomType.COMBAT : tipo, preso ? { preso } : plantilla ? { template: plantilla } : {});
  const pelea = (r: MapRoom) => (r.type === RoomType.COMBAT || r.type === RoomType.CHALLENGE) && !r.preso;
  reparte(piso, [...rooms.values()].filter(pelea), azar);
  if (ultimo.preso) ultimo.template = plantillaCelda(piso, ultimo, rooms, seed);
  for (const r of rooms.values()) {
    if (r.type === RoomType.MINIBOSS || r.type === RoomType.SUBBOSS) r.template = uno(Object.keys(DESPEJADOS[tramo(piso)])) + uno(VOLTEOS);
    else if (r.type === RoomType.TREASURE || r.type === RoomType.GUN_VAN) r.template = uno(Object.keys(planosDe(piso))) + uno(VOLTEOS);
    r.layout = generateRoomLayout(r, azar, r.template);
  }
  return { rooms, startKey: key(0, 0), itemRoomKey: key(1, a), bossKey: key(VAGONES - 1, 0), floorIndex: piso };
}
/** La distribución de la celda: de las que no han salido, una que no le ponga un mueble encima a la jaula. */
function plantillaCelda(piso: number, celda: MapRoom, rooms: Map<string, MapRoom>, seed?: string) {
  const azar = seed ? seededRandom(`${seed}:${piso}:celda`) : Math.random, ya = new Set([...rooms.values()].map(r => r.template?.split('/')[0])), ids = Object.keys(planosDe(piso)), todas = ids.flatMap(id => VOLTEOS.map(v => id + v)), libres = todas.filter(id => lugarLibre(id, celda.doors[0]));
  const nuevas = libres.filter(id => !ya.has(id.split('/')[0])), van = nuevas.length ? nuevas : libres.length ? libres : todas; return van[Math.floor(azar() * van.length)];
}
