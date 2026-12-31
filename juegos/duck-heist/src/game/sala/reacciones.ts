// La sala reacciona: baja la luz en la pelea, los tiros marcan la pared y los papeles se mueven al
// pasar. Todo vive del lado del dibujo: lee el juego, nunca lo cambia ni usa su azar.
import { RoomType, TILE_SIZE as T } from '../constants';
import type { MapRoom } from '../mapgen';
import type { GameEngine, RoomContent } from '../types';
import { azar } from './pincel';

export interface Marca { x: number; y: number; lado: 'N' | 'S' | 'W' | 'E'; forma: number }
export interface Papel { x: number; y: number; vx: number; vy: number; giro: number; forma: number }
export interface EstadoSala { pelea: number; marcas: Marca[]; papeles: Papel[] }

const MAX_MARCAS = 24, CUADROS_LUZ = 22;
const DE_PELEA = new Set<RoomType>([RoomType.COMBAT, RoomType.CHALLENGE, RoomType.MINIBOSS, RoomType.SUBBOSS, RoomType.BOSS]);
/** ¿Quedan enemigos por vencer en esta sala? */
export const enPelea = (r: MapRoom, c: RoomContent) => !r.cleared && DE_PELEA.has(r.type) || !!c.dangerEventActive;

interface Memoria extends EstadoSala { cuadro: number; tiros: Map<object, [number, number, number, number]>; px: number; py: number }
/** Cada sala recuerda lo suyo mientras dure el atraco. */
const salas = new WeakMap<number[][], Memoria>();

function nueva(layout: number[][], semilla: number): Memoria {
  const libres: [number, number][] = [];
  for (let y = 1; y < layout.length - 1; y++) for (let x = 1; x < layout[0].length - 1; x++) if (layout[y][x] === 0) libres.push([x, y]);
  const papeles = Array.from({ length: Math.min(libres.length, 8 + azar(semilla, 1) % 7) }, (_, i): Papel => {
    const [x, y] = libres[azar(semilla, i, 2) % libres.length], n = azar(x, y, semilla + i);
    return { x: x * T + 4 + n % 24, y: y * T + 4 + (n >>> 5) % 24, vx: 0, vy: 0, giro: n % 4, forma: (n >>> 8) % 3 };
  });
  return { pelea: 0, marcas: [], papeles, cuadro: -1, tiros: new Map(), px: -99, py: -99 };
}

export function reacciona(e: GameEngine): EstadoSala {
  const sala = e.map.rooms.get(e.currentKey)!, contenido = e.contents.get(e.currentKey), layout = sala.layout;
  let m = salas.get(layout); if (!m) salas.set(layout, m = nueva(layout, sala.gx * 31 + sala.gy * 17 + (e.map.floorIndex ?? 0) + 7));
  const quieto = !!e.settings.reduceMotion, meta = contenido && enPelea(sala, contenido) ? 1 : 0;
  if (m.cuadro === e.frame) return m;
  // Al entrar, la luz ya está como debe; solo cambia poco a poco mientras se mira.
  const llega = m.cuadro < 0 || e.frame < m.cuadro || e.frame - m.cuadro > 30; m.cuadro = e.frame;
  if (llega) { m.tiros.clear(); m.px = e.player.x; m.py = e.player.y; if (m.pelea !== 0 || !meta) m.pelea = meta; }
  m.pelea = quieto ? meta : Math.max(0, Math.min(1, m.pelea + Math.sign(meta - m.pelea) / CUADROS_LUZ)); if (Math.abs(m.pelea - meta) < .02) m.pelea = meta;

  // Un tiro que desaparece justo al llegar a la pared deja su marca.
  const W = layout[0].length * T, H = layout.length * T, vivos = new Set<object>(e.projectiles);
  for (const [tiro, [x, y, vx, vy]] of m.tiros) if (!vivos.has(tiro)) {
    const nx = x + vx * 1.5, ny = y + vy * 1.5, lado = ny < T + 2 ? 'N' : ny > H - T - 2 ? 'S' : nx < T + 2 ? 'W' : nx > W - T - 2 ? 'E' : null; if (!lado) continue;
    const n = azar(Math.round(x), Math.round(y), m.marcas.length), fx = Math.max(T + 3, Math.min(W - T - 3, x)), fy = Math.max(T + 3, Math.min(H - T - 3, y));
    m.marcas.push({ x: lado === 'W' ? T - 4 : lado === 'E' ? W - T + 3 : fx, y: lado === 'N' ? 12 + n % 14 : lado === 'S' ? H - T + 3 : fy, lado, forma: n % 3 }); if (m.marcas.length > MAX_MARCAS) m.marcas.shift();
  }
  m.tiros.clear(); for (const p of e.projectiles) m.tiros.set(p, [p.x, p.y, p.vx, p.vy]);

  if (quieto) return m;
  // Quien pasa cerca levanta los papeles hacia donde va.
  const px = e.player.x + 7, py = e.player.y + 14, dx = e.player.x - m.px, dy = e.player.y - m.py, brinco = Math.abs(dx) + Math.abs(dy) > 40; m.px = e.player.x; m.py = e.player.y;
  for (const p of m.papeles) {
    const ax = p.x - px, ay = p.y - py;
    if (!brinco && (dx || dy) && ax * ax + ay * ay < 196) { const lejos = Math.hypot(ax, ay) || 1; p.vx += dx * .22 + ax / lejos * .25; p.vy += dy * .22 + ay / lejos * .25; }
    if (!p.vx && !p.vy) continue;
    p.x = Math.max(T + 3, Math.min(W - T - 6, p.x + p.vx)); p.y = Math.max(T + 3, Math.min(H - T - 6, p.y + p.vy)); p.vx *= .88; p.vy *= .88; p.giro = (p.giro + Math.hypot(p.vx, p.vy) * .12) % 4;
    if (Math.abs(p.vx) + Math.abs(p.vy) < .05) p.vx = p.vy = 0;
  }
  return m;
}

