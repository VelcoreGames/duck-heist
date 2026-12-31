// La fuga: al levantar el Pan Dorado se cierra el banco y hay que atravesar cinco pisos, del 5 al 1, antes de que acabe el reloj.
// Aquí van la ruta, la gente, el reloj y los trozos del pan; el motor pone los pagos y el guardado.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIR_VECTORS, DOOR_TILE, ROOM_HEIGHT, ROOM_WIDTH, RoomType, TILE_DOOR, type Dir } from '../game/constants';
import { freeTiles, generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import { gameRandom } from '../game/random';
import type { DifficultyMode, GameEngine, RoomContent } from '../game/types';
import { AJUSTE, REGLA } from '../sebusca/sebusca';
import { cerca, type Pon } from './alerta';
import { armaPelea } from './guardias';
import { cerradaEnSalida, deSalida, esFurgon } from '../tren/salida';

/** `tiempo` son los cuadros que quedan; de cero para abajo, los que lleva vencido. `ola` cuenta las parejas que ya entraron. */
export interface Fuga { tiempo: number; total: number; trozos: number; pagado: boolean; ola: number; /** Solo en el tren: cuánto lleva jalado el enganche, hasta JALA. */ jala: number; /** Ya salió a la calle. */ fuera?: boolean }
export const SALAS = 5, TROZOS = 5, TOPE_GUARDIAS = 14;
/** Los cuadros que hay que jalar para soltar el vagón: tres segundos. */
export const JALA = 180;
/** Cuadros entre pareja y pareja cuando se acaba el tiempo. */
export const CADA_OLA = 300;
/** Lo que paga cada mitad: al levantar el pan y al llegar a la calle. */
export const MITAD = 50;
/** Los guardias de la ruta pegan como los del piso 5, aunque la sala sea del piso 1. */
export const DUREZA = 4;
const segundos = (d: DifficultyMode, nivel: number) => nivel >= REGLA.reloj ? AJUSTE.reloj : d === 'easy' ? 120 : 90;

export const nuevaFuga = (d: DifficultyMode, nivel = 0): Fuga => ({ tiempo: segundos(d, nivel) * 60, total: segundos(d, nivel) * 60, trozos: TROZOS, pagado: false, ola: 0, jala: 0 });
/** Lo que venga de un guardado, dentro de lo posible. */
export function sanaFuga(q: unknown, d: DifficultyMode, nivel = 0): Fuga | null {
  if (!q || typeof q !== 'object') return null; const f = q as Partial<Fuga>, base = nuevaFuga(d, nivel), n = (v: unknown, si: number) => Number.isFinite(v) ? Number(v) : si;
  return { tiempo: Math.min(base.total, n(f.tiempo, base.tiempo)), total: base.total, trozos: Math.max(0, Math.min(TROZOS, Math.round(n(f.trozos, TROZOS)))), pagado: f.pagado === true, ola: Math.max(0, n(f.ola, 0)), jala: Math.max(0, Math.min(JALA - 1, Math.round(n(f.jala, 0)))) };
}

/** Bóveda, Panadería, Bodega, Oficinas y Vestíbulo, de izquierda a derecha. */
export function mapaFuga(): GameMap {
  const rooms = new Map<string, MapRoom>();
  for (let i = 0; i < SALAS; i++) {
    const piso = SALAS - 1 - i, r: MapRoom = { gx: i, gy: 0, type: RoomType.COMBAT, doors: ['W', 'E'], visited: false, cleared: true, generated: false, layout: [], distance: i, floorIndex: piso, piso, revealed: true };
    r.layout = generateRoomLayout(r, gameRandom); for (const d of r.doors) r.layout[DOOR_TILE[d].y][DOOR_TILE[d].x] = TILE_DOOR; rooms.set(key(i, 0), r);
  }
  return { rooms, startKey: key(0, 0), itemRoomKey: key(0, 0), bossKey: key(0, 0), floorIndex: SALAS - 1 };
}
/** Llena una sala de la ruta: la gente de su piso, lejos de por donde entras. En los pisos de arriba, que son más blandos, hay más. */
export function llenaSala(r: MapRoom, c: RoomContent, pon: Pon) {
  Object.assign(c, { dangerEventStarted: true, dangerEventDone: true, ronda: true, clearAge: 60 });
  const piso = r.piso!, lugares = freeTiles(r.layout, 2).filter(t => lejosDeEntrar(r, t.x) && t.y < ROOM_HEIGHT - 2), van = armaPelea(piso, piso < 2 ? 2 : 1, false, l => l[Math.floor(gameRandom() * l.length)]);
  // En el tren hay menos: arriba la mitad, y en el furgón los que caben.
  if (deSalida(r)) van.length = Math.min(van.length, r.techo ? Math.max(3, Math.ceil(van.length / 2)) : 5);
  for (const t of van) { const l = lugares.pop(); if (l) pon(t, l.x, l.y); }
}
/** Nadie espera junto a la puerta por donde entras: en el banco es la izquierda y en el tren, que se recorre de regreso, la derecha. */
export const lejosDeEntrar = (r: MapRoom, x: number) => deSalida(r) ? x <= ROOM_WIDTH - 7 : x >= 6;
/** La puerta de la calle es la única sin sala del otro lado que se puede cruzar; la de atrás de la primera sala está cerrada. */
export const alaCalle = (e: GameEngine, r: MapRoom, d: Dir) => !!e.fuga && r.piso === 0 && d === 'E';
export const tapiada = (e: GameEngine, r: MapRoom, d: Dir) => deSalida(r) ? cerradaEnSalida(r, d) : r.piso !== undefined && !alaCalle(e, r, d) && !e.map.rooms.has(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y));

