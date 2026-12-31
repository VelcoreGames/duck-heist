// El vagón por arriba: láminas con remaches, pasarela de tablas, barandales, los pasos a los techos de junto y los tragaluces.
// Lo quieto se pinta una vez con el vagón (pintaAzotea); lo demás son unos cuantos trazos por cuadro.
import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE as T, type Dir } from '../../game/constants';
import { PALETAS } from '../../game/sala/paletas';
import type { DatosSala } from '../../game/sala/suelo';
import type { RoomContent } from '../../game/types';
import { ESCALERA, resguardos, SOMBRA, VIGA } from '../techo';
import { azar, disco, INK, r, TINTA, type Pincel } from './pluma';
import { medidas, pintaTecho, SEPARA } from './vagon';

const LATON = ['#ffe08a', '#f0c052', '#a8752f'], TABLA = ['#c08a5c', '#96643f', '#5f3d30'], ARO = ['#b4b8d8', '#8388b0', '#565a80'];
/** El color de la pasarela. */
export const TABLON = '#7f573c';
/** Barandal de lado a lado, con hueco donde hay tragaluz. */
function barandal(c: Pincel, x0: number, x1: number, y: number, hueco: number | null) {
  const tramo = (a: number, b: number) => { for (const [d, k] of [[0, 0], [7, 1]]) { r(c, a, y + d - 1, b - a, 4, INK); r(c, a, y + d, b - a, 2, LATON[k]); } for (let x = a + 2; x < b; x += 27) { r(c, x - 1, y - 2, 5, 17, INK); r(c, x, y - 1, 3, 15, LATON[1]); r(c, x, y - 1, 1, 15, LATON[0]); r(c, x + 2, y + 4, 1, 10, LATON[2]); } r(c, b - 4, y - 2, 5, 17, INK); r(c, b - 3, y - 1, 3, 15, LATON[1]); };
  if (hueco === null) tramo(x0, x1); else { tramo(x0, hueco - 24); tramo(hueco + 24, x1); }
}
/** Todo lo quieto del techo. Los vagones de junto ya están pintados. */
export function pintaAzotea(c: Pincel, sala: DatosSala) {
  const m = medidas(sala), p = PALETAS[sala.piso], w = m.x1 - m.x0, h = m.y1 - m.y0, piso = (m.H - 2) * T;
  r(c, m.x0, m.y0, w, h, INK); pintaTecho(c, m.x0 + 1, m.y0 + 1, w - 2, h - 2, p, { pasarela: false });
  // La pasarela va de paso a paso, a la altura de las puertas.
  r(c, m.x0 + 1, m.cy - 15, w - 2, 30, INK); r(c, m.x0 + 1, m.cy - 14, w - 2, 28, TABLA[2]); for (let x = m.x0 + 2, i = 0; x < m.x1 - 4; x += 12, i++) { r(c, x, m.cy - 13, 10, 26, azar(i, 13, sala.semilla) > .5 ? TABLON : '#755038'); r(c, x, m.cy - 13, 10, 1, '#94684a'); r(c, x + 4, m.cy - 10, 1, 1, '#4f3427'); r(c, x + 4, m.cy + 9, 1, 1, '#4f3427'); if (azar(i, 14, sala.semilla) > .6) r(c, x + 2, m.cy - 4, 1, 9, '#654430'); }
  // Las orillas se curvan hacia abajo: más luz arriba, sombra junto a los barandales.
  c.globalAlpha = .34; r(c, m.x0 + 1, m.y0 + 1, w - 2, 17, TINTA); c.globalAlpha = .18; r(c, m.x0 + 1, m.y0 + 18, w - 2, 6, TINTA); for (let i = 0; i < 5; i++) { c.globalAlpha = .09; r(c, m.x0 + 1, m.y1 - 7 - i * 7, w - 2, 7 + i * 7, TINTA); } c.globalAlpha = 1;
  // Parches de lámina, hollín y rejillas para que ningún techo se vea igual.
  for (let i = 0; i < 9; i++) {
    const x = T * 2 + azar(i, 3, sala.semilla) * (m.ancho - T * 5), y = T + 8 + (azar(i, 5, sala.semilla) < .5 ? azar(i, 7, sala.semilla) * (piso / 2 - 56) : piso / 2 + 26 + azar(i, 7, sala.semilla) * (piso / 2 - 56)), k = azar(i, 9, sala.semilla);
    if (k < .4) { r(c, x, y, 34, 22, p.caraS); r(c, x + 1, y + 1, 32, 20, p.cara); r(c, x + 1, y + 1, 32, 1, p.caraL); for (const a of [3, 29]) for (const b of [3, 17]) r(c, x + a, y + b, 2, 2, p.caraL); }
    else if (k < .7) { c.globalAlpha = .13; disco(c, x + 14, y + 10, 15, TINTA, .6); disco(c, x + 10, y + 9, 8, TINTA, .6); c.globalAlpha = 1; }
    else { r(c, x, y, 28, 14, p.caraS); for (let a = 3; a < 26; a += 5) r(c, x + a, y + 3, 3, 8, INK); r(c, x, y + 14, 28, 1, p.caraL); }
  }
  // De un techo a otro se pasa por tablas con cuerda.
  const tablas = (x: number, n: number) => { r(c, x, m.cy - 18, n, 36, INK); for (let i = 1; i < n - 1; i += 6) { r(c, x + i, m.cy - 16, 5, 32, TABLA[1]); r(c, x + i, m.cy - 16, 1, 32, TABLA[0]); r(c, x + i + 4, m.cy - 16, 1, 32, TABLA[2]); } for (const y of [m.cy - 18, m.cy + 16]) r(c, x, y, n, 2, LATON[1]); };
  if (m.O) tablas(m.x0 - SEPARA - 4, SEPARA + 14); if (m.E) tablas(m.x1 - 10, SEPARA + 14);
  barandal(c, m.x0 + 2, m.x1 - 2, T - 16, m.N ? m.cx : null); barandal(c, m.x0 + 2, m.x1 - 2, (m.H - 1) * T - 3, m.S ? m.cx : null);
  for (const x of [m.x0 + 1, m.x1 - 5]) for (const [y, n] of m.O || m.E ? [[T, m.cy - 24 - T], [m.cy + 24, (m.H - 1) * T - m.cy - 24]] : [[T, piso]]) { r(c, x, y, 4, n, INK); r(c, x + 1, y, 2, n, LATON[1]); }
}

