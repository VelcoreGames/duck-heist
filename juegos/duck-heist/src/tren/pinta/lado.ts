// El tren visto de lado: furgón de cola, equipaje, pasajeros, comedor y la máquina con su carbonera.
import { azar, caja, disco, INK, r, type Pincel } from './pluma';

/** Largo de cada vagón, dónde empieza cada uno desde la cola, y el alto hasta el techo. */
export const LARGO = [78, 108, 108, 108, 156], GANCHO = 7, PONEN = LARGO.reduce<number[]>((l, w, i) => [...l, (l[i] ?? 0) + w + GANCHO], [0]), TOTAL = PONEN[5] - GANCHO, ALTO = 56;
const LADO = [['#c8324a', '#e8606f', '#94233a', '#3a1d2a'], ['#3f7358', '#5d9775', '#2d5643', '#1f3d33'], ['#7c2c49', '#a24865', '#5c1e37', '#3a1426'], ['#d9cda8', '#f3ead0', '#b0a37e', '#4f8f82']];
export const rueda = (c: Pincel, x: number, y: number, R: number, t: number) => { disco(c, x, y, R, INK); disco(c, x, y, R - 1.4, '#8388b0'); disco(c, x, y, R - 3, '#4a4d6e'); const a = t * .3; for (let i = 0; i < 2; i++) { const X = Math.cos(a + i * Math.PI / 2) * (R - 2), Y = Math.sin(a + i * Math.PI / 2) * (R - 2); r(c, x + X, y + Y, 1, 1, '#dfe4f2'); r(c, x - X, y - Y, 1, 1, '#dfe4f2'); } r(c, x - 1, y - 1, 2, 2, '#ffd45e'); };
/** `x` es la orilla izquierda y `y` el riel. */
export function vagonLado(c: Pincel, i: number, x: number, y: number, t: number) {
  const w = LARGO[i], Y = y - ALTO; x = Math.round(x); y = Math.round(y);
  if (i === 4) return maquina(c, x, y, t);
  const [b, l, s, te] = LADO[i], luz = '#ffe08a';
  r(c, x + 3, y - 12, w - 6, 5, INK); r(c, x + 5, y - 11, w - 10, 2, '#4a4d6e'); for (const k of i ? [14, 27, w - 28, w - 15] : [15, w - 16]) rueda(c, x + k, y - 5, 6, t);
  r(c, x - GANCHO, y - 11, GANCHO + 2, 3, INK);
  if (!i) { // furgón de cola: plataforma con farol y cabinita
    r(c, x, Y + 40, w, 5, INK); r(c, x + 1, Y + 41, w - 2, 2, s); r(c, x + 11, Y + 12, w - 22, 33, INK); r(c, x + 12, Y + 13, w - 24, 31, b); r(c, x + 12, Y + 13, w - 24, 1, l); r(c, x + 12, Y + 40, w - 24, 4, s);
    for (const k of [0, w - 11]) { r(c, x + k, Y + 30, 11, 2, '#f0c052'); for (let q = 1; q < 11; q += 4) r(c, x + k + q, Y + 32, 1, 12, '#f0c052'); r(c, x + k + (k ? 9 : 0), Y + 10, 2, 34, INK); }
    for (const k of [19, w - 34]) { r(c, x + k - 1, Y + 19, 17, 13, INK); r(c, x + k, Y + 20, 15, 11, luz); r(c, x + k + 7, Y + 20, 1, 11, INK); } r(c, x + 22, Y - 4, 34, 10, INK); r(c, x + 23, Y - 3, 32, 8, b); r(c, x + 27, Y - 1, 9, 5, luz); r(c, x + 41, Y - 1, 9, 5, luz); r(c, x + 20, Y - 6, 38, 3, INK); r(c, x + 21, Y - 6, 36, 1, l); r(c, x + 2, Y + 33, 5, 7, Math.floor(t / 20) % 2 ? '#ff5a5f' : '#a8304a');
  } else {
    r(c, x, Y + 6, w, 39, INK); r(c, x + 1, Y + 7, w - 2, 37, b); r(c, x + 1, Y + 7, w - 2, 1, l); r(c, x + 1, Y + 39, w - 2, 5, s); r(c, x + 1, Y + 36, w - 2, 1, '#f0c052'); r(c, x + 1, Y + 10, w - 2, 1, '#f0c052');
    if (i === 1) { for (let k = 6; k < w - 4; k += 7) r(c, x + k, Y + 12, 1, 24, s); r(c, x + 34, Y + 11, 40, 34, INK); r(c, x + 35, Y + 12, 38, 32, '#a87452'); r(c, x + 35, Y + 12, 38, 1, '#d9a77a'); for (let k = 0; k < 30; k++) r(c, x + 37 + k * 1.1, Y + 14 + k * .9, 2, 2, '#7d5238'); r(c, x + 53, Y + 12, 2, 32, '#7d5238'); r(c, x + 66, Y + 26, 4, 4, '#f0c052'); for (const k of [10, w - 26]) { r(c, x + k - 1, Y + 14, 18, 9, INK); r(c, x + k, Y + 15, 16, 7, luz); for (let q = 3; q < 16; q += 4) r(c, x + k + q, Y + 15, 1, 7, INK); } }
    if (i > 1) for (let k = 0; k < 5; k++) { const X = x + 8 + k * 19.5; r(c, X - 1, Y + 13, 17, 19, INK); r(c, X, Y + 14, 15, 17, luz); r(c, X, Y + 14, 15, 2, '#fffdf0'); if (i === 2) { r(c, X, Y + 14, 3, 10, '#c8475f'); r(c, X + 12, Y + 14, 3, 10, '#c8475f'); } else { for (let q = 0; q < 17; q += 4) { r(c, X - 1 + q, Y + 11, 2, 4, '#e8707a'); r(c, X + 1 + q, Y + 11, 2, 4, '#fff7ea'); } }
        if (azar(k, i) > .3) { const by = Math.sin(t * .1 + k * 2) > .4 ? 1 : 0; disco(c, X + 7, Y + 25 - by, 4, '#5a3350'); r(c, X + 3, Y + 28 - by, 9, 3 + by, '#5a3350'); r(c, X + 10, Y + 25 - by, 3, 2, '#5a3350'); if (azar(k, i, 3) > .5) r(c, X + 3, Y + 20 - by, 8, 2, '#5a3350'); } }
  }
  const T = i ? Y : Y + 6; r(c, x - 2, T, w + 4, 8, INK); r(c, x - 1, T + 1, w + 2, 6, te); r(c, x - 1, T + 1, w + 2, 1, i === 3 ? '#8ccabb' : '#ffffff33'); if (i) for (const k of [22, 54, 86]) { r(c, x + k - 5, Y - 3, 11, 4, INK); r(c, x + k - 4, Y - 2, 9, 2, te); }
}
function maquina(c: Pincel, x: number, y: number, t: number) {
  const Y = y - ALTO, neg = ['#6a6486', '#3a3654', '#262238'], oro = '#f0c052';
  // carbonera
  r(c, x - GANCHO, y - 11, GANCHO + 2, 3, INK); caja(c, x, Y + 20, 40, 27, neg); r(c, x + 2, Y + 24, 36, 1, oro); r(c, x + 2, Y + 41, 36, 1, oro); for (const [a, b, R] of [[8, 19, 6], [18, 17, 7], [28, 18, 7], [34, 20, 4]]) { disco(c, x + a, Y + b, R, INK); disco(c, x + a, Y + b, R - 1, '#45405f'); r(c, x + a - 2, Y + b - 3, 3, 1, '#8a85b0'); } r(c, x + 1, Y + 20, 38, 2, oro); for (const k of [10, 29]) rueda(c, x + k, y - 6, 7, t);
  // cabina
  r(c, x + 40, y - 13, 112, 5, INK); caja(c, x + 44, Y + 6, 38, 41, ['#e8606f', '#c8324a', '#94233a']); r(c, x + 50, Y + 13, 24, 17, INK); r(c, x + 51, Y + 14, 22, 15, '#ffe08a'); r(c, x + 51, Y + 14, 22, 2, '#fffdf0'); r(c, x + 46, Y + 35, 34, 1, oro); r(c, x + 40, Y, 47, 7, INK); r(c, x + 41, Y + 1, 45, 5, '#94233a'); r(c, x + 41, Y + 1, 45, 1, '#e8606f');
  const b = Math.floor(t / 16) % 2; r(c, x + 55, Y + 19 + b, 14, 10, '#3a5fa8'); disco(c, x + 62, Y + 21 + b, 6, '#fff7ea'); r(c, x + 55, Y + 14 + b, 14, 4, '#3a5fa8'); r(c, x + 53, Y + 17 + b, 18, 2, '#2a4682'); r(c, x + 64, Y + 20 + b, 2, 2, INK); r(c, x + 67, Y + 22 + b, 4, 2, '#ef8330');
  // caldera
  r(c, x + 82, Y + 15, 58, 30, INK); r(c, x + 82, Y + 16, 57, 28, neg[1]); r(c, x + 82, Y + 18, 57, 4, neg[0]); r(c, x + 82, Y + 38, 57, 6, neg[2]); for (const k of [92, 110, 127]) { r(c, x + k, Y + 15, 3, 30, oro); r(c, x + k, Y + 18, 1, 4, '#fff0a3'); }
  r(c, x + 97, Y + 6, 11, 10, INK); r(c, x + 98, Y + 7, 9, 9, oro); r(c, x + 98, Y + 7, 4, 2, '#fff0a3'); // campana
  r(c, x + 118, Y - 4, 14, 20, INK); r(c, x + 120, Y - 2, 10, 18, neg[1]); r(c, x + 121, Y - 2, 2, 17, neg[0]); r(c, x + 115, Y - 9, 20, 7, INK); r(c, x + 116, Y - 8, 18, 4, '#c8324a'); r(c, x + 116, Y - 8, 18, 1, '#e8606f');
  r(c, x + 138, Y + 18, 9, 24, INK); r(c, x + 139, Y + 19, 7, 22, neg[0]); disco(c, x + 145, Y + 25, 5, INK); disco(c, x + 146, Y + 25, 4, '#fff3c4'); 
  c.globalAlpha = .16; for (let i = 0; i < 60; i++) r(c, x + 150 + i * 2, Y + 24 - i * .28, 2, 4 + i * .9, '#ffe9a0'); c.globalAlpha = 1;
  for (let i = 0; i < 14; i++) r(c, x + 141 + i, y - 14 + i, 3, 1, i % 3 ? '#c8324a' : INK); for (let i = 0; i < 4; i++) for (let k = 0; k < 13 - i * 3; k++) r(c, x + 141 + i * 4 + (k * .0), y - 13 + i * 3 + k, 2, 1, '#e8606f');
  for (const k of [56, 78, 100]) rueda(c, x + k, y - 9, 10, t * .7); for (const k of [122, 135]) rueda(c, x + k, y - 5, 6, t); const a = t * .21, bx = Math.cos(a) * 5, by = Math.sin(a) * 5; r(c, x + 55 + bx, y - 10 + by, 47, 3, INK); r(c, x + 55 + bx, y - 9 + by, 47, 1, '#dfe4f2'); r(c, x + 112, y - 16, 16, 9, INK); r(c, x + 113, y - 15, 14, 6, '#8388b0');
}
export function vapor(c: Pincel, x: number, y: number, t: number, v = 1, n = 12) { for (let i = n; i > 0; i--) { const e = (t * .5 + i * 9) % (n * 9), u = e / (n * 9), k = Math.floor((t * .5 + i * 9) / (n * 9)); disco(c, x - e * 2.2 * v - azar(i, k) * 6, y - 4 - Math.sqrt(e) * 3.4 - azar(i, k, 1) * 5, 3 + u * 11, u < .35 ? '#fff3d8' : u < .7 ? '#d9c4d4' : '#a58fb4'); } }
export function trenEntero(c: Pincel, x0: number, y: number, t: number, W: number, desde = 0) { for (let i = desde; i < 5; i++) { const x = x0 + PONEN[i]; if (x < W + 60 && x + LARGO[i] > -140) vagonLado(c, i, x, y, t); } }
/** A qué altura queda el techo en ese punto del tren, contando desde la cola. */
export const alturaTecho = (x: number) => { for (let i = 0; i < 5; i++) if (x >= PONEN[i] - 1 && x <= PONEN[i] + LARGO[i]) return i === 0 ? (x > 20 && x < 58 ? ALTO + 6 : ALTO - 6) : i === 4 ? (x - PONEN[4] < 40 ? ALTO - 16 : x - PONEN[4] < 87 ? ALTO : ALTO - 15) : ALTO; return ALTO; };