/** Lo que hay tirado en cada piso: recibos, hojas, paja, migas, billetes y pétalos dorados. */
const PAPEL: [string, string][] = [['#f4f8ff', '#7f92bd'], ['#f2fbf8', '#5f8280'], ['#d9bd84', '#6b5232'], ['#f0c79a', '#7d4030'], ['#9fd6a4', '#3d5c57'], ['#e9c466', '#6b5a3a'], ['#f3e6c4', '#7a6238'], ['#f4e9d8', '#6a4a44'], ['#fffdf0', '#7fa294'], ['#c9c4dc', '#2f2b45']];
export function pintaPapeles(c: CanvasRenderingContext2D, e: EstadoSala, piso: number) {
  const [claro, sombra] = PAPEL[piso]; c.globalAlpha = .8;
  for (const p of e.papeles) {
    const x = Math.round(p.x), y = Math.round(p.y), acostado = Math.floor(p.giro) % 2 === 0, g = piso === 3 || piso === 5, w = g ? 2 : acostado ? 5 : 3, h = g ? 2 : piso === 2 ? 1 : acostado ? 3 : 5;
    c.fillStyle = sombra; c.fillRect(x + 1, y + 1, w, h); c.fillStyle = claro; c.fillRect(x, y, w, h);
    if (!g && piso !== 2) { c.fillStyle = sombra; if (acostado) c.fillRect(x + 1, y + 1, p.forma + 1, 1); else c.fillRect(x + 1, y + 1, 1, p.forma + 1); }
    else if (p.forma) { c.fillStyle = claro; c.fillRect(x + 3, y + p.forma, 1, 1); }
  }
  c.globalAlpha = 1;
}
export function pintaMarcas(c: CanvasRenderingContext2D, e: EstadoSala) {
  for (const m of e.marcas) {
    const x = Math.round(m.x), y = Math.round(m.y); c.fillStyle = '#1d1026'; c.fillRect(x - 1, y - 1, 3, 3); c.fillRect(x - 2 + m.forma, y - 2, 1, 1); c.fillRect(x + 2, y + m.forma, 1, 1); c.fillRect(x - m.forma, y + 2, 1, 1);
    c.fillStyle = '#fff3d8'; c.globalAlpha = .55; c.fillRect(x - 1, y - 2, 2, 1); c.fillRect(x - 2, y - 1, 1, 2); c.globalAlpha = 1;
  }
}