/** Por dónde se sale del techo: a los lados una tranca y al compartimento un tragaluz. `abre` va de 0 a 1. */
export function pintaPaso(c: Pincel, x: number, y: number, d: Dir, cerrado: boolean, abre: number, f: number, tapiado = false) {
  const foco = cerrado ? Math.floor(f / 20) % 2 ? '#ff5a72' : '#c23a52' : '#8ff0a0';
  if (d === 'E' || d === 'W') {
    const X = d === 'E' ? x + 6 : x + 19, sube = Math.round(Math.min(1, abre) * 46);
    for (const Y of [y - 14, y + 38]) { r(c, X - 1, Y - 1, 9, 14, INK); r(c, X, Y, 7, 12, ARO[1]); r(c, X, Y, 7, 1, ARO[0]); r(c, X + 5, Y + 1, 2, 11, ARO[2]); r(c, X + 2, Y + 3, 3, 3, foco); }
    if (cerrado || sube < 46) { const n = 40 - (cerrado ? 0 : sube); if (n > 0) { r(c, X + 1, y - 2, 5, n + 1, INK); for (let i = 0; i < n; i++) r(c, X + 2, y - 2 + i, 3, 1, (i >> 2) % 2 ? '#3a1d1a' : '#ffd23f'); } }
    return;
  }
  const Y = d === 'N' ? y + 4 : y + 1; r(c, x + 1, Y, 30, 27, INK); r(c, x + 2, Y + 1, 28, 25, LATON[1]); r(c, x + 2, Y + 1, 28, 1, LATON[0]); r(c, x + 2, Y + 25, 28, 1, LATON[2]); r(c, x + 4, Y + 3, 24, 21, INK);
  // Uno secreto se ve clavado con tablas, con una rendija de luz.
  if (tapiado) { r(c, x + 5, Y + 4, 22, 19, '#1a1526'); r(c, x + 14, Y + 4, 2, 19, '#ffd98a'); for (const [a, b] of [[4, 4], [2, 11], [5, 18]]) { r(c, x + a, Y + b - 1, 25, 7, INK); r(c, x + a + 1, Y + b, 23, 5, TABLA[1]); r(c, x + a + 1, Y + b, 23, 1, TABLA[0]); r(c, x + a + 3, Y + b + 2, 1, 1, INK); r(c, x + a + 20, Y + b + 2, 1, 1, INK); } return; }
  if (cerrado) { r(c, x + 5, Y + 4, 22, 19, '#3b4a74'); for (let i = 0; i < 9; i++) r(c, x + 8 + i, Y + 20 - i * 2, 3, 2, '#5f74a8'); }
  else { r(c, x + 5, Y + 4, 22, 19, '#ffd98a'); r(c, x + 7, Y + 6, 18, 15, '#fff3c4'); for (let i = 0; i < 4; i++) r(c, x + 11, Y + 7 + i * 4, 10, 2, TABLA[1]); r(c, x + 10, Y + 5, 2, 18, TABLA[2]); r(c, x + 20, Y + 5, 2, 18, TABLA[2]); }
  if (cerrado) { r(c, x + 15, Y + 4, 2, 19, LATON[2]); r(c, x + 5, Y + 12, 22, 2, LATON[2]); } r(c, x + 3, Y + 2, 3, 3, foco);
}

