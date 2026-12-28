// Puertas de la sala, en la misma rejilla de un punto que los personajes. Los suelos y las
// paredes viven en src/game/sala.
import { TILE_SIZE } from './constants';
import { PALETAS } from './sala/paletas';
import { r } from './sala/pincel';

const T = TILE_SIZE;
const INK = '#25203a';

const DOOR: Record<string, [string, string, string]> = {
  silver: ['#e6e8f6', '#b9bfe0', '#7d83b0'], gold: ['#fff0a3', '#ffd45e', '#e09a2e'],
  green: ['#d6ffe4', '#8fe8b0', '#4fb87c'], orange: ['#ffe0bf', '#ffb070', '#e07a36'],
  boss: ['#ffc2cb', '#ff6b7f', '#c23a52'], purple: ['#efe0ff', '#c9a0ff', '#8a62c9'],
};
function lockIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  r(ctx, cx - 3, cy - 1, 7, 6, INK); r(ctx, cx - 2, cy, 5, 4, '#ffd45e'); r(ctx, cx, cy + 1, 1, 2, INK);
  r(ctx, cx - 2, cy - 4, 1, 3, INK); r(ctx, cx + 2, cy - 4, 1, 3, INK); r(ctx, cx - 1, cy - 5, 3, 1, INK);
}

/** Puerta kawaii: marco redondeado del color del destino y hojas que se deslizan. */
export function drawKawaiiDoor(ctx: CanvasRenderingContext2D, bx: number, by: number, dir: 'N' | 'S' | 'E' | 'W',
  style: string, locked: boolean, open: number, f: number, piso: number) {
  const [hi, base, lo] = DOOR[style] ?? DOOR.silver;
  const p = PALETAS[piso];
  const slide = Math.round(Math.max(0, Math.min(1, open)) * 12);
  const led = locked ? (Math.floor(f / 20) % 2 ? '#ff5a72' : '#c23a52') : '#8ff0a0';
  if (dir === 'N') {
    // Hueco con arco dentro de la cara del muro.
    r(ctx, bx + 3, by + 9, 26, 23, INK);
    r(ctx, bx + 5, by + 6, 22, 3, INK); r(ctx, bx + 7, by + 4, 18, 2, INK);
    r(ctx, bx + 4, by + 10, 24, 22, base); r(ctx, bx + 6, by + 7, 20, 3, base); r(ctx, bx + 8, by + 5, 16, 2, hi);
    r(ctx, bx + 4, by + 10, 1, 22, hi); r(ctx, bx + 27, by + 10, 1, 22, lo);
    r(ctx, bx + 7, by + 11, 18, 21, '#0f0c1c'); // interior
    r(ctx, bx + 8, by + 26, 16, 6, '#1c1733');
    // hojas
    const lw = 9 - Math.round(slide * .75);
    if (lw > 0) {
      r(ctx, bx + 7, by + 11, lw, 21, base); r(ctx, bx + 7, by + 11, lw, 1, hi); r(ctx, bx + 7 + lw - 1, by + 11, 1, 21, lo);
      r(ctx, bx + 25 - lw, by + 11, lw, 21, base); r(ctx, bx + 25 - lw, by + 11, lw, 1, hi); r(ctx, bx + 25 - lw, by + 11, 1, 21, lo);
      if (lw > 3) { r(ctx, bx + 7 + lw - 3, by + 20, 1, 3, INK); r(ctx, bx + 25 - lw + 2, by + 20, 1, 3, INK); }
      if (lw > 5) { r(ctx, bx + 9, by + 14, lw - 4, 4, '#cfe8ff'); r(ctx, bx + 25 - lw + 2, by + 14, lw - 4, 4, '#cfe8ff'); }
    }
    r(ctx, bx + 15, by + 6, 2, 2, led);
    if (locked) lockIcon(ctx, bx + 16, by + 20);
    return;
  }
  if (dir === 'S') {
    r(ctx, bx, by, T, T, p.tapa);
    r(ctx, bx + 4, by, 24, 26, INK); r(ctx, bx + 5, by, 22, 25, '#0f0c1c');
    r(ctx, bx + 2, by, 3, 28, base); r(ctx, bx + 27, by, 3, 28, base); r(ctx, bx + 2, by, 3, 1, hi); r(ctx, bx + 27, by, 3, 1, hi);
    r(ctx, bx + 1, by, 1, 28, INK); r(ctx, bx + 30, by, 1, 28, INK);
    const lw = 11 - Math.round(slide * .9);
    if (lw > 0) { r(ctx, bx + 5, by + 2, lw, 4, base); r(ctx, bx + 5, by + 2, lw, 1, hi); r(ctx, bx + 27 - lw, by + 2, lw, 4, base); r(ctx, bx + 27 - lw, by + 2, lw, 1, hi); }
    r(ctx, bx + 8, by + 9, 16, 12, p.viaS); r(ctx, bx + 9, by + 10, 14, 10, p.via); // tapete
    r(ctx, bx + 15, by + 27, 2, 2, led);
    if (locked) lockIcon(ctx, bx + 16, by + 15);
    return;
  }
  // Puertas laterales vistas desde arriba.
  const west = dir === 'W';
  r(ctx, bx, by, T, T, p.tapa);
  const gx = west ? bx + 6 : bx + 2;
  r(ctx, gx, by + 4, 24, 24, INK); r(ctx, gx + 1, by + 5, 22, 22, '#0f0c1c');
  r(ctx, gx - 1, by + 1, 26, 3, base); r(ctx, gx - 1, by + 28, 26, 3, base); r(ctx, gx - 1, by + 1, 26, 1, hi); r(ctx, gx - 1, by + 30, 26, 1, lo);
  r(ctx, gx - 1, by, 26, 1, INK); r(ctx, gx - 1, by + 31, 26, 1, INK);
  const lh = 11 - Math.round(slide * .9);
  const lx = west ? gx + 18 : gx + 2;
  if (lh > 0) { r(ctx, lx, by + 5, 4, lh, base); r(ctx, lx, by + 5, 1, lh, hi); r(ctx, lx, by + 27 - lh, 4, lh, base); r(ctx, lx, by + 27 - lh, 1, lh, hi); }
  r(ctx, west ? gx + 4 : gx + 16, by + 10, 4, 12, p.viaS);
  r(ctx, west ? bx + 2 : bx + 28, by + 15, 2, 2, led);
  if (locked) lockIcon(ctx, gx + 12, by + 16);
}
