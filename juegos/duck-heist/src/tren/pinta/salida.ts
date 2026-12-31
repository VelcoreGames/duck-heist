// Lo que la salida del tren dibuja: la Masa Madre en su frasco y en la espalda, el enganche del furgón, las chispas de ir sin frenos,
// las burbujas y el trenecito de la pantalla, y la escena en que sueltas el vagón y el tren entra sin ti a la estación.
import { aspectoDe } from '../../banda/banda';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DOOR_TILE, TILE_SIZE as T } from '../../game/constants';
import { KAWAII_ENEMY_CHARS as LETRA } from '../../game/kawaiiEnemyData';
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import type { GameEngine } from '../../game/types';
import type { Encuadre } from '../../partida/corte';
import { transcurrido } from '../../partida/presenta';
import { ENGANCHE, JALA } from '../salida';
import { ALTO, PONEN, trenEntero, vagonLado, vapor } from './lado';
import { MASA, MASA_ANCHO, MASA_COLORES } from './masaDatos';
import { paisaje, postes, rieles } from './paisaje';
import { azar, disco, INK, lienzo, r, TINTA, type Pincel } from './pluma';

type Animo = 0 | 1 | 2;
const frascos: HTMLCanvasElement[] = [];
/** El frasco se pinta una vez por postura: 0 dormida, 1 despierta, 2 inflada. */
export function frasco(k: Animo): HTMLCanvasElement {
  if (frascos[k]) return frascos[k]; const c = lienzo(MASA_ANCHO, MASA_ANCHO);
  MASA[k].forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') r(c, x, y, 1, 1, MASA_COLORES[LETRA.indexOf(l[x])]); }); return frascos[k] = c.canvas;
}
/** De pie en `x, y`: el centro y el piso donde se apoya. */
export function pintaMasa(c: Pincel, x: number, y: number, k: Animo = 0, esc = 1) { c.imageSmoothingEnabled = false; c.drawImage(frasco(k), Math.round(x - 17 * esc), Math.round(y - 30 * esc), MASA_ANCHO * esc, MASA_ANCHO * esc); }
function brillo(c: Pincel, x: number, y: number, R: number, color: string, alfa: number) { const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, color); g.addColorStop(1, color + '00'); c.save(); c.globalAlpha *= alfa; c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); }
/** Letras de sueño que suben. */
function ronca(c: Pincel, x: number, y: number, f: number, k = 1) {
  for (let i = 0; i < 3; i++) { const u = (f * .008 + i / 3) % 1, X = x + u * 13 * k, Y = y - u * 20 * k, z = 4 + i; c.globalAlpha = 1 - u; r(c, X, Y, z, 1, '#fff'); for (let q = 0; q < z; q++) r(c, X + z - 1 - q, Y + q, 1, 1, '#fff'); r(c, X, Y + z - 1, z, 1, '#fff'); } c.globalAlpha = 1;
}
/** Junto a la caldera, dormida; si te acercas a llevártela, abre los ojos. */
export function pintaMasaGrande(c: Pincel, x: number, y: number, f: number, cerca: boolean) {
  // Un banquito de fierro con aro de latón, tibio por la caldera.
  x = Math.round(x); disco(c, x, y + 42, 26, '#0b0f1a66', .3); for (const X of [x - 17, x + 12]) { r(c, X, y + 20, 5, 21, INK); r(c, X + 1, y + 20, 3, 20, '#5f6390'); r(c, X + 1, y + 20, 1, 20, '#a9acd2'); } r(c, x - 13, y + 31, 26, 4, INK); r(c, x - 13, y + 32, 26, 2, '#5f6390'); r(c, x - 25, y + 12, 50, 11, INK); r(c, x - 24, y + 13, 48, 9, '#6a6486'); r(c, x - 24, y + 13, 48, 2, '#c3c0dc'); r(c, x - 24, y + 18, 48, 2, '#f0c052');
  const Y = y + 14 + (f ? Math.round(Math.sin(f * .05)) : 0); brillo(c, x, y - 6, 62, '#ffe9b8', .5); pintaMasa(c, x, Y, cerca ? 1 : 0, 1.5); if (!cerca) ronca(c, x + 14, y - 30, f || 40);
}
/** En la espalda: detrás del pollito, salvo cuando camina hacia arriba. Con burbujas va inflada; sin ellas, hecha engrudo. */
export function pintaEspaldaMasa(c: Pincel, p: GameEngine['player'], encima: boolean, burbujas: number, f: number) {
  const a = p.facingAngle, arriba = Math.sin(a) < -.4; if (arriba !== encima) return; const x = p.x + 7 - Math.cos(a) * 10, y = p.y + (arriba ? 13 : 8), infla = burbujas > 0 && f && Math.floor(f / 26) % 2;
  brillo(c, x, y - 6, 26, '#ffe9b8', .3); c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(-.2 * Math.sign(Math.cos(a) || 1)); pintaMasa(c, 0, 4, infla ? 2 : 1, .72); c.restore();
}

