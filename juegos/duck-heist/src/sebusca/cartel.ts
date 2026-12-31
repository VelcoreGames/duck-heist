// El cartel de "Se busca": grande para el menú, chico para la lista y uno más para colgarlo en la pared del banco.
// Quien sale en la foto es quien ganó ese nivel, con la ropa que traía.
import { cuadroPato, drawKawaiiDuck } from '../game/kawaiiDuck';
import { azar, letras, marco, r, TINTA, type Pincel } from '../game/sala/pincel';
import { CARTELES } from './sebusca';

export type Estado = 'ganado' | 'abierto' | 'cerrado';
export const CARTEL_W = 120, CARTEL_H = 164, CARTELITO_W = 46, CARTELITO_H = 58;
const LETRA = '"Jersey 15",sans-serif', ROJO = '#b3202f', numero = new Intl.NumberFormat('en-US');
export const enPanes = (n: number) => `${numero.format(CARTELES[n - 1].recompensa)} panes`;

const PAPELES: Record<Estado, [string, string, string]> = { abierto: ['#fbe9bf', '#e3c388', '#c79a58'], ganado: ['#f1d9a6', '#d8b57a', '#b98a4c'], cerrado: ['#a99a94', '#8d7e7d', '#6d5f64'] };
/** Hoja gastada con orilla de tinta: esquinas comidas, manchitas y el doblez de haber estado en una bolsa. */
function hoja(c: Pincel, w: number, h: number, [claro, medio, sombra]: [string, string, string], n: number) {
  r(c, 0, 0, w, h, TINTA); r(c, 1, 1, w - 2, h - 2, sombra); r(c, 1, 1, w - 3, h - 3, claro);
  for (let i = 0; i < w * h / 260; i++) { const k = azar(i, n, 3); r(c, 3 + k % (w - 8), 3 + (k >>> 9) % (h - 8), 1 + k % 3, 1, medio); }
  r(c, 1, h - 6, w - 3, 1, medio); r(c, w - 5, 1, 1, h - 3, medio); if (w > 60) { r(c, 2, h >> 1, w - 4, 1, medio); r(c, 2, (h >> 1) + 1, w - 4, 1, '#ffffff55'); }
  for (const [x, y, dx, dy] of [[0, 0, 1, 1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]] as const) for (let i = 0; i < (w > 60 ? 4 : 2); i++) { const L = (w > 60 ? 4 : 2) - i; c.clearRect(dx > 0 ? x : x - L + 1, y + dy * i, L, 1); r(c, dx > 0 ? x + L : x - L, y + dy * i, 1, 1, TINTA); }
}
const tachuela = (c: Pincel, x: number, y: number) => { r(c, x - 2, y - 1, 5, 4, TINTA); r(c, x - 1, y - 2, 3, 6, TINTA); r(c, x - 1, y - 1, 3, 3, '#e0394c'); r(c, x - 1, y - 1, 1, 1, '#ffb3bd'); };
const CANDADO = ['...ooooo...', '..ossssso..', '..osoooso..', '..oso.oso..', 'ooooooooooo', 'oyyyyyyyydo', 'oylyoooyydo', 'oylyoooyydo', 'oyyyyoyyydo', 'oyyyyoyyydo', 'odddddddddo', 'ooooooooooo'];
const candado = (c: Pincel, x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.scale(k, k); letras(c, -5, -6, CANDADO, { o: TINTA, s: '#cfd8e4', y: '#ffc23a', l: '#fff0a6', d: '#c07f1c' }); c.restore(); };

