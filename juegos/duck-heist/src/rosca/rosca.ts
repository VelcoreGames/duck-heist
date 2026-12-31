// La Rosca de Reyes: ocho rebanadas escondidas en los muebles del atraco. Lo que lleva cada atraco va en `run.rosca` y lo de cada sala en su
// contenido, así que se guarda y se manda con lo demás. Sin `run.rosca` nada de esto existe: Diario, Sin fin y los guardados de antes.
// El sorteo tira su propio dado con el código del atraco: el de las salas, los guardias y los premios no se entera.
import { DOOR_TILE, OBSTACLE_BASE as BASE, OBSTACLES_PER_FLOOR as POR, ROOM_HEIGHT as H, ROOM_WIDTH as W, RoomType, TILE_SIZE as T } from '../game/constants';
import type { GameMap, MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import type { GameEngine, RoomContent } from '../game/types';
import { obstacleMaxHp } from '../game/worldProps';
import { esTren, NIVEL_TECHO } from '../tren/tren';

export const REBANADAS = 8;
/** Cuántas por piso del banco. En el tren son dos por tramo. */
const POR_PISO = [2, 2, 1, 1, 1, 1], POR_TRAMO = 2;
/** Lo que da una rebanada cuando ya estás completo. */
export const MIGAJAS = 10;
/** Desde qué tan lejos la sacas del mueble y desde qué tan lejos la levantas del piso. */
export const ALCANCE_MUEBLE = 38, ALCANCE_PISO = 17;
/** Cuadros que tarda en caer del mueble. */
export const CAE = 20;

export interface Rosca {
  /** Rebanadas que han salido en este atraco, de ocho. */ van: number;
}
/** La rebanada de una sala. `(x, y)` es el centro de su mueble o el punto del piso donde quedó. */
export interface Rebanada {
  x: number; y: number;
  /** `mueble`: sigue escondida. `espera`: la sala no tenía dónde y sale al ganar la pelea. `piso`: ya se puede levantar. */
  en: 'mueble' | 'espera' | 'piso';
  /** Cuadros que lleva en el piso. */ cae?: number;
}
export const nuevaRosca = (): Rosca => ({ van: 0 });

const cuantas = (piso: number) => esTren(piso) ? POR_TRAMO : POR_PISO[piso] ?? 0;
const sirve = (r: MapRoom) => r.type === RoomType.COMBAT && !r.preso && r.piso === undefined;
/** Las salas de ese piso que esconden una rebanada. Mismo código, mismas salas, en cualquier pantalla. */
export function salasConRosca(m: GameMap, codigo: string): string[] {
  const dado = seededRandom(`${codigo}:rosca:${m.floorIndex}`), hay = [...m.rooms].filter(([, r]) => sirve(r)).map(([k]) => k).sort(), van: string[] = [];
  while (van.length < cuantas(m.floorIndex) && hay.length) van.push(hay.splice(Math.floor(dado() * hay.length), 1)[0]);
  return van;
}

const piso = (l: number[][], x: number, y: number) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && l[y]?.[x] === 0;
/** Las casillas de piso a las que se llega caminando desde una puerta. */
export function seLlega(r: MapRoom): Set<number> {
  const va = new Set<number>(), cola = r.doors.slice(0, 1).map(d => [Math.max(1, Math.min(W - 2, DOOR_TILE[d].x)), Math.max(1, Math.min(H - 2, DOOR_TILE[d].y))]);
  while (cola.length) { const [x, y] = cola.pop()!, k = y * W + x; if (!piso(r.layout, x, y) || va.has(k)) continue; va.add(k); cola.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return va;
}
const centro = (q: number) => q * T + T / 2;
/** El punto de piso libre más cercano, de los que se alcanzan. */
export function libreCerca(r: MapRoom, x: number, y: number) {
  const l = [...seLlega(r)].map(k => ({ x: centro(k % W), y: centro(Math.floor(k / W)) })).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return l[0] ?? { x, y };
}
const muebleEn = (r: MapRoom, q: { x: number; y: number }) => (r.layout[Math.floor(q.y / T)]?.[Math.floor(q.x / T)] ?? 0) >= BASE;
/** Las chimeneas del techo cubren del puente: no se le pide a nadie romperlas. */
const CHIMENEA = NIVEL_TECHO * POR + 5, DURO = 30;

/** Al armar una sala: si le toca rebanada, la esconde en un mueble que se rompa y al que se pueda llegar. */
export function escondeRebanada(e: GameEngine, k: string, r: MapRoom, c: RoomContent) {
  if (!e.run.rosca || !sirve(r) || !salasConRosca(e.map, e.run.seed).includes(k)) return;
  const dado = seededRandom(`${e.run.seed}:rosca:${e.map.floorIndex}:${k}`), llega = seLlega(r), hay: { x: number; y: number; vida: number }[] = [];
  r.layout.forEach((f, y) => f.forEach((t, x) => { if (t >= BASE && t - BASE !== CHIMENEA && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => llega.has((y + b) * W + x + a))) hay.push({ x: centro(x), y: centro(y), vida: obstacleMaxHp(t - BASE) }); }));
  const faciles = hay.filter(q => q.vida <= DURO), l = faciles.length ? faciles : hay, q = l[Math.floor(dado() * l.length)];
  c.rebanada = q ? { x: q.x, y: q.y, en: 'mueble' } : { x: centro(W >> 1), y: centro(H >> 1), en: 'espera' };
}
/** ¿Esa sala se quedó con su rebanada sin sacar? */
export const quedaRebanada = (e: GameEngine, k: string) => !!e.map.rooms.get(k)?.visited && !!e.contents.get(k)?.rebanada;

/** Lo que el motor le presta. `usa`: apretaron Usar y ya se gastó. */
export interface ManosRosca { usa: () => boolean; cura: (n: number) => void; suena: (que: 'sale' | 'come') => void; chispas: (x: number, y: number, color: string, n: number) => void }
/** Un cuadro de la rosca en la sala donde estás. */
export function pasoRosca(e: GameEngine, r: MapRoom, c: RoomContent, m: ManosRosca) {
  if (!e.run.rosca) return; const p = e.player, x = p.x + 7, y = p.y + 8, q = c.rebanada; if (!q) return;
  if (q.en === 'mueble' && !muebleEn(r, q) || q.en === 'espera' && r.cleared) {
    // Rompieron su mueble, o se ganó la pelea en una sala sin muebles.
    Object.assign(q, seLlega(r).has(Math.floor(q.y / T) * W + Math.floor(q.x / T)) ? {} : libreCerca(r, q.x, q.y), { en: 'piso', cae: 0 }); m.suena('sale'); m.chispas(q.x, q.y, '#fff6e2', 10);
  }
  if (q.en === 'piso') { q.cae = Math.min(999, (q.cae ?? 0) + 1); if (p.hp > 0 && q.cae > CAE && Math.hypot(x - q.x, y - q.y) < ALCANCE_PISO) tomaRebanada(e, c, m); }
  else if (q.en === 'mueble' && r.cleared && p.hp > 0 && Math.hypot(x - q.x, y - q.y) < ALCANCE_MUEBLE && m.usa()) tomaRebanada(e, c, m);
}
/** Se la come: un corazón, o migajas si ya estaba completo. */
export function tomaRebanada(e: GameEngine, c: RoomContent, m: ManosRosca) {
  const s = e.run.rosca, q = c.rebanada; if (!s || !q) return; const p = e.player, lleno = p.hp >= p.maxHp; delete c.rebanada; s.van++;
  if (lleno) { p.crumbs += MIGAJAS; e.stats.breadStolen += MIGAJAS; } else m.cura(1);
  e.toast = `REBANADA ${s.van}${lleno ? ' · LLENO' : ''}`; e.toastTimer = 120; m.suena('come'); m.chispas(q.x, q.y - 6, '#ffd58a', 12);
}
