// La celda: la sala donde tienen encerrado a un compañero, su jaula y lo que deja al salir.
import { CANVAS_WIDTH, DIR_VECTORS, DIRS, OPPOSITE, RoomType, TILE_SIZE as T, type Dir } from '../game/constants';
import { specialRoomLocked } from '../game/keyAccess';
import { generateRoomLayout, key, MAX_PUERTAS, type GameMap, type MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import type { GameEngine, RoomContent } from '../game/types';
import { acomoda, planosDe, VOLTEOS } from '../salas/planos';
import { compa, libera, type Quien } from './banda';

type Jaula = NonNullable<RoomContent['jaula']>;

// ---- la sala
/** A dónde se llega desde la entrada sin gastar una llave. */
function alAlcance(m: GameMap) {
  const visto = new Set([m.startKey]);
  for (const k of visto) { const s = m.rooms.get(k)!; for (const d of s.doors) { const o = key(s.gx + DIR_VECTORS[d].x, s.gy + DIR_VECTORS[d].y), r = m.rooms.get(o); if (r && r.type !== RoomType.SECRET && !specialRoomLocked(r)) visto.add(o); } }
  return visto;
}
/** Dónde cabe: pegada a una sola pelea común a la que se llega sin llaves. Nunca junto a la entrada, a otro cuarto especial ni a la ruta del jefe. */
export function lugaresDeCelda(m: GameMap) {
  const hay = (x: number, y: number) => m.rooms.has(key(x, y)), se = alAlcance(m);
  return [...m.rooms].filter(([k, r]) => r.type === RoomType.COMBAT && se.has(k) && r.doors.length < MAX_PUERTAS).flatMap(([, r]) => DIRS.map(d => ({ r, d, x: r.gx + DIR_VECTORS[d].x, y: r.gy + DIR_VECTORS[d].y })))
    .filter(q => !hay(q.x, q.y) && Math.abs(q.x) + Math.abs(q.y) > 1 && DIRS.filter(d => hay(q.x + DIR_VECTORS[d].x, q.y + DIR_VECTORS[d].y)).length === 1);
}
/**
 * Agrega la celda a un piso ya terminado: un callejón pegado a una sola sala de pelea a la que se llega sin llaves.
 * Usa su propio azar y no toca nada más que la puerta: el mismo código da el mismo banco a quien ya liberó a alguien y a quien no.
 */
export function ponCelda(m: GameMap, preso: Quien, seed?: string): void {
  const azar = seed ? seededRandom(`${seed}:${m.floorIndex}:celda`) : Math.random, uno = <X,>(l: X[]) => l[Math.floor(azar() * l.length)], lugares = lugaresDeCelda(m); if (!lugares.length) return;
  // De preferencia sin hacer más grande el plano del piso.
  const todas = [...m.rooms.values()], xs = todas.map(r => r.gx), ys = todas.map(r => r.gy), caben = lugares.filter(q => q.x >= Math.min(...xs) && q.x <= Math.max(...xs) && q.y >= Math.min(...ys) && q.y <= Math.max(...ys));
  const { r: mama, d, x, y } = uno(caben.length ? caben : lugares), base = (r?: MapRoom) => r?.template?.split('/')[0];
  const celda: MapRoom = { gx: x, gy: y, type: RoomType.COMBAT, doors: [OPPOSITE[d]], visited: false, cleared: false, generated: false, layout: [], distance: mama.distance + 1, floorIndex: m.floorIndex, preso, keyUnlocked: false };
  // Una de las salas del piso que menos hayan salido, sin muebles encima de la jaula en ninguna pantalla.
  const veces = (id: string) => todas.filter(r => base(r) === id).length, ids = Object.keys(planosDe(m.floorIndex)).filter(id => id !== base(mama)), opciones = ids.flatMap(id => VOLTEOS.map(v => id + v)), libres = opciones.filter(id => !estorba(id, OPPOSITE[d])), van = libres.length ? libres : opciones, menos = Math.min(...van.map(id => veces(id.split('/')[0])));
  celda.template = uno(van.filter(id => veces(id.split('/')[0]) === menos)); celda.layout = generateRoomLayout(celda, azar, celda.template);
  mama.doors.push(d); m.rooms.set(key(x, y), celda);
}
/** ¿Cabe la jaula con esa distribución, sin muebles encima en ninguna pantalla? */
export const lugarLibre = (id: string, puerta: Dir) => !estorba(id, puerta);
const estorba = (id: string, puerta: Dir) => [15, 17, 19, 21, 23, 25, 29, 33, 41].some(ancho => { const q = cuerpoJaula(sitio(puerta, ancho * T)); return acomoda(id, ancho).some(f => f.x * T < q.x + q.w && f.x * T + T > q.x && f.y * T < q.y + q.h + 4 && f.y * T + T > q.y - 8); });

// ---- la jaula
/** Al fondo, frente a la puerta: el pasillo de puerta a puerta siempre está libre. El punto es el centro de su base. */
const sitio = (puerta: Dir, ancho: number) => puerta === 'N' ? { x: ancho / 2, y: 317 } : puerta === 'S' ? { x: ancho / 2, y: 62 } : { x: puerta === 'W' ? ancho - T - 26 : T + 26, y: 188 };
export const sitioJaula = (r: MapRoom) => sitio(r.doors[0], CANVAS_WIDTH);
/** Lo que no se puede atravesar. */
export const cuerpoJaula = (j: { x: number; y: number }) => ({ x: j.x - 23, y: j.y - 46, w: 46, h: 48 });
export const ALCANCE_JAULA = 46;
/** Qué tan lejos está el pollito del centro de la jaula. */
export const lejosDeJaula = (p: { x: number; y: number }, j: { x: number; y: number }) => Math.hypot(p.x + 7 - j.x, p.y + 8 - j.y + 22);

/** La jaula de una sala. Con lo que venga de un guardado se queda solo con si ya estaba abierta. */
export function jaulaDe(r: MapRoom, raw?: unknown): Jaula | undefined {
  if (!r.preso || compa(r.preso).piso === null) return undefined;
  const abierta = Number((raw as { abierta?: unknown } | null | undefined)?.abierta);
  return { ...sitioJaula(r), quien: r.preso, abierta: abierta > 0 ? Math.floor(abierta) : 0 };
}

// ---- el rescate
/** Cuadros que tarda en festejar y tomar camino. */
export const DESPEDIDA = 110;
/** Lo que deja cada quien al salir, y cómo lo dice el aviso. */
export const REGALO: Record<Quien, { deja?: 'baguette' | 'torta' | 'bank_key'; dice: string }> = {
  pollito: { dice: '' }, radio: { dice: 'Te marcó el mapa del piso.' }, bolillo: { deja: 'baguette', dice: 'Te dejó una baguette.' }, tupper: { deja: 'torta', dice: 'Te dejó un pastel gigante.' }, ganzua: { deja: 'bank_key', dice: 'Te dejó una llave.' },
};
/** Abre la jaula de esta sala. Quien estaba adentro queda libre y guardado en ese momento. Nulo si no hay nada que abrir. */
export function abreJaula(e: GameEngine): Jaula | null {
  const r = e.map.rooms.get(e.currentKey), c = e.contents.get(e.currentKey), j = c?.jaula; if (!r?.cleared || !c || !j || j.abierta) return null;
  j.abierta = 1; libera(e, j.quien); (e.run.liberados ??= []).push(j.quien);
  if (REGALO[j.quien].deja) { const v = DIR_VECTORS[r.doors[0]]; c.pickups.push({ x: j.x + v.x * 62, y: j.y - 13 + v.y * 52, type: REGALO[j.quien].deja!, value: 1, lifetime: 99999, collectDelay: DESPEDIDA - 20 }); }
  else for (const q of e.map.rooms.values()) if (q.type !== RoomType.SECRET) q.revealed = true;
  return j;
}