const FLECHA = ['....kk......', '...kgk......', '..kggkkkkkkk', '.kgGGggggggk', 'kgGGGGGGGGgk', '.kgGGggggggk', '..kggkkkkkkk', '...kgk......', '....kk......'], ORO: Record<string, string> = { k: '#3a1d1a', g: '#ffc23a', G: '#fff0a3' };
/** Hacia la cola: una flecha dorada en la pasarela, frente al paso de la izquierda. */
export function pintaHaciaCola(c: Pincel, f: number) {
  const x = T * 1.9 - (f ? Math.round(Math.sin(f * .1) * 3) : 0), y = DOOR_TILE.W.y * T + 16; brillo(c, x + 8, y, 50, '#ffe27a', .32);
  FLECHA.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] !== '.') { c.fillStyle = ORO[l[i]]; c.fillRect(x + i * 1.6, y - 7 + j * 1.6, 1.6, 1.6); } });
}
/** Sin frenos, las ruedas sacan chispas por las dos orillas del vagón. */
export function pintaChispas(c: Pincel, f: number, quieto: boolean) {
  if (quieto) return; for (let i = 0; i < 26; i++) { const n = Math.floor((f + i * 7) / 34), u = ((f + i * 7) % 34) / 34, abajo = i % 2, x = CANVAS_WIDTH * (azar(i, n, 71) * 1.2) - u * 90, y = abajo ? CANVAS_HEIGHT + 6 - u * (8 + azar(i, n, 72) * 16) : -2 - u * 12; c.globalAlpha = 1 - u; r(c, x, y, u < .5 ? 5 : 3, 2, i % 3 ? '#ffb347' : '#fff0a3'); } c.globalAlpha = 1;
}
/** El enganche: la placa a rayas, el hueco por donde se ve correr la vía, las dos muelas y el perno que hay que sacar. */
export function pintaEnganche(c: Pincel, f: number, jala: number, usa: boolean) {
  const x = ENGANCHE.x, y = ENGANCHE.y, u = jala / JALA, tiembla = usa && f ? Math.floor(f / 3) % 2 : 0; brillo(c, x - 4, y, 58, '#ffe27a', .34);
  r(c, x - 26, y - 25, 52, 50, INK); r(c, x - 25, y - 24, 50, 48, '#5f6390'); r(c, x - 25, y - 24, 50, 1, '#a9acd2');
  for (const Y of [y - 23, y + 17]) { r(c, x - 24, Y, 48, 6, '#ffd23f'); for (let i = -1; i < 7; i++) for (let k = 0; k < 6; k++) { const X = x - 24 + i * 8 + k, a = Math.max(x - 24, X), b = Math.min(x + 24, X + 4); if (b > a) r(c, a, Y + k, b - a, 1, '#3a1d1a'); } }
  r(c, x - 22, y - 15, 46, 30, INK); r(c, x - 21, y - 14, 44, 28, '#241d33'); for (let i = 0; i < 6; i++) { const X = x - 21 + ((i * 9 - f * 3) % 54 + 54) % 54; if (X < x + 19) r(c, X, y - 14, 4, 28, '#4a3a44'); } for (const Y of [y - 9, y + 8]) r(c, x - 21, Y, 44, 2, '#8388b0');
  const m = (X: number, w: number) => { r(c, X, y - 7, w, 14, INK); r(c, X + 1, y - 6, w - 2, 12, '#8388b0'); r(c, X + 1, y - 6, w - 2, 2, '#b4b8d8'); r(c, X + 1, y + 4, w - 2, 2, '#565a80'); }; m(x - 24, 22); m(x + 2 + Math.round(u * 5), 24);
  const Y = y - 2 - Math.round(u * 13) - tiembla; r(c, x - 5, Y - 5, 10, 17, INK); r(c, x - 4, Y - 4, 8, 15, '#c8324a'); r(c, x - 4, Y - 4, 3, 15, '#ec6a7c'); r(c, x - 9, Y - 11, 18, 8, INK); r(c, x - 8, Y - 10, 16, 6, '#ffc23a'); r(c, x - 8, Y - 10, 16, 2, '#fff0a3');
}
/** Las chispas de jalar. Van encima de todos para que no las tape el pollito; cuánto llevas lo dice la pantalla. */
export function pintaJalon(c: Pincel, f: number) {
  for (let i = 0; i < 7; i++) if (azar(f >> 1, i) > .4) r(c, ENGANCHE.x - 8 + azar(f, i) * 18, ENGANCHE.y - 12 + azar(f, i, 1) * 22, 3, 3, i % 2 ? '#ffd45e' : '#ff9a3d');
}

