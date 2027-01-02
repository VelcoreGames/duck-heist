// Un piso de la sucursal: corto y siempre distinto. Un camino de peleas que termina en el subjefe y el jefe, otra pelea de ramal
// y cuatro cuartos de una sola puerta. Cumple las mismas reglas que el banco.
import { DIR_VECTORS, DIRS, OPPOSITE, RoomType, type Dir } from '../game/constants';
import { generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import { planosDe, reparte, VOLTEOS } from '../salas/planos';

/** Lo más lejos que llega una sala de la entrada, para que el mapa quepa en la pantalla. */
const LEJOS = 4, PUERTAS = 3;
/** El cuarto que cambia de una sucursal a otra. */
const CAMBIA: [RoomType, string?][] = [[RoomType.CHALLENGE], [RoomType.EVENT, 'cafe'], [RoomType.CHOICE], [RoomType.GUN_VAN], [RoomType.SECRET]];

/** El mismo código da la misma sucursal. Si en un intento no cupo todo, se arma otro. */
export function armaSucursal(piso: number, seed?: string): GameMap { for (let n = 0; ; n++) { const m = intento(piso, seed ? seededRandom(`${seed}:${piso}${n ? ':' + n : ''}`) : Math.random); if (m) return m; } }

function intento(piso: number, azar: () => number): GameMap | null {
  const uno = <X,>(l: readonly X[]) => l[Math.floor(azar() * l.length)], rooms = new Map<string, MapRoom>();
  const pone = (gx: number, gy: number, type: RoomType, distance: number): MapRoom => { const r: MapRoom = { gx, gy, type, doors: [], visited: false, cleared: false, generated: false, layout: [], distance, floorIndex: piso, keyUnlocked: false }; rooms.set(key(gx, gy), r); return r; };
  const junto = (x: number, y: number) => DIRS.filter(d => rooms.has(key(x + DIR_VECTORS[d].x, y + DIR_VECTORS[d].y)));
  /** Cuelga un cuarto de `de`, donde no toque a nadie más. Nunca deja cuatro en cuadro. */
  const cuelga = (de: MapRoom, type: RoomType): MapRoom | null => {
    const hay = DIRS.filter(d => { const x = de.gx + DIR_VECTORS[d].x, y = de.gy + DIR_VECTORS[d].y; return !rooms.has(key(x, y)) && Math.abs(x) <= LEJOS && Math.abs(y) <= LEJOS && junto(x, y).length === 1; });
    if (!hay.length || de.type !== RoomType.START && de.doors.length >= PUERTAS) return null;
    const d: Dir = uno(hay), r = pone(de.gx + DIR_VECTORS[d].x, de.gy + DIR_VECTORS[d].y, type, de.distance + 1); de.doors.push(d); r.doors.push(OPPOSITE[d]); return r;
  };
  const inicio = pone(0, 0, RoomType.START, 0); let va: MapRoom | null = inicio; const peleas: MapRoom[] = [];
  for (let i = 0; i < 4; i++) { va = cuelga(va, RoomType.COMBAT); if (!va) return null; peleas.push(va); }
  const sub = cuelga(va, RoomType.SUBBOSS), jefe = sub && cuelga(sub, RoomType.BOSS); if (!jefe) return null;
  const ramal = cuelga(uno([inicio, ...peleas.slice(0, 3)]), RoomType.COMBAT); if (!ramal) return null; peleas.push(ramal);
  const [tipo, plantilla] = uno(CAMBIA); let objeto: MapRoom | null = null;
  for (const t of [RoomType.ITEM, RoomType.SHOP, RoomType.TREASURE, tipo]) {
    let r: MapRoom | null = null; for (let n = 0; n < 12 && !r; n++) r = cuelga(uno(peleas), t);
    if (!r) return null; if (t === RoomType.ITEM) objeto = r; if (t === tipo && plantilla) r.template = plantilla;
  }
  reparte(piso, [...rooms.values()].filter(r => r.type === RoomType.COMBAT || r.type === RoomType.CHALLENGE), azar);
  for (const r of rooms.values()) {
    if (r.type === RoomType.TREASURE || r.type === RoomType.GUN_VAN) r.template = uno(Object.keys(planosDe(piso))) + uno(VOLTEOS);
    r.layout = generateRoomLayout(r, azar, r.template);
  }
  return { rooms, startKey: key(0, 0), itemRoomKey: key(objeto!.gx, objeto!.gy), bossKey: key(jefe.gx, jefe.gy), floorIndex: piso };
}
