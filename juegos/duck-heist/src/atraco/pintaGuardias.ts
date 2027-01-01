// Lo que los cuatro guardias nuevos y el granadero dibujan en la sala: el rayo de los gemelos, el lado que tapa la alabarda,
// las plumas del cisne y la marca donde va a caer la granada.
import type { Enemy, RoomContent } from '../game/types';
import { vestido } from '../tren/pinta/gente';
import { coronilla, pies } from '../guardias/medida';
import { FRENTE, cajaAbierta, gemeloApagado, rayos } from './guardias';

const TINTA = '#3a1d1a', ORO = '#ffc23a', ROJO = '#c8324a', CREMA = '#fff3d8';
type Pincel = CanvasRenderingContext2D;
const caja = (c: Pincel, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

/** Con qué dibujo y hacia dónde mira cada uno ahora. */
export function facha(q: Enemy, mira: number): { tipo: string; mira: number } {
  const tren = vestido(q, mira); if (tren) return tren;
  return { tipo: cajaAbierta(q) ? 'caja_abierta' : q.type, mira: q.behavior === 'real' || q.behavior === 'cisne' ? (Math.cos(q.shieldAngle) < 0 ? -1 : 1) : mira };
}
/** El gemelo sin pareja queda a oscuras. */
export const apagado = (c: RoomContent, q: Enemy) => gemeloApagado(c, q);

/** Los rayos: primero una línea punteada que avisa, después la barra que quema. Va debajo de los guardias. */
export function pintaRayos(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  for (const r of rayos(sala)) {
    const largo = Math.hypot(r.x2 - r.x1, r.y2 - r.y1); c.save(); c.translate(r.x1, r.y1); c.rotate(Math.atan2(r.y2 - r.y1, r.x2 - r.x1));
    if (!r.prendido) { const corre = quieto ? 0 : Math.floor(f / 4) % 10; c.globalAlpha = .45 + r.avisa * .5; for (let x = -corre; x < largo; x += 10) { const a = Math.max(0, x), w = Math.min(6, x + 6 - a, largo - a); if (w > 0) caja(c, r.avisa > .6 ? CREMA : ROJO, a, -1, w, 2); } c.restore(); continue; }
    const late = quieto ? 0 : Math.floor(f / 5) % 2;
    c.globalAlpha = .2; caja(c, '#ff4f6d', 0, -9 - late, largo, 18 + late * 2); c.globalAlpha = 1;
    caja(c, TINTA, 0, -5, largo, 10); caja(c, ROJO, 0, -4, largo, 8); caja(c, '#ff6b7f', 0, -3, largo, 6); caja(c, '#fff4f0', 0, -1, largo, 2);
    for (let x = quieto ? 6 : (f * 3) % 22; x < largo; x += 22) caja(c, '#fff4f0', x, -3, 5, 6);
    for (const x of [0, largo]) { caja(c, TINTA, x - 6, -6, 12, 12); caja(c, ORO, x - 5, -5, 10, 10); caja(c, CREMA, x - 2, -2, 4, 4); } c.restore();
  }
}
/** El arco dorado, en el piso, enseña el lado por donde el guardia real no deja pasar nada. Mientras ataca, no lo tiene. */
export function pintaFrente(c: Pincel, q: Enemy, f: number) {
  if (q.behavior !== 'real' || q.spawnAnim > 0) return; const x = q.x + q.size / 2, y = pies(q) - 3, abre = Math.acos(FRENTE);
  if (q.recover > 0) { if (Math.floor(f / 8) % 2) caja(c, ORO, x - 1, coronilla(q) - 12, 3, 3); return; }
  c.save(); for (const [w, color] of [[5, TINTA], [3, ORO], [1, CREMA]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, 30, 18, 0, q.shieldAngle - abre + (5 - w) * .03, q.shieldAngle + abre - (5 - w) * .03); c.stroke(); } c.restore();
}
/** Dónde va a caer la granada: el aro se cierra hasta que truena. */
export function pintaMarca(c: Pincel, q: Enemy, f: number) {
  if (q.behavior !== 'grenadier' || !q.blanco || (q.stunned ?? 0) > 0) return; const { x, y } = q.blanco, r = q.elite ? 42 : 34, p = Math.max(0, Math.min(1, 1 - q.fireCooldown / 35));
  c.save(); c.translate(Math.round(x), Math.round(y)); c.globalAlpha = .22; c.fillStyle = ROJO; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  for (const [w, color] of [[4, TINTA], [2, Math.floor(f / 5) % 2 ? ORO : ROJO]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r - p * (r - 10), 0, Math.PI * 2); c.stroke(); }
  caja(c, TINTA, -5, -2, 10, 4); caja(c, TINTA, -2, -5, 4, 10); caja(c, CREMA, -4, -1, 8, 2); caja(c, CREMA, -1, -4, 2, 8); c.restore();
}
/** Una pluma del cisne, ya girada hacia donde va: cañón claro, barbas en punta y la orilla roja de lo que lastima. */
export function pintaPluma(c: Pincel) {
  const f = (color: string, m: number) => { for (let x = -5; x <= 5; x++) { const h = [1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 1][x + 5] + m; caja(c, color, x - (m ? .5 : 0), -h, m ? 2 : 1, h * 2); } };
  caja(c, '#8f2a41', -9, -1, 5, 2); f('#8f2a41', 1); f('#ff8fa0', 0); for (let x = -4; x <= 4; x++) caja(c, '#fff4f0', x, x < -2 || x > 2 ? -1 : -2, 1, x < -2 || x > 2 ? 2 : 4); caja(c, '#ff6b7f', -7, 0, 11, 1);
}