const BURBUJA = ['..kkkkk..', '.khhooak.', 'khwooooak', 'khoooooak', 'koooooaak', '.koaaaak.', '..kkkkk..'];
/** Las cinco burbujas, para la pantalla: 49 × 7, igual que los trozos del pan. */
export function pintaBurbujas(c: Pincel, n: number) { for (let i = 0; i < 5; i++) BURBUJA.forEach((l, y) => { for (let x = 0; x < l.length; x++) { const q = l[x]; if (q !== '.') r(c, i * 10 + x, y, 1, 1, q === 'k' ? '#3a1d1a' : i >= n ? '#5b2130' : q === 'h' ? '#fffaf0' : q === 'w' ? '#ffffff' : q === 'o' ? '#f8e6c2' : '#d9b27c'); } }); }
/** El trenecito del reloj: 23 × 11. */
export function pintaTrenecito(c: Pincel) { r(c, 0, 3, 9, 6, INK); r(c, 1, 4, 7, 4, '#c8324a'); r(c, 1, 4, 7, 1, '#ec6a7c'); r(c, 2, 5, 2, 2, '#ffe27a'); r(c, 5, 5, 2, 2, '#ffe27a'); r(c, 9, 7, 1, 1, INK); r(c, 10, 2, 12, 7, INK); r(c, 11, 3, 4, 5, '#c8324a'); r(c, 12, 4, 2, 2, '#ffe27a'); r(c, 15, 4, 6, 4, '#4a4468'); r(c, 15, 4, 6, 1, '#8388b0'); r(c, 18, 0, 3, 4, INK); r(c, 19, 1, 1, 3, '#8388b0'); r(c, 22, 5, 1, 2, '#ffe27a'); for (const x of [2, 6, 12, 16, 19]) r(c, x, 9, 2, 2, '#3a1d1a'); }
/** La estación a la que se acerca: 15 × 13. */
export function pintaEstacionChica(c: Pincel) { r(c, 0, 2, 15, 4, INK); r(c, 1, 3, 13, 2, '#c8324a'); for (let i = 0; i < 4; i++) r(c, 2 + i * 3, 4, 2, 1, '#fff3d8'); r(c, 6, 0, 3, 3, INK); r(c, 7, 1, 1, 1, '#ffc23a'); r(c, 2, 6, 2, 6, INK); r(c, 11, 6, 2, 6, INK); r(c, 5, 7, 5, 5, '#234e9c'); r(c, 0, 11, 15, 2, INK); }