/** La escalera al techo, pegada a la pared del fondo. Abierta baja la luz de la noche; tapada, ya no lleva a ningún lado. */
export function pintaEscalera(c: Pincel, como: 'abierta' | 'cerrada' | 'tapada', f: number, quieto: boolean) {
  const x = ESCALERA.x, late = quieto ? .6 : .5 + .5 * Math.sin(f * .075), sube = como === 'abierta';
  if (sube) { for (let i = 0; i < 5; i++) { c.globalAlpha = (.1 + .04 * late) * (1 - i / 6); r(c, x - 13 - i * 4, 30 + i * 9, 26 + i * 8, 9, '#cfe0ff'); } c.globalAlpha = 1; }
  r(c, x - 16, -7, 32, 14, INK); r(c, x - 15, -6, 30, 12, LATON[1]); r(c, x - 15, -6, 30, 1, LATON[0]); r(c, x - 15, 5, 30, 1, LATON[2]);
  if (sube) { r(c, x - 13, -4, 26, 8, '#141a3a'); for (const [a, b] of [[-9, -2], [-2, 1], [5, -3], [9, 0]]) r(c, x + a, b, 1, 1, '#fff3d8'); r(c, x - 17, -13, 34, 7, INK); r(c, x - 16, -12, 32, 5, ARO[1]); r(c, x - 16, -12, 32, 1, ARO[0]); }
  else { r(c, x - 13, -4, 26, 8, ARO[1]); r(c, x - 13, -4, 26, 1, ARO[0]); r(c, x - 13, 3, 26, 1, ARO[2]); for (const a of [-11, 9]) r(c, x + a, -1, 2, 2, ARO[0]); r(c, x - 3, -2, 6, 4, INK); r(c, x - 2, -1, 4, 2, como === 'cerrada' ? Math.floor(f / 20) % 2 ? '#ff5a72' : '#c23a52' : ARO[2]); }
  c.globalAlpha = .28; r(c, x - 10, 45, 22, 4, '#0b0f1a'); c.globalAlpha = 1;
  for (const a of [-10, 7]) { r(c, x + a - 1, 3, 5, 43, INK); r(c, x + a, 4, 3, 41, LATON[1]); r(c, x + a, 4, 1, 41, LATON[0]); } for (let y = 9; y < 44; y += 7) { r(c, x - 7, y - 1, 14, 4, INK); r(c, x - 7, y, 14, 2, sube ? LATON[0] : LATON[1]); }
  if (sube) { const y = 20 - Math.round(late * 3); for (let i = 0; i < 6; i++) r(c, x + 17 + 5 - i, y + i, i * 2 + 1, 1, '#fff7ea'); r(c, x + 20, y + 6, 5, 6, '#fff7ea'); }
}

