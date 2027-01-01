// Lo que se dibuja encima de la sala, en el mismo lienzo: mira, números de daño y las flechas que
// avisan de los enemigos que quedaron fuera de la vista. Los textos de la partida son HTML (Hud.tsx).
import { dormido } from '../tren/gente';
import type { GameEngine } from '../game/types';
import { DOOR_TILE, GameState, TILE_SIZE } from '../game/constants';
import { SALIDA } from '../atraco/fuga';
import { pintaRadio } from '../atraco/pintaAlerta';
import { ENGANCHE } from '../tren/salida';
import { esTren } from '../tren/tren';
import { aMundo, aPantalla, type Camara } from './camara';
import { enTarjeta } from '../taller/taller';

export interface Zona { x: number; y: number; w: number; h: number }
/** `x, y` en pixeles de pantalla; `a` hacia dónde señala; `urge`: ese enemigo está por atacar. */
export interface Flecha { id: number; x: number; y: number; a: number; urge: boolean; /** Es la paloma y está llamando por radio. */ radio: boolean; /** Es por donde se sale con el pan: la puerta o, en el tren, el paso a la cola y el enganche. */ salida: boolean }

/** Botones del celular, en pixeles de pantalla: tapan lo que tienen debajo. Los apunta TouchControls. */
export const botones: { zonas: Zona[] } = { zonas: [] };
const TINTA = '#1d1026', LETRA = `'Jersey 15','Nunito Sans',sans-serif`;
const dentro = (x: number, y: number, z: Zona, m = 0) => x > z.x - m && x < z.x + z.w + m && y > z.y - m && y < z.y + z.h + m;

export function flechas(c: Camara, e: GameEngine, tapan: Zona[]): Flecha[] {
  const lista: Flecha[] = [], mx = c.ancho / 2, my = c.alto / 2, m = 22;
  const sala = e.contents.get(e.currentKey), r = sala?.refuerzos, t = r && !r.hechos && r.puerta ? DOOR_TILE[r.puerta] : null;
  // La puerta por donde vienen los refuerzos se señala igual que un guardia por atacar.
  const que = (sala?.enemies ?? []).filter(q => q.hp > 0 && !dormido(q) && !q.cosa).map(q => ({ id: q.id, x: q.x + q.size / 2, y: q.y + q.size / 2, urge: q.telegraph > .62 || q.chargeTimer > 0 || !!q.radio, radio: !!q.radio, salida: false }));
  if (t) que.push({ id: -1, x: t.x * TILE_SIZE + 16, y: t.y * TILE_SIZE + 16, urge: true, radio: false, salida: false });
  const va = !esTren(e.map.floorIndex) ? SALIDA : e.map.rooms.get(e.currentKey)?.gx ? { x: 16, y: DOOR_TILE.W.y * TILE_SIZE + 16 } : ENGANCHE;
  if (e.fuga && !e.fuga.fuera) que.push({ id: -2, x: va.x, y: va.y, urge: false, radio: false, salida: true });
  for (const q of que) {
    const p = aPantalla(c, q.x, q.y);
    if (p.x >= 0 && p.y >= 0 && p.x <= c.ancho && p.y <= c.alto && !tapan.some(z => dentro(p.x, p.y, z))) continue;
    // Del centro hacia el enemigo, lo más lejos que se pueda sin salirse ni meterse debajo de un botón.
    const dx = p.x - mx, dy = p.y - my; let t = Math.min(1, (mx - m) / Math.max(.01, Math.abs(dx)), (my - m) / Math.max(.01, Math.abs(dy)));
    while (t > .1 && tapan.some(z => dentro(mx + dx * t, my + dy * t, z, 14))) t -= .02;
    const x = mx + dx * t, y = my + dy * t;
    lista.push({ id: q.id, x, y, a: Math.atan2(p.y - y, p.x - x), urge: q.urge, radio: q.radio, salida: q.salida });
  }
  return lista;
}

/** Texto con orilla oscura: se lee sobre cualquier piso. */
function letrero(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, tam: number, color: string) {
  ctx.font = `${tam}px ${LETRA}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = tam * .28; ctx.strokeStyle = TINTA; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
}

/** Mira grande con orilla oscura: se lee sobre pisos claros y oscuros, y se encoge al disparar. */
function mira(ctx: CanvasRenderingContext2D, e: GameEngine) {
  let x = e.mouseX, y = e.mouseY;
  // En celular sale solo mientras disparas, sobre el blanco. Con control la dirección la dice el arma.
  if (e.touchMode) { if (!e.touchAim) return; x = e.touchAim.x; y = e.touchAim.y; } else if (e.lastInput === 'gamepad') return;
  if (!Number.isFinite(x) || !Number.isFinite(y) || (!x && !y)) return; // (0, 0): el ratón no se ha movido desde que abrió el juego
  const tira = e.player.shootFlash > 0, r = tira ? 5.6 : 7, color = tira ? '#ffe45e' : '#ff4f8b';
  const traza = (w: number, c: string) => {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * (r + 3), y + dy * (r + 3)); ctx.lineTo(x + dx * (r + 7.5), y + dy * (r + 7.5)); }
    ctx.stroke();
  };
  ctx.lineCap = 'round'; traza(4.4, TINTA); traza(2.2, color);
  ctx.fillStyle = TINTA; ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2); ctx.fill();
}

/** Se llama después de renderWorld, con el lienzo todavía en medidas de la sala. */
/** `juega`: con amigos el atraco sigue detrás de la pausa, pero ahí ni la mira ni las flechas sirven de nada. */
export function dibujaEncima(e: GameEngine, c: Camara, quieto: boolean, juega = true) {
  const ctx = e.ctx, p = e.player; ctx.save();
  for (const d of e.damageNumbers) { ctx.globalAlpha = Math.max(0, Math.min(1, d.life)); letrero(ctx, d.value === 0 ? 'Bloqueo' : String(Math.round(d.value)), d.x, d.y, d.crit ? 15 : 11, d.crit ? '#ffc23a' : '#fff'); }
  ctx.globalAlpha = 1;
  if (p.flash > 6 && p.hp > 0) letrero(ctx, '¡Ay!', p.x + 7, p.y - 12, 14, '#ff8f86');
  if (juega && e.state === GameState.PLAYING && c.movil) for (const f of flechas(c, e, botones.zonas)) {
    const q = aMundo(c, f.x, f.y), s = (f.salida ? 1.9 : f.urge ? 1.55 : 1) * c.base / c.z * 1.5; if (f.urge && !quieto && Math.floor(e.frame / 8) % 2) ctx.globalAlpha = .55;
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(f.a); ctx.scale(s, s);
    for (const [k, col] of [[1, TINTA], [.66, f.urge || f.salida ? '#ffc23a' : '#ff5a5f']] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(9 * k, 0); ctx.lineTo(-6 * k, -8 * k); ctx.lineTo(-6 * k, 8 * k); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    if (f.radio) { ctx.save(); ctx.translate(q.x - Math.cos(f.a) * 15 * s, q.y - Math.sin(f.a) * 15 * s); ctx.scale(s * 1.25, s * 1.25); pintaRadio(ctx, -3, -4, quieto ? 0 : e.frame); ctx.restore(); }
  }
  if (juega && e.state === GameState.PLAYING && !enTarjeta(e)) mira(ctx, e);
  ctx.restore();
}