// ---- soltar el vagón, de lado
const entre = (v: number) => Math.max(0, Math.min(1, v)), suave = (v: number) => { const t = entre(v); return t * t * (3 - 2 * t); };
const V = 5, FRENA = 130, MIRA = 150, VUELVE = 306, ESTACION = 1250;
function estacion(c: Pincel, x: number, y: number) {
  r(c, x - 150, y - 10, 420, 11, INK); r(c, x - 150, y - 9, 420, 3, '#c9a06a'); r(c, x - 150, y - 6, 420, 6, '#8a5f43'); for (const a of [-130, -40, 50, 140]) r(c, x + a, y - 84, 5, 75, INK);
  r(c, x - 156, y - 92, 330, 9, INK); r(c, x - 155, y - 91, 328, 6, '#c8324a'); for (let a = -155; a < 170; a += 16) r(c, x + a, y - 85, 8, 6, '#fff3d8'); r(c, x - 34, y - 76, 74, 18, INK); r(c, x - 33, y - 75, 72, 16, '#234e9c'); c.font = '16px "Jersey 15",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff3d8'; c.fillText('Estación', x + 3, y - 62);
}
/** Los que esperaban en el andén, de lado y con la boca abierta. */
function esperan(c: Pincel, x: number, y: number, f: number, seFue: boolean) {
  for (let i = 0; i < 6; i++) { const X = x - 118 + i * 40, brinca = seFue && Math.floor(f / 9 + i) % 3 === 0 ? 2 : 0, Y = y - 10 - brinca, saco = i % 2 ? '#3a5fa8' : '#7a2f55'; r(c, X - 7, Y - 14, 14, 14, INK); r(c, X - 6, Y - 13, 12, 12, saco); r(c, X - 6, Y - 13, 4, 12, i % 2 ? '#6b8fd6' : '#a8557d'); disco(c, X, Y - 20, 8, INK); disco(c, X, Y - 20, 7, '#ffd84d'); r(c, X - 8, Y - 29, 16, 5, INK); r(c, X - 7, Y - 28, 14, 3, saco); r(c, X - 5, Y - 21, 2, 3, INK); r(c, X - 11, Y - 19, 4, 2 + (seFue ? 2 : 0), '#ff8a3d'); if (seFue) { r(c, X - 2, Y - 45, 5, 10, INK); r(c, X - 1, Y - 44, 3, 5, '#ff5a72'); r(c, X - 1, Y - 38, 3, 2, '#ff5a72'); } }
}
/** Devuelve la franja que ocupa el tren, igual que las otras presentaciones. */
export function pintaSuelta(c: Pincel, e: GameEngine, q: Encuadre, quieto: boolean): [number, number, number, number] {
  const t = quieto ? 1e4 : transcurrido(e), f = quieto ? 40 : e.frame, w = q.w, h = q.h, y = Math.round(h * .87), corre = Math.min(t, FRENA), cola = V * (corre - corre * corre / (2 * FRENA)), est = ESTACION + w * .4;
  const tren = Math.min(est - 330, V * t + Math.min(2, t * .02) * t * .5), k = quieto ? 0 : suave((t - MIRA) / 46) - suave((t - VUELVE) / 40), cam = Math.round((cola + 40 - w * .4) * (1 - k) + (est - w * .55) * k);
  paisaje(c, 0, 0, w, y, 3, cam * .8, true); postes(c, w, y, cam, 74); rieles(c, w, y, cam); r(c, 0, y + 26, w, h, '#1b1324');
  const X = cola - cam, xT = tren - cam, ex = est - cam, llego = tren >= est - 331; if (ex < w + 260) estacion(c, ex, y); vapor(c, xT + PONEN[4] + 125, y - ALTO - 10, f, llego ? .3 : 1); trenEntero(c, xT, y, tren / 5, w, 1); vagonLado(c, 0, X, y, cola / 5); if (ex < w + 260) esperan(c, ex, y, f, llego);
  const parado = t >= FRENA + 12, px = X + 62, brinca = !quieto && parado && t < FRENA + 40 ? Math.abs(Math.sin((t - FRENA) * .22)) * 6 : 0; disco(c, px, y - 16, 9, '#0b0f1a55', .36);
  if (!parado) pintaMasa(c, px - 13, y - 24, Math.floor(f / 12) % 2 ? 2 : 1, .8); drawKawaiiDuck(c, Math.round(px - 15), Math.round(y - 45 - brinca), f, 'right', { face: 'open', moving: false, aspecto: aspectoDe(e) });
  if (parado) { const mx = X + 34, my = y - ALTO + 6; pintaMasa(c, mx, my, 0, 1); ronca(c, mx + 10, my - 26, f); }
  if (!quieto && t < 26) for (let i = 0; i < 9; i++) { const u = t / 26, a = i * .7; c.globalAlpha = 1 - u * .6; r(c, X + 82 + Math.cos(a) * u * 30, y - 10 + Math.sin(a) * u * 20, 4, 4, i % 2 ? '#ffe08a' : '#ff9a3d'); } c.globalAlpha = 1;
  for (let i = 0, H = y - ALTO - 30, W = Math.round(w * .8); i < 8; i++) { c.globalAlpha = .07; r(c, 0, 0, W * (1 - i * .07), H * (1 - i * .05), TINTA); } c.globalAlpha = 1;
  return [0, y - ALTO - 32, w - 2, y + 8];
}
