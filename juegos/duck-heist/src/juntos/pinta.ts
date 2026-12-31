// Cómo se ven tus amigos en la sala: su pollito con el aro de su color, sus rayos, y el pan cuando está en el piso.
import { pintaEspalda, pintaPan } from '../atraco/pintaFuga';
import { pintaRayo } from '../game/balasPan';
import { PLAYER_ART_SCALE } from '../game/constants';
import { drawArmedPlayer, duckAimDir } from '../game/render';
import { drawDizzyStars, drawDuckSkin } from '../game/sprites';
import { pintaEspaldaMasa, pintaMasa } from '../tren/pinta/salida';
import type { Pollito } from './fotos';

/** El color de cada lugar, en la sala y en los letreros. El primero es de quien abrió. */
export const COLORES = ['#ffc23a', '#6cc8ff', '#9df07a', '#ff8ab8'];
type Ctx = CanvasRenderingContext2D;

export interface Amigo { p: Pollito; aspecto: string; color: string; parpadea: boolean; rayo: { puntos: number[][]; vida: number } | null }
export function pintaAmigo(ctx: Ctx, g: Amigo, f: number, trozos: number | null, tren = false) {
  const espalda = (encima: boolean) => { if (trozos !== null) if (tren) pintaEspaldaMasa(ctx, g.p, encima, trozos, f); else pintaEspalda(ctx, g.p, encima, trozos); };
  const p = g.p, cx = p.x + 7, k = PLAYER_ART_SCALE, dir = duckAimDir(p.facingAngle);
  if (p.quackWave > 0) { ctx.save(); ctx.strokeStyle = '#f4d384'; ctx.globalAlpha = p.quackWave / 24; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, p.y + 8, 10 + (24 - p.quackWave) * 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  aro(ctx, p, g.color);
  if (p.hp <= 0) {
    ctx.save(); ctx.globalAlpha = .6; ctx.translate(cx, p.y + 15); ctx.rotate((p.dir === 'left' ? -1 : 1) * .95); ctx.scale(k, .6 * k); drawDuckSkin(ctx, -7, -9, f, g.aspecto, p.dir, false, true, false, false, false, false, undefined, !!p.corona); ctx.restore(); drawDizzyStars(ctx, cx, p.y + 4, f, 7); return;
  }
  if (p.dashTimer > 0) for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = .06 + i * .04; ctx.translate(cx - p.dashDir.x * (i * 5 + 3), p.y + 9 - p.dashDir.y * (i * 5 + 3)); ctx.scale(k, k); drawDuckSkin(ctx, -7, -9, f - i * 2, g.aspecto, dir, true, false, true, false, false, true, p.facingAngle); ctx.restore(); }
  espalda(false);
  ctx.save(); if (g.parpadea && p.dashTimer <= 0 && Math.floor(f * .35) % 2 === 0) ctx.globalAlpha = .6; drawArmedPlayer(ctx, p, p.weapons[p.activeWeapon] ?? p.weapons[0]!, g.aspecto, dir, f); ctx.restore();
  espalda(true);
  if (g.rayo) pintaRayo(ctx, g.rayo.puntos, g.rayo.vida, f, cx + Math.cos(p.facingAngle) * 14, p.y + 8 + Math.sin(p.facingAngle) * 14);
}
export function aro(ctx: Ctx, p: Pollito, color: string) {
  ctx.save(); ctx.lineWidth = 3.2; ctx.strokeStyle = '#1d1026'; ctx.beginPath(); ctx.ellipse(p.x + 7, p.y + 17, 12, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = color; ctx.stroke(); ctx.restore();
}
/** El aro que se llena mientras alguien levanta a otro. */
export function arco(ctx: Ctx, p: Pollito, n: number) {
  ctx.save(); for (const [w, c, fin] of [[5, '#1d1026', 1], [2.6, '#9df07a', n]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(p.x + 7, p.y + 8, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fin); ctx.stroke(); } ctx.restore();
}
export function pintaPanTirado(ctx: Ctx, x: number, y: number, f: number, tren = false) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, 34); g.addColorStop(0, '#ffe27a99'); g.addColorStop(1, '#ffe27a00'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(x - 34, y - 34, 68, 68); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); const sube = Math.sin(f * .09) * 2; if (tren) pintaMasa(ctx, x, y + 8 + sube, 1, 1); else pintaPan(ctx, x, y - 2 + sube, 1.4);
}
