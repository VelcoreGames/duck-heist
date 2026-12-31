// La salida del tren: con la Masa Madre en la espalda se regresa de la máquina a la cola por cuatro techos, y en el furgón se suelta el vagón.
// El reloj, las burbujas y los que llegan al final son los mismos de la fuga del banco (src/atraco/fuga.ts); aquí va lo que cambia.
import { AJUSTE, REGLA } from '../sebusca/sebusca';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DOOR_TILE, RoomType, TILE_DOOR, TILE_SIZE as T } from '../game/constants';
import { generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import type { DifficultyMode, GameEngine, RoomContent } from '../game/types';
import { planosDe, VOLTEOS } from '../salas/planos';
import { JALA, segundosDe, TROZOS, type Fuga } from '../atraco/fuga';
import { TECHOS } from './planos';
import { esTren, TREN } from './tren';

export { JALA };
/** Cuántos techos hay entre la máquina y el furgón. */
export const TECHOS_DE_SALIDA = 4;
/** Lo que paga cada mitad: al tomar la Masa Madre y al soltar el vagón. */
export const MITAD_TREN = 30;
/** El enganche está en la punta del furgón que da al resto del tren. */
export const ENGANCHE = { x: CANVAS_WIDTH - T * 1.5, y: DOOR_TILE.E.y * T + 16 }, ALCANCE_ENGANCHE = 46;

/** La Masa Madre va en la repisa junto a la caldera. Si no hay caldera, donde iría. */
export const lugarMasa = (c: RoomContent) => { const k = c.acto?.caldera ?? { x: CANVAS_WIDTH - T - 70 }; return { x: k.x - 44, y: CANVAS_HEIGHT / 2 - 4, luz: 0 }; };

/** Cinco salas en fila: el furgón y los techos de los cuatro tramos, de la cola a la máquina. El mismo código da la misma salida. */
export function mapaSalida(semilla: string): GameMap {
  const azar = seededRandom(`${semilla}:salida`), uno = <X,>(l: readonly X[]) => l[Math.floor(azar() * l.length)], rooms = new Map<string, MapRoom>(), ids = Object.keys(TECHOS);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  for (let i = 0; i <= TECHOS_DE_SALIDA; i++) {
    const piso = TREN + Math.max(0, i - 1), r: MapRoom = { gx: i, gy: 0, type: RoomType.COMBAT, doors: ['W', 'E'], visited: false, cleared: true, generated: false, layout: [], distance: TECHOS_DE_SALIDA - i, floorIndex: piso, piso, revealed: true, ...(i ? { techo: true } : {}) };
    r.template = (i ? ids[(i - 1) % ids.length] : uno(Object.keys(planosDe(TREN)))) + uno(VOLTEOS); r.layout = generateRoomLayout(r, azar, r.template);
    for (const d of r.doors) r.layout[DOOR_TILE[d].y][DOOR_TILE[d].x] = TILE_DOOR; rooms.set(key(i, 0), r);
  }
  return { rooms, startKey: key(TECHOS_DE_SALIDA, 0), itemRoomKey: key(TECHOS_DE_SALIDA, 0), bossKey: key(TECHOS_DE_SALIDA, 0), floorIndex: TREN + 3 };
}
/** ¿Esta sala es de la salida del tren? Las de la fuga del banco también llevan `piso`. */
export const deSalida = (r: Pick<MapRoom, 'piso'>) => r.piso !== undefined && esTren(r.piso);
export const esFurgon = (r: MapRoom) => deSalida(r) && r.gx === 0;
/** La puerta de la máquina quedó cerrada atrás de ti, y en el furgón ya no hay para dónde: solo el enganche. */
export const cerradaEnSalida = (r: MapRoom, d: 'N' | 'S' | 'E' | 'W') => r.gx === 0 || d === 'E' && r.gx === TECHOS_DE_SALIDA;

/** Apretar y mantener: con el teclado, la tecla; con el control o el dedo, el botón. */
export const sostiene = (e: GameEngine) => e.lastInput === 'gamepad' ? !!e.pad.usa : !!e.keys[e.bindings.interact];
export const alEnganche = (p: { x: number; y: number; hp: number }) => p.hp > 0 && Math.hypot(p.x + 7 - ENGANCHE.x, p.y + 8 - ENGANCHE.y) < ALCANCE_ENGANCHE;
/** ¿El pollito de este aparato está jalando el enganche? */
export const jalando = (e: GameEngine, r: MapRoom) => !!e.fuga && !e.fuga.fuera && esFurgon(r) && !e.transition.active && alEnganche(e.player) && sostiene(e);
/** Un cuadro con `cuantos` jalando a la vez: entre dos tardan la mitad. Verdadero cuando el vagón queda suelto. Lo que se avanzó no se pierde. */
export function jala(f: Fuga, cuantos: number, suena: () => void): boolean {
  if (!cuantos) return false; const antes = f.jala; f.jala = Math.min(JALA, antes + cuantos); if (Math.floor(antes / 30) !== Math.floor(f.jala / 30) || !antes) suena(); return f.jala >= JALA;
}

// ---- cómo se dice
export const selloMasa = (n: number) => n >= TROZOS ? 'Masa esponjada' : n > 0 ? 'Masa bajada' : 'Puro engrudo';
const TECHOS_FALTAN = ['Suelta el enganche', 'Falta un techo', 'Faltan dos techos', 'Faltan tres techos', 'Faltan cuatro techos'];
export const dichoTechos = (faltan: number) => TECHOS_FALTAN[Math.max(0, Math.min(TECHOS_FALTAN.length - 1, faltan))];
export function dichoSalida(f: Fuga): string {
  const s = segundosDe(f), como = f.trozos >= TROZOS ? 'la masa esponjada' : f.trozos > 0 ? 'la masa bajada' : 'puro engrudo';
  return s > 0 ? `Soltaste el vagón con ${s} ${s === 1 ? 'segundo' : 'segundos'} de sobra y ${como}.` : `Soltaste el vagón cuando ya venían por ti, con ${como}.`;
}
export const TARJETA_MASA = (d: DifficultyMode, nivel = 0) => `Al tomarla, el tren va sin frenos. Tienes ${nivel >= REGLA.reloj ? `${AJUSTE.reloj} segundos` : d === 'easy' ? 'dos minutos' : 'minuto y medio'} para llegar a la cola y soltar el vagón.`;