/** El pedestal del pan va al centro, un poco arriba. */
export const PAN_Y = CANVAS_HEIGHT / 2 - 40;
/** Dónde va el pedestal: al centro del salón, o abajo si ahí ya está el premio de un atraco guardado. */
export const lugarPan = (c: RoomContent) => ({ x: CANVAS_WIDTH / 2, y: c.pedestal || c.choices?.some(p => !p.taken) ? CANVAS_HEIGHT - 84 : PAN_Y, luz: 0 });
/** Y más abajo, el premio del jefe. */
export const PREMIO_Y = CANVAS_HEIGHT - 104;
export const ALCANCE_PAN = 40;

/** Un cuadro de fuga. `avisa` suena: a los treinta y diez segundos, cada segundo del final y con cada pareja. */
export function pasoFuga(e: GameEngine, r: MapRoom, c: RoomContent, pon: Pon, avisa: (que: 'sirena' | 'tic') => void) {
  const f = e.fuga; if (!f || f.fuera || r.piso === undefined) return;
  f.tiempo--; if (f.tiempo === 1800 || f.tiempo === 0) avisa('sirena'); else if (f.tiempo > 0 && f.tiempo <= 600 && f.tiempo % 60 === 0) avisa('tic');
  if (f.tiempo > 0 || -f.tiempo < f.ola * CADA_OLA) return;
  f.ola = Math.floor(-f.tiempo / CADA_OLA) + 1; if (c.enemies.length + 2 > TOPE_GUARDIAS) return;
  // Vienen por donde venías. En el furgón, que ya no tiene atrás, entran por la cola.
  for (const [i, t] of cerca(e, r, { x: deSalida(r) && !esFurgon(r) ? ROOM_WIDTH - 2 : 1, y: DOOR_TILE.W.y }, 2).entries()) pon(PERSIGUEN[(f.ola + i) % PERSIGUEN.length], t.x, t.y); if (f.tiempo) avisa('sirena');
}
const PERSIGUEN = ['policia_rapido', 'policia_pato', 'policia_escopeta', 'policia_rapido', 'policia_porra'];

export const selloPan = (n: number) => n >= TROZOS ? 'Pan entero' : n > 0 ? 'Pan mordido' : 'Puras migajas';
const PISOS = ['La calle está enfrente', 'Falta un piso', 'Faltan dos pisos', 'Faltan tres pisos', 'Faltan cuatro pisos'];
export const dichoPisos = (faltan: number) => PISOS[Math.max(0, Math.min(PISOS.length - 1, faltan))];
export const segundosDe = (f: Fuga) => Math.max(0, Math.ceil(f.tiempo / 60));
export function dichoCalle(f: Fuga): string {
  const s = segundosDe(f), con = f.trozos >= TROZOS ? 'el pan entero' : f.trozos > 0 ? 'el pan mordido' : 'puras migajas';
  return s > 0 ? `Saliste con ${s} ${s === 1 ? 'segundo' : 'segundos'} de sobra y ${con}.` : `Saliste cuando ya venían por ti, con ${con}.`;
}
export const TARJETA_PAN = (d: DifficultyMode, nivel = 0) => `Al levantarlo se cierra el banco. Tienes ${nivel >= REGLA.reloj ? `${AJUSTE.reloj} segundos` : d === 'easy' ? 'dos minutos' : 'minuto y medio'} para salir con él.`;
/** Ancho del salón que se ve, para quien pinta. */
export const SALIDA = { x: (ROOM_WIDTH - 1) * 32 + 16, y: DOOR_TILE.E.y * 32 + 16 };
