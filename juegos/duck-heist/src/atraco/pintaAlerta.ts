// Lo que la alerta dibuja en la sala: el radio de la paloma, la puerta por donde vienen los refuerzos,
// las dudas de los guardias y el sobre del soborno. Todo a un pixel de arte por pixel de sala.
import { DOOR_TILE, TILE_SIZE, type Dir } from '../game/constants';
import type { Enemy } from '../game/types';
import { coronilla } from '../guardias/medida';
import { TIEMPO_RADIO } from './radio';

const TINTA = '#3a1d1a', ORO = '#ffc23a', ROJO = '#c8324a', CREMA = '#fff3d8';
type Pincel = CanvasRenderingContext2D;
const caja = (c: Pincel, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

/** Radio de mano de 6 × 9 con su antena; las ondas salen mientras `f` avanza. */
export function pintaRadio(c: Pincel, x: number, y: number, f: number) {
  caja(c, TINTA, x + 4, y - 5, 1, 5); caja(c, ROJO, x + 4, y - 6, 1, 1);
  caja(c, TINTA, x, y - 1, 7, 10); caja(c, '#5f86cf', x + 1, y, 5, 8); caja(c, CREMA, x + 2, y + 1, 3, 2); for (const [i, j] of [[2, 4], [4, 4], [2, 6], [4, 6]]) caja(c, TINTA, x + i, y + j, 1, 1);
  const n = Math.floor(f / 9) % 3; for (let i = 0; i <= n; i++) { const r = 3 + i * 3; caja(c, ORO, x + 4 + r, y - 5 - i, 1, 3 + i * 2); }
}
/** La paloma llamando: el radio en el ala y la barra que se llena sobre su cabeza. */
export function pintaLlamada(c: Pincel, q: Enemy, f: number) {
  if (!q.radio) return; const p = Math.min(1, q.radio / TIEMPO_RADIO), w = 24, x = q.x + q.size / 2 - w / 2, y = coronilla(q) - 12, prisa = p > .7 && Math.floor(f / 6) % 2;
  pintaRadio(c, q.x + q.size / 2 + 11, coronilla(q) + 12, f); caja(c, TINTA, x - 1, y - 1, w + 2, 6); caja(c, '#5b2130', x, y, w, 4); caja(c, prisa ? CREMA : p > .7 ? ROJO : ORO, x, y, Math.round(w * p), 4);
}
/** Mientras no se dan cuenta, cada guardia lleva una duda; al final, el susto. */
export function pintaDudas(c: Pincel, q: Enemy, quedan: number) {
  const x = Math.round(q.x + q.size / 2), y = Math.round(coronilla(q) - 13 - (quedan < 14 ? 2 : 0)), susto = quedan < 14;
  caja(c, TINTA, x - 4, y - 1, 9, 11);
  if (susto) { caja(c, ORO, x - 1, y, 3, 5); caja(c, ORO, x - 1, y + 7, 3, 2); return; }
  caja(c, CREMA, x - 2, y, 5, 2); caja(c, CREMA, x + 1, y + 2, 2, 2); caja(c, CREMA, x - 1, y + 4, 3, 2); caja(c, CREMA, x - 1, y + 7, 2, 2);
}
const ADENTRO: Record<Dir, [number, number]> = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
/** La puerta por donde van a entrar los refuerzos: luz roja que gira y flechas hacia adentro. */
export function pintaPuerta(c: Pincel, d: Dir, f: number, quieto: boolean) {
  const t = DOOR_TILE[d], [vx, vy] = ADENTRO[d], x = t.x * TILE_SIZE + 16, y = t.y * TILE_SIZE + 16, on = quieto || Math.floor(f / 8) % 2 === 0;
  c.save(); c.globalAlpha = on ? .34 : .16; c.fillStyle = ROJO; c.beginPath(); c.moveTo(x - vy * 16, y - vx * 16); c.lineTo(x + vy * 16, y + vx * 16); c.lineTo(x + vx * 78 + vy * 44, y + vy * 78 + vx * 44); c.lineTo(x + vx * 78 - vy * 44, y + vy * 78 - vx * 44); c.fill(); c.restore();
  for (let i = 0; i < 3; i++) { const l = 26 + i * 12 + (quieto ? 0 : Math.floor(f / 5) % 3), color = Math.floor(f / 8) % 3 === i || quieto ? ORO : ROJO; for (let k = -5; k <= 5; k++) { const a = l + 5 - Math.abs(k); for (const [q, w] of [[TINTA, 5], [color, 3]] as const) caja(c, q, x + vx * a + vy * k - (vx ? w >> 1 : 0), y + vy * a + vx * k - (vy ? w >> 1 : 0), vx ? w : 1, vy ? w : 1); } }
}
/** El sobre del soborno, encima de un guacal junto a quien atiende. */
export function pintaSoborno(c: Pincel, s: { x: number; y: number; usado: boolean }, f: number, quieto: boolean) {
  const x = Math.round(s.x), y = Math.round(s.y);
  c.save(); c.globalAlpha = .28; caja(c, '#1d1026', x - 13, y + 13, 26, 4); c.restore();
  caja(c, TINTA, x - 13, y + 1, 26, 15); caja(c, '#b9743c', x - 12, y + 2, 24, 13); caja(c, '#e0a25c', x - 12, y + 2, 24, 3); caja(c, '#8a4f28', x - 12, y + 9, 24, 1); caja(c, '#8a4f28', x - 5, y + 5, 1, 10); caja(c, '#8a4f28', x + 4, y + 5, 1, 10);
  if (s.usado) return; const b = quieto ? 0 : Math.round(Math.sin(f * .06)), z = y - 9 + b;
  caja(c, TINTA, x - 9, z - 1, 18, 12); caja(c, CREMA, x - 8, z, 16, 10); caja(c, '#e9d3a4', x - 8, z + 8, 16, 2); for (let i = 0; i < 7; i++) { caja(c, '#c9a56a', x - 8 + i, z + i * .7, 1, 1); caja(c, '#c9a56a', x + 7 - i, z + i * .7, 1, 1); }
  caja(c, ROJO, x - 2, z + 3, 4, 4); caja(c, '#ec6a7c', x - 1, z + 3, 2, 1); caja(c, TINTA, x - 5, z - 4, 4, 3); caja(c, ORO, x - 4, z - 3, 3, 3); caja(c, TINTA, x + 1, z - 5, 5, 4); caja(c, ORO, x + 2, z - 4, 3, 4);
}