const FONDO = CANVAS_HEIGHT - T + 8;
/** La sombra del puente que viene. Los huecos claros detrás de las chimeneas son los que cubren. */
export function pintaSombra(c: Pincel, v: RoomContent['viga'], plano: number[][], f: number, quieto: boolean) {
  if (!v || !(v.avisa > 0 || v.pasa > 0)) return; const lista = resguardos(plano), va = v.avisa > 0 ? 1 - v.avisa / SOMBRA : 1, late = quieto ? .5 : .5 + .5 * Math.sin(f * .2); c.save();
  // Entra por la máquina y se va tendiendo hasta la cola: al llegar, pasa la viga.
  const X = Math.round(CANVAS_WIDTH - (CANVAS_WIDTH + 20) * Math.min(1, va * 1.25)), fin = v.pasa > 0 ? (v.x ?? 0) : CANVAS_WIDTH;
  c.beginPath(); c.rect(X, T - 4, Math.max(0, fin - X), FONDO - T); for (const q of lista) c.rect(q.x, q.y, q.w, q.h); c.globalAlpha = .3 + .12 * late; c.fillStyle = TINTA; c.fill('evenodd');
  c.globalAlpha = .55 + .4 * late; for (const q of lista) if (q.x > X - q.w && q.x < fin) { for (let i = 0; i < q.w; i += 8) { r(c, q.x + i, q.y, 5, 2, '#ffe08a'); r(c, q.x + i, q.y + q.h - 2, 5, 2, '#ffe08a'); } for (let i = 0; i < q.h; i += 8) r(c, q.x, q.y + i, 2, 5, '#ffe08a'); }
  if (v.avisa > 0) { c.globalAlpha = 1; for (let y = T, i = 0; y < FONDO - 8; y += 12, i++) r(c, CANVAS_WIDTH - 9, y, 7, 7, (quieto ? i : Math.floor(f / 8) + i) % 2 ? '#ff5a5f' : '#ffd45e'); }
  c.restore();
}
/** La viga cuando pasa, por encima de todo. */
export function pintaViga(c: Pincel, v: RoomContent['viga']) {
  if (!v || v.pasa <= 0 || v.x === undefined) return; const X = Math.round(v.x), y0 = -16, h = FONDO + 14; c.save(); c.globalAlpha = .35; r(c, X - 22, T, 26, FONDO - T, INK); c.globalAlpha = 1;
  r(c, X, y0, VIGA, h, INK); r(c, X + 2, y0, VIGA - 4, h, '#6b3f3a'); r(c, X + 2, y0, 3, h, '#a0645a'); r(c, X + VIGA - 5, y0, 3, h, '#4a2a2c');
  for (let y = y0 + 4; y < y0 + h - 20; y += 22) { for (let i = 0; i < 16; i++) r(c, X + 5 + i, y + i, 3, 2, '#3e2224'); r(c, X + 3, y, 2, 2, '#ffd45e'); r(c, X + VIGA - 6, y + 11, 2, 2, '#ffd45e'); }
  c.globalAlpha = .5; for (let i = 0; i < 9; i++) r(c, X + VIGA + 4 + azar(i, 3) * 20, 20 + i * 36, 26 + azar(i, 5) * 30, 2, '#fff7ea'); c.restore();
}
/** Rayas de viento hacia la cola. Con menos movimiento se quedan quietas. */
export function pintaViento(c: Pincel, f: number, x: number, y: number, w: number, h: number, quieto: boolean) {
  c.save(); for (let i = 0; i < 16; i++) { const v = 7 + azar(i, 42) * 6, l = 14 + azar(i, 43) * 30, van = w + 90, X = x + w + 40 - ((quieto ? 0 : f * v) + azar(i, 44) * van) % van; c.globalAlpha = .22 + azar(i, 45) * .24; r(c, X, y + azar(i, 41) * h, l, 1, '#fff7ea'); } c.restore();
}