const sombras = new Map<string, HTMLCanvasElement>();
/** La silueta de alguien, para el nivel que sigue cerrado. */
function silueta(aspecto: string) {
  let l = sombras.get(aspecto); if (l) return l; const q = cuadroPato(aspecto, 'down', 0)!; l = document.createElement('canvas'); l.width = q.lienzo.width; l.height = q.lienzo.height;
  const c = l.getContext('2d')!; c.drawImage(q.lienzo, 0, 0); c.globalCompositeOperation = 'source-in'; r(c, 0, 0, l.width, l.height, '#3a2c3d'); sombras.set(aspecto, l); return l;
}
/** Foto de frente, con las rayas para medir. `k` es el tamaño del pollito y `sube`, cuánto se recorta de abajo. */
function foto(c: Pincel, x: number, y: number, w: number, h: number, k: number, aspecto: string, estado: Estado) {
  r(c, x - 1, y - 1, w + 2, h + 2, TINTA); r(c, x, y, w, h, estado === 'cerrado' ? '#7d7480' : '#9fc4c4'); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let j = y + h - 6, i = 0; j > y; j -= 4 * k, i++) { r(c, x, j, w, 1, estado === 'cerrado' ? '#6b626f' : '#7fa9ab'); if (i % 2) r(c, x, j - 1, 4 * k, 3, estado === 'cerrado' ? '#6b626f' : '#5f8b90'); }
  c.imageSmoothingEnabled = false; c.translate(Math.round(x + w / 2 - 15 * k), Math.round(y + h - 27 * k)); c.scale(k, k);
  if (estado === 'cerrado') c.drawImage(silueta(aspecto), -3, -12); else drawKawaiiDuck(c, 0, 0, 0, 'down', { aspecto }); c.restore();
}
/** Letra lo más grande que quepa. */
function texto(c: Pincel, t: string, x: number, y: number, tam: number, ancho: number, color: string) {
  c.font = `${tam}px ${LETRA}`; while (tam > 9 && c.measureText(t).width > ancho) c.font = `${--tam}px ${LETRA}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(t, x, y);
}

/** El grande. Ocupa CARTEL_W por CARTEL_H desde donde esté parado el pincel. */
export function pintaCartel(c: Pincel, n: number, aspecto: string, estado: Estado) {
  const q = CARTELES[n - 1], tinta = estado === 'cerrado' ? '#3a2c3d' : TINTA; c.save(); hoja(c, CARTEL_W, CARTEL_H, PAPELES[estado], n);
  texto(c, 'Se busca', 60, 29, 34, 100, estado === 'cerrado' ? tinta : ROJO); r(c, 12, 34, 96, 1, tinta); r(c, 12, 36, 96, 1, tinta);
  foto(c, 18, 41, 84, 64, 2, aspecto, estado);
  // La tablilla de la foto dice el nivel.
  r(c, 29, 90, 62, 20, TINTA); r(c, 30, 91, 60, 18, '#2c2338'); r(c, 30, 91, 60, 1, '#5b4a6d'); texto(c, `Nivel ${n}`, 60, 106, 19, 54, '#fff3d8');
  texto(c, q.nombre, 60, 128, 20, 104, tinta); r(c, 30, 133, 60, 1, estado === 'cerrado' ? '#8d7e7d' : '#c79a58'); texto(c, enPanes(n), 60, 153, 24, 106, estado === 'cerrado' ? tinta : ROJO);
  if (estado === 'cerrado') candado(c, 60, 70, 3);
  if (estado === 'ganado') { c.save(); c.translate(90, 47); c.rotate(-.2); c.scale(.86, .86); c.globalAlpha = .92; marco(c, -30, -13, 60, 24, 0, 2, '#1f7a4d'); marco(c, -30, -13, 60, 24, 3, 1, '#1f7a4d'); c.fillStyle = '#eafbe0d9'; c.fillRect(-26, -9, 52, 16); texto(c, 'Escapó', 0, 5, 20, 50, '#1f7a4d'); c.restore(); }
  tachuela(c, 12, 8); tachuela(c, 107, 8); c.restore();
}

const CIFRA = ['ooo o.o o.o o.o ooo', '.o. oo. .o. .o. ooo', 'ooo ..o ooo o.. ooo', 'ooo ..o .oo ..o ooo', 'o.o o.o ooo ..o ..o', 'ooo o.. ooo ..o ooo', 'ooo o.. ooo o.o ooo', 'ooo ..o ..o .o. .o.', 'ooo o.o ooo o.o ooo', 'ooo o.o ooo ..o ooo'].map(f => f.split(' '));
const cifras = (c: Pincel, n: number, x: number, y: number, k: number, color: string) => { [...String(n)].forEach((d, i) => { c.save(); c.translate(x + i * 4 * k, y); c.scale(k, k); letras(c, 0, 0, CIFRA[+d], { o: color }); c.restore(); }); };
const anchoCifras = (n: number, k: number) => (String(n).length * 4 - 1) * k;
/** El de la lista: la foto y el número. Ocupa CARTELITO_W por CARTELITO_H. */
export function pintaCartelito(c: Pincel, n: number, aspecto: string, estado: Estado) {
  c.save(); hoja(c, CARTELITO_W, CARTELITO_H, PAPELES[estado], n); r(c, 8, 5, 30, 2, estado === 'cerrado' ? '#5a4a57' : ROJO); foto(c, 5, 10, 36, 28, 1, aspecto, estado);
  if (estado === 'cerrado') candado(c, 23, 25, 1); if (estado === 'ganado') { r(c, 4, 42, 38, 12, '#1f7a4d'); r(c, 4, 42, 38, 1, '#4fb27f'); }
  cifras(c, n, Math.round(23 - anchoCifras(n, 2) / 2), 43, 2, estado === 'ganado' ? '#fff3d8' : estado === 'abierto' ? ROJO : '#3a2c3d'); tachuela(c, 23, 3); c.restore();
}

const SE_BUSCA = ['ooo.ooo...oo..o.o.ooo.ooo.ooo', 'o...o.....o.o.o.o.o...o...o.o', 'ooo.oo....oo..o.o.ooo.o...ooo', '..o.o.....o.o.o.o...o.o...o.o', 'ooo.ooo...oo..ooo.ooo.ooo.o.o'];
/** El de la pared del banco: mide dos baldosas y se ve desde que entras a cada piso. */
export function pintaCartelPared(c: Pincel, x: number, n: number, aspecto: string) {
  c.save(); c.translate(x + 11, 2); r(c, 1, 2, 42, 27, '#1d102655'); r(c, 0, 0, 42, 28, TINTA); r(c, 1, 1, 40, 26, '#c79a58'); r(c, 1, 1, 39, 25, '#fbe9bf'); r(c, 4, 25, 34, 1, '#e3c388');
  letras(c, 6, 3, SE_BUSCA, { o: ROJO }); r(c, 4, 9, 34, 1, TINTA); foto(c, 4, 11, 18, 14, .5, aspecto, 'abierto');
  cifras(c, n, Math.round(31 - anchoCifras(n, 2) / 2), 11, 2, TINTA); r(c, 25, 23, 12, 1, ROJO); r(c, 27, 25, 8, 1, ROJO); r(c, 1, 0, 3, 3, '#e0394c'); r(c, 38, 0, 3, 3, '#e0394c'); c.restore();
}
