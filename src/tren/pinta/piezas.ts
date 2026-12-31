// Lo que cuelga en la pared de los vagones. Una ventana solo pone el marco, el reflejo y su cortina: el paisaje pasa por atrás.
import type { Paleta } from '../../game/sala/paletas';
import { disco, INK, r, type Pincel } from './pluma';
import { VIDRIO } from './vagon';

interface Datos { p: Paleta; t: number; f: number; al: boolean; i: number }
const LETRAS: Record<string, string> = { '1': '.#.##..#..#.###', '2': '##...#.#.#..###', '3': '##...#.#...###.', '4': '#.##.####..#..#' };

export const PIEZAS_TREN = {
  ventana: { ancho: 2, pinta: (c: Pincel, x: number, { p, t }: Datos) => {
    const X = x + VIDRIO.x, { y, w, h } = VIDRIO, T = t > 5 ? t - 6 : 0;
    for (const [a, b, d, e, col] of [[X - 3, y - 3, w + 6, 3, INK], [X - 3, y + h, w + 6, 3, INK], [X - 3, y, 3, h, INK], [X + w, y, 3, h, INK], [X - 2, y - 2, w + 4, 1, '#ffe6a0'], [X - 2, y + h + 1, w + 4, 1, p.filo], [X - 2, y - 1, 1, h + 2, p.filo], [X + w + 1, y - 1, 1, h + 2, p.filo]] as const) r(c, a, b, d, e, col);
    c.globalAlpha = .16; for (let i = 0; i < 5; i++) r(c, X + 7 + i, y + h - 3 - i * 3, 5, 3, '#ffffff'); c.globalAlpha = 1;
    if (T === 0) r(c, X + w / 2 - 1, y, 2, h, INK);
    if (T === 1) { for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const n = 9 - i; r(c, s ? X + w - n : X, y + i * 2.5, n, 3, i % 2 ? '#c8475f' : '#a8344e'); } r(c, X, y, w, 2, '#8a2742'); r(c, X, y + 2, w, 1, p.filo); }
    if (T === 2) for (let i = 0; i < w; i += 3) { r(c, X + i, y, 3, 4, (i / 3) & 1 ? '#fff3d8' : '#e86f73'); r(c, X + i, y + 4, 2, 1, (i / 3) & 1 ? '#d9cbb0' : '#b84a56'); }
    if (T === 3) { r(c, X, y + h / 2 - 1, w, 2, INK); r(c, X + w / 3, y, 2, h, INK); r(c, X + w * 2 / 3, y, 2, h, INK); }
  } },
  repisa: { ancho: 1, pinta: (c: Pincel, x: number, { i }: Datos) => {
    r(c, x + 5, 13, 22, 2, INK); r(c, x + 6, 13, 20, 1, '#a87452'); r(c, x + 5, 23, 22, 2, INK); r(c, x + 6, 23, 20, 1, '#a87452');
    r(c, x + 7, 7, 10, 6, INK); r(c, x + 8, 8, 8, 5, '#c9a06a'); r(c, x + 11, 8, 2, 5, '#e8d2a0'); if (i & 1) { r(c, x + 18, 9, 7, 4, INK); r(c, x + 19, 10, 5, 3, '#9cc4f0'); } else { r(c, x + 19, 6, 5, 7, INK); r(c, x + 20, 7, 3, 6, '#d98aa0'); }
    r(c, x + 7, 16, 7, 7, INK); r(c, x + 8, 17, 5, 6, '#a8405e'); r(c, x + 15, 18, 10, 5, INK); r(c, x + 16, 19, 8, 4, '#4f9a6c'); r(c, x + 19, 19, 2, 4, '#e6b060');
  } },
  portaequipaje: { ancho: 1, pinta: (c: Pincel, x: number, { p }: Datos) => {
    r(c, x + 4, 14, 24, 1, p.filo); r(c, x + 4, 16, 24, 1, p.filo); for (let i = 4; i < 28; i += 4) r(c, x + i, 14, 1, 3, p.filo); r(c, x + 3, 13, 2, 6, INK); r(c, x + 27, 13, 2, 6, INK);
    r(c, x + 6, 7, 12, 7, INK); r(c, x + 7, 8, 10, 6, '#a87452'); r(c, x + 7, 8, 10, 1, '#d9a77a'); r(c, x + 10, 6, 4, 2, INK); r(c, x + 19, 9, 8, 5, INK); r(c, x + 20, 10, 6, 4, '#6b97d2'); r(c, x + 20, 10, 6, 1, '#9cc4f0');
  } },
  platos: { ancho: 1, pinta: (c: Pincel, x: number, { p, i }: Datos) => {
    const plato = (cx: number, cy: number, R: number, k: string) => { disco(c, cx, cy, R + 1, INK); disco(c, cx, cy, R, '#fffaf0'); disco(c, cx, cy, R - 1.6, k); disco(c, cx, cy, R - 2.6, '#fffaf0'); };
    plato(x + 11, 11, 5, i & 1 ? '#6fb0a1' : '#e86f73'); plato(x + 22, 13, 4, '#6b97d2'); plato(x + 14, 20, 3, p.filo); r(c, x + 23, 19, 1, 5, '#8388b0'); r(c, x + 21, 19, 1, 3, '#8388b0'); r(c, x + 25, 19, 1, 3, '#8388b0'); r(c, x + 21, 21, 5, 1, '#8388b0');
  } },
  manometro: { ancho: 1, pinta: (c: Pincel, x: number, { p, f, i, al }: Datos) => {
    r(c, x + 15, 5, 3, 25, INK); r(c, x + 16, 5, 1, 25, '#8388b0'); disco(c, x + 16, 13, 8, INK); disco(c, x + 16, 13, 7, '#f0c052'); disco(c, x + 16, 13, 5, '#fff7ea'); r(c, x + 18, 9, 2, 3, '#e2667a');
    const a = -2.4 + (al ? 2.2 : .9) + Math.sin(f * .05 + i) * (al ? .5 : .35); for (let k = 0; k < 5; k++) r(c, x + 16 + Math.cos(a) * k, 13 + Math.sin(a) * k, 1, 1, '#c8324a'); r(c, x + 11, 23, 11, 3, INK); r(c, x + 12, 23, 9, 1, p.filo);
  } },
  tuberia: { ancho: 2, pinta: (c: Pincel, x: number, { f, i }: Datos) => {
    for (const [y, col, l] of [[8, '#7a5a52', '#a87e6c'], [17, '#565a80', '#8388b0']] as const) { r(c, x, y, 64, 6, INK); r(c, x, y + 1, 64, 4, col); r(c, x, y + 1, 64, 1, l); for (const d of [10, 46]) { r(c, x + d, y - 1, 6, 8, INK); r(c, x + d + 1, y, 4, 6, l); } }
    disco(c, x + 31, 14, 6, INK); disco(c, x + 31, 14, 5, '#c8324a'); disco(c, x + 31, 14, 2, INK); if ((f + i * 50) % 150 < 40) { const k = ((f + i * 50) % 150) / 40; c.globalAlpha = .6 * (1 - k); disco(c, x + 52, 7 + k, 2 + k * 2, '#f2e9f4'); c.globalAlpha = 1; }
  } },
  /** Donde el banco tiene su elevador, el tren tiene la placa del tramo. */
  placa: { ancho: 1, pinta: (c: Pincel, x: number, { p, t }: Datos) => {
    r(c, x + 5, 6, 22, 18, INK); r(c, x + 6, 7, 20, 16, p.filo); r(c, x + 6, 7, 20, 1, '#ffe6a0'); r(c, x + 8, 9, 16, 12, INK); const n = LETRAS[String((t > 5 ? t - 6 : 0) + 1)]; for (let k = 0; k < 15; k++) if (n[k] === '#') r(c, x + 13 + k % 3 * 2, 10 + Math.floor(k / 3) * 2, 2, 2, '#ffd45e'); for (const [a, b] of [[7, 8], [24, 8], [7, 21], [24, 21]]) r(c, x + a, b, 1, 1, INK);
  } },
};
